import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inspectSourceVideo, validateSourceVideoProbe, matchesDeclaredContainer } from "./source-video-review.ts";

const mockProbe = (d, stream = d) => ({
  format: { format_name: "mov,mp4,m4a,3gp,3g2,mj2", duration: String(d) },
  streams: [{ index: 0, codec_type: "video", codec_name: "h264", width: 32, height: 32, duration: String(stream) }],
});
test("duration bounds and mismatched actual track/container duration fail closed", () => {
  for (const d of [3.9, 90.1, 0, "N/A"]) assert.equal(validateSourceVideoProbe(mockProbe(d), "video/mp4").ok, false);
  for (const d of [4, 4.1, 90]) assert.equal(validateSourceVideoProbe(mockProbe(d), "video/mp4").ok, true);
  assert.equal(validateSourceVideoProbe(mockProbe(4, 3.9), "video/mp4").ok, false);
  assert.equal(validateSourceVideoProbe(mockProbe(90, 90.1), "video/mp4").ok, false);
  assert.equal(validateSourceVideoProbe(mockProbe(4), "video/webm").ok, false);
  assert.equal(validateSourceVideoProbe({ ...mockProbe(4), streams: [] }, "video/mp4").ok, false);
  assert.equal(validateSourceVideoProbe({ ...mockProbe(4), streams: [{...mockProbe(4).streams[0], disposition:{attached_pic:1}}] }, "video/mp4").ok, false);
});
test("real synthetic MP4 and WebM probe tests reject invalid bounds and disguises", { timeout: 30_000 }, async () => {
  const folder = await mkdtemp(join(tmpdir(), "sigduel-source-test-"));
  try {
    for (const [name, seconds, expected] of [["short",3.9,false],["min",4,true],["max",90,true],["long",90.1,false]]) {
      const path = join(folder, name+".mp4");
      execFileSync("ffmpeg", ["-v","error","-y","-f","lavfi","-i","color=c=black:s=32x32:r=10","-t",String(seconds),"-c:v","libx264","-pix_fmt","yuv420p","-threads","1",path], {timeout:10000});
      const bytes = await readFile(path);
      assert.equal((await inspectSourceVideo(bytes,"video/mp4")).ok,expected,name);
      if(name==="min") assert.equal((await inspectSourceVideo(bytes,"video/webm")).ok,false);
    }
    const webm = join(folder,"min.webm");
    execFileSync("ffmpeg", ["-v","error","-y","-f","lavfi","-i","color=c=black:s=32x32:r=10","-t","4","-c:v","libvpx","-threads","1",webm],{timeout:10000});
    assert.equal((await inspectSourceVideo(await readFile(webm),"video/webm")).ok,true);
    const audio=join(folder,"audio.mp4");
    execFileSync("ffmpeg",["-v","error","-y","-f","lavfi","-i","sine=frequency=440","-t","4","-c:a","aac",audio],{timeout:10000});
    assert.equal((await inspectSourceVideo(await readFile(audio),"video/mp4")).ok,false);
    assert.equal((await inspectSourceVideo(Buffer.from("not real video bytes"),"video/mp4")).ok,false);
  } finally { await rm(folder,{recursive:true,force:true}); }
});

test("real MOV and WebM versus Matroska or mislabeled containers; truncated files; bounded jobs", {timeout:30000}, async()=>{
  const d=await mkdtemp(join(tmpdir(),"sigduel-source-test-"));
  try{
    const fixtures={};
    for(const [key,codec] of [["mp4","libx264"],["mov","libx264"],["webm","libvpx"],["mkv","libx264"]]){
      const file=join(d,"fixture."+key);
      execFileSync("ffmpeg",["-v","error","-y","-f","lavfi","-i","color=c=black:s=32x32:r=10","-t","4","-c:v",codec,"-threads","1",file],{timeout:10000});
      fixtures[key]=await readFile(file);
    }
    assert.equal((await inspectSourceVideo(fixtures.mov,"video/quicktime")).ok,true);
    assert.equal((await inspectSourceVideo(fixtures.mov,"video/mp4")).ok,false);
    assert.equal((await inspectSourceVideo(fixtures.mp4,"video/quicktime")).ok,false);
    assert.equal(matchesDeclaredContainer(fixtures.mkv,"video/webm"),false);
    assert.equal((await inspectSourceVideo(fixtures.mkv,"video/webm")).ok,false);
    assert.equal((await inspectSourceVideo(fixtures.mp4.subarray(0,Math.floor(fixtures.mp4.length/2)),"video/mp4")).ok,false);
    const jobs=await Promise.all(Array.from({length:3},()=>inspectSourceVideo(fixtures.mp4,"video/mp4")));
    assert.equal(jobs.filter(x=>x.ok).length,2);
    assert.equal(jobs.filter(x=>!x.ok&&x.reason==="probe-unavailable").length,1);
    const savedPath=process.env.PATH;
    try{
      process.env.PATH=d;
      assert.deepEqual(await inspectSourceVideo(fixtures.mp4,"video/mp4"),{ok:false,reason:"probe-unavailable"});
    }finally{if(savedPath===undefined)delete process.env.PATH;else process.env.PATH=savedPath;}
    assert.equal((await inspectSourceVideo(fixtures.mp4,"video/mp4")).ok,true);
  }finally{await rm(d,{recursive:true,force:true});}
});

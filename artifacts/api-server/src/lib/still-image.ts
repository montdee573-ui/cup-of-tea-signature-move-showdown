import { execFile } from "node:child_process";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
const exec = promisify(execFile);
export const MAX_STILL_BYTES=5*1024*1024;
// Decode and re-encode a single image, stripping metadata; never expose raw uploads.
export async function sanitizeStillImage(bytes:Buffer, contentType:string):Promise<Buffer> {
  if(!Buffer.isBuffer(bytes)||bytes.length<12||bytes.length>MAX_STILL_BYTES)throw new Error("Invalid image size");
  const png=bytes.subarray(0,8).equals(Buffer.from("89504e470d0a1a0a","hex"));
  const jpeg=bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff;
  if(!(contentType==="image/png"&&png)&&!(contentType==="image/jpeg"&&jpeg))throw new Error("Invalid image format");
  const folder=await mkdtemp(join(tmpdir(),"sigduel-still-"));
  try {
    const input=join(folder,png?"input.png":"input.jpg"), output=join(folder,"output.jpg");
    await writeFile(input,bytes);
    const {stdout}=await exec("ffprobe",["-v","error","-select_streams","v:0","-show_entries","stream=width,height,codec_name","-of","json",input],{timeout:10000,maxBuffer:65536});
    const stream=JSON.parse(stdout).streams?.[0];
    if(!stream||!["png","mjpeg"].includes(stream.codec_name)||!Number.isInteger(stream.width)||!Number.isInteger(stream.height)||stream.width<1||stream.height<1||stream.width*stream.height>16000000)throw new Error("Unsupported dimensions");
    await exec("ffmpeg",["-nostdin","-v","error","-threads","1","-i",input,"-map","0:v:0","-frames:v","1","-vf","scale=1200:1200:force_original_aspect_ratio=decrease","-map_metadata","-1","-q:v","3","-threads","1","-y",output],{timeout:15000,maxBuffer:65536});
    const result=await readFile(output);
    if(result.length<12||result.length>MAX_STILL_BYTES||result[0]!==0xff||result[1]!==0xd8)throw new Error("Invalid output");
    return result;
  } finally {await rm(folder,{recursive:true,force:true});}
}

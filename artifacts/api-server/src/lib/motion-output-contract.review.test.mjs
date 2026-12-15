import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {isApprovedMotionOutput} from "./motion-output-contract.ts";
test("exact four-second vertical output contract",()=>{
 const probe=(w,h,d,container=d)=>({streams:[{width:w,height:h,duration:String(d),codec_name:"h264"}],format:{duration:String(container)}});
 assert.equal(isApprovedMotionOutput(probe(1080,1920,4)),true);
 for(const bad of [probe(1080,1920,2),probe(1080,1920,6),probe(1080,1920,3.99),probe(1080,1920,4.01),probe(1920,1080,4),probe(720,1281,4),probe(720,1280,4,5),{streams:[],format:{duration:"4"}},probe(720,1280,NaN)])assert.equal(isApprovedMotionOutput(bad),false);
});
test("real synthetic ffprobe metadata for approved and rejected motion outputs",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"sigduel-motion-"));
 try{
 for(const [w,h,d,allowed] of [[144,256,4,true],[144,256,3,false],[256,144,4,false]]){
  const path=join(dir,w+"-"+h+"-"+d+".mp4");
  execFileSync("ffmpeg",["-nostdin","-v","error","-f","lavfi","-i","testsrc2=size="+w+"x"+h+":rate=25","-t",String(d),"-an","-threads","1","-c:v","libx264","-pix_fmt","yuv420p","-y",path]);
  const info=JSON.parse(execFileSync("ffprobe",["-v","error","-select_streams","v:0","-show_entries","format=duration:stream=width,height,duration,codec_name","-of","json",path],{encoding:"utf8"}));
  assert.equal(isApprovedMotionOutput(info),allowed);
 }
 }finally{await rm(dir,{recursive:true,force:true});}
});

import {approvedMotionSalePrice} from "./motion-sales-policy.ts";
test("new motion orders require both sales release flags and exactly the approved $2",()=>{
 const ready={SIGDUEL_LIVE_PAYMENTS_ENABLED:"true",CREATOR_MOTION_SALES_APPROVED:"true",CREATOR_MOTION_PRICE_USD:"2.00"};
 assert.equal(approvedMotionSalePrice(ready),2);
 for(const price of ["","0","1.99","2.01","500","Infinity",undefined])assert.equal(approvedMotionSalePrice({...ready,CREATOR_MOTION_PRICE_USD:price}),null);
 assert.equal(approvedMotionSalePrice({...ready,SIGDUEL_LIVE_PAYMENTS_ENABLED:undefined}),null);
 assert.equal(approvedMotionSalePrice({...ready,CREATOR_MOTION_SALES_APPROVED:"false"}),null);
});

import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const exec = promisify(execFile);
export const SOURCE_VIDEO_MIN_SECONDS = 4;
export const SOURCE_VIDEO_MAX_SECONDS = 90;
const MAX_BYTES = 100 * 1024 * 1024;
const MAX_PIXELS = 16_000_000;
const MAX_PROBES = 2;
const TYPES = new Set(["video/mp4", "video/webm", "video/quicktime"]);
let activeProbes = 0;

type ProbeStream = {
  index?: number; codec_type?: string; codec_name?: string; width?: number; height?: number;
  duration?: string; disposition?: { attached_pic?: number };
};
type MediaProbe = { format?: { format_name?: string; duration?: string }; streams?: ProbeStream[] };
type CheckFailure = {ok: false; reason: "malformed-or-unsupported" | "duration" | "probe-unavailable"};
type VideoDecision = CheckFailure | { ok: true; durationSeconds: number };
type ProbeDecision = CheckFailure | { ok: true; durationSeconds: number; streamIndex: number };
const fail = (reason:CheckFailure["reason"]):CheckFailure => ({ok:false,reason});

function duration(value: unknown): number | null {
  if (typeof value !== "string" || value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}
const inRange = (value:number)=> value >= SOURCE_VIDEO_MIN_SECONDS && value <= SOURCE_VIDEO_MAX_SECONDS;

// Conservative container discrimination. A valid container header is not proof of decodability.
function ebmlVint(bytes:Buffer,offset:number,keepMarker:boolean):{value:number;length:number}|null {
  if(offset>=bytes.length||bytes[offset]===0)return null;
  let length=1,mask=0x80;
  while((bytes[offset]&mask)===0){length++;mask>>=1;}
  if(length>6||offset+length>bytes.length)return null;
  let value=keepMarker?bytes[offset]:(bytes[offset]&~mask);
  for(let i=1;i<length;i++)value=value*256+bytes[offset+i];
  if(!keepMarker&&value===2**(7*length)-1)return null;
  return {value,length};
}
export function matchesDeclaredContainer(bytes:Buffer,type:string):boolean{
  if(!Buffer.isBuffer(bytes)||bytes.length<12)return false;
  if(type==="video/webm"){
    if(bytes.readUInt32BE(0)!==0x1a45dfa3)return false;
    const header=ebmlVint(bytes,4,false);
    if(!header)return false;
    let offset=4+header.length;
    const end=offset+header.value;
    if(end>Math.min(bytes.length,4096))return false;
    let docType:string|null=null;
    while(offset<end){
      const id=ebmlVint(bytes,offset,true);if(!id)return false;offset+=id.length;
      const size=ebmlVint(bytes,offset,false);if(!size)return false;offset+=size.length;
      if(offset+size.value>end)return false;
      if(id.value===0x4282){if(docType!==null||size.value>16)return false;docType=bytes.subarray(offset,offset+size.value).toString("ascii");}
      offset+=size.value;
    }
    return docType==="webm";
  }
  if(type!=="video/mp4"&&type!=="video/quicktime")return false;
  if(bytes.subarray(4,8).toString("ascii")!=="ftyp")return false;
  const size=bytes.readUInt32BE(0);
  if(size<16||size>Math.min(bytes.length,4096)||size%4!==0)return false;
  const brand=bytes.subarray(8,12).toString("ascii");
  if(type==="video/quicktime")return brand==="qt  ";
  // Common ISO/MP4 major brands; reject ambiguous or unsupported types.
  return /^(isom|iso[2-9]|mp4[12]|avc1|dash|M4V |MSNV|hvc1|hev1|cmf[cv])$/.test(brand);
}

export function validateSourceVideoProbe(probe: MediaProbe, contentType: string): ProbeDecision {
  if (!probe||typeof probe!=="object"||!TYPES.has(contentType) ||
      typeof probe.format?.format_name!=="string"||!Array.isArray(probe.streams)) return fail("malformed-or-unsupported");
  const formats = probe.format.format_name.split(",");
  const formatOkay = contentType === "video/webm"
    ? formats.includes("webm")
    : formats.includes("mov") || formats.includes("mp4");
  const videos = probe.streams.filter(s => s && s.codec_type === "video" && s.disposition?.attached_pic !== 1);
  const video=videos[0];
  if (!formatOkay || videos.length!==1 || !video ||
      !Number.isInteger(video.index)||(video.index??-1)<0||
      typeof video.codec_name!=="string"||video.codec_name==="unknown"||
      !Number.isInteger(video.width)||!Number.isInteger(video.height)||
      (video.width??0)<1||(video.height??0)<1||(video.width??0)*(video.height??0)>MAX_PIXELS)
    return fail("malformed-or-unsupported");
  const containerDuration = duration(probe.format.duration);
  const streamDuration = duration(video.duration);
  if (containerDuration == null && streamDuration == null) return fail("duration");
  if ((containerDuration != null && !inRange(containerDuration)) ||
      (streamDuration != null && !inRange(streamDuration))) return fail("duration");
  return { ok: true, durationSeconds: streamDuration ?? containerDuration!, streamIndex:video.index! };
}

const processFailure=(error:unknown):CheckFailure=>{
  const e=error as NodeJS.ErrnoException & {killed?:boolean;signal?:string};
  return fail(e.code==="ENOENT"||e.killed||e.signal?"probe-unavailable":"malformed-or-unsupported");
};

// A bounded local full-video decode after container/metadata checks. Never calls a provider.
export async function inspectSourceVideo(bytes:Buffer, contentType:string):Promise<VideoDecision>{
  if(!TYPES.has(contentType)||!Buffer.isBuffer(bytes)||bytes.length>MAX_BYTES||
      !matchesDeclaredContainer(bytes,contentType))return fail("malformed-or-unsupported");
  if(activeProbes>=MAX_PROBES)return fail("probe-unavailable");
  activeProbes++;
  let folder:string|undefined;
  let decision:VideoDecision=fail("probe-unavailable");
  try{
    folder=await mkdtemp(join(tmpdir(),"sigduel-upload-probe-"));
    const path=join(folder,"source-video");
    await writeFile(path,bytes,{mode:0o600});
    const common=["-v","error","-protocol_whitelist","file,pipe","-format_whitelist","mov,matroska,webm","-max_alloc","67108864"];
    try{
      const {stdout}=await exec("ffprobe",[
        ...common,"-select_streams","v","-show_entries",
        "format=format_name,duration:stream=index,codec_type,codec_name,width,height,duration:stream_disposition=attached_pic",
        "-of","json",path,
      ],{timeout:10_000,killSignal:"SIGKILL",maxBuffer:128*1024,encoding:"utf8"});
      const meta=validateSourceVideoProbe(JSON.parse(stdout),contentType);
      if(!meta.ok){decision=meta;}
      else{
        // FFmpeg aborts on decoding errors, with a hard process timeout and a single decoder thread.
        const decoded=await exec("ffmpeg",[
          ...common,"-nostdin","-xerror","-threads","1","-i",path,
          "-map","0:"+meta.streamIndex,"-an","-sn","-dn","-threads","1","-fps_mode","passthrough",
          "-t","91","-progress","pipe:1","-nostats","-f","null","-",
        ],{timeout:20_000,killSignal:"SIGKILL",maxBuffer:128*1024,encoding:"utf8"});
        const times=[...decoded.stdout.matchAll(/^out_time_us=(\d+)$/gm)].map(m=>Number(m[1]));
        const frames=[...decoded.stdout.matchAll(/^frame=\s*(\d+)$/gm)].map(m=>Number(m[1]));
        const last=times.at(-1);
        if(!decoded.stdout.includes("progress=end")||!last||!Number.isFinite(last)||!(frames.at(-1)!>0))
          decision=fail("malformed-or-unsupported");
        else if(!inRange(last/1_000_000)||Math.abs(last/1_000_000-meta.durationSeconds)>1)
          decision=fail("duration");
        else
          decision={ok:true,durationSeconds:meta.durationSeconds};
      }
    }catch(error){decision=processFailure(error);}
  }catch{decision=fail("probe-unavailable");}
  finally{
    try{if(folder)await rm(folder,{recursive:true,force:true});}
    catch{decision=fail("probe-unavailable");}
    finally{activeProbes--;}
  }
  return decision;
}

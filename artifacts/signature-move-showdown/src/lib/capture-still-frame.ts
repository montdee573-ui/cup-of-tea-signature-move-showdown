/** Local-only frame capture. Does not upload a video or publish a card. */
export async function captureStillFrame(video: HTMLVideoElement): Promise<File> {
  if (video.readyState < 2 || video.seeking || !video.videoWidth || !video.videoHeight) {
    throw new Error("Wait for the chosen video frame to finish loading.");
  }
  video.pause();
  const scale = Math.min(1, 1920 / Math.max(video.videoWidth, video.videoHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
  canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Still capture is unavailable in this browser.");
  try {
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(value => value ? resolve(value) : reject(new Error("Could not create a still image.")), "image/jpeg", 0.88);
    });
    if (blob.size > 5 * 1024 * 1024) throw new Error("The still exceeds 5 MB. Use a smaller source image.");
    return new File([blob], "sigduel-still-frame.jpg", {type: "image/jpeg"});
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

/** Bounded local sharpness/contrast suggestion, not subject recognition or judging. */
export async function suggestStillFrame(video: HTMLVideoElement): Promise<{file:File;seconds:number}> {
  const duration=video.duration;
  if(!Number.isFinite(duration)||duration<=0||!video.videoWidth||!video.videoHeight)throw new Error("Load a playable local video first.");
  video.pause();
  const canvas=document.createElement("canvas");
  canvas.width=96;canvas.height=96;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx)throw new Error("Frame analysis is unavailable.");
  async function seek(seconds:number){
    if(Math.abs(video.currentTime-seconds)<0.0001&&!video.seeking&&video.readyState>=2)return;
    await new Promise<void>((resolve,reject)=>{
      const cleanup=()=>{clearTimeout(timer);video.removeEventListener("seeked",done);video.removeEventListener("error",failed);};
      const done=()=>{cleanup();resolve();};
      const failed=()=>{cleanup();reject(new Error("Unable to decode a candidate frame."));};
      const timer=window.setTimeout(failed,4000);
      video.addEventListener("seeked",done,{once:true});video.addEventListener("error",failed,{once:true});
      try{video.currentTime=seconds;}catch{failed();}
    });
    if(video.readyState<2||video.seeking)throw new Error("A candidate frame is not ready.");
  }
  const original=video.currentTime;
  let bestTime=0,bestScore=-Infinity;
  try{
    for(let i=0;i<7;i++){
      const t=duration*(i+1)/8; // avoid unstable first/last boundary
      await seek(t);
      ctx.drawImage(video,0,0,96,96);
      const pixels=ctx.getImageData(0,0,96,96).data;
      let delta=0,mean=0,squared=0;
      const luminance=(j:number)=>0.2126*pixels[j]+0.7152*pixels[j+1]+0.0722*pixels[j+2];
      for(let y=1;y<96;y++)for(let x=1;x<96;x++){
        const j=(y*96+x)*4,v=luminance(j);
        mean+=v;squared+=v*v;
        delta+=Math.abs(v-luminance(j-4))+Math.abs(v-luminance(j-96*4));
      }
      const n=95*95, brightness=mean/n;
      const variance=Math.max(0,squared/n-brightness*brightness);
      const score=delta/n+Math.sqrt(variance)*0.35-Math.abs(brightness-128)*0.12;
      if(score>bestScore){bestScore=score;bestTime=t;}
    }
    await seek(bestTime);
    return {file:await captureStillFrame(video),seconds:bestTime};
  }catch(error){
    await seek(Math.min(duration*0.99,Math.max(0,original))).catch(()=>undefined);
    throw error;
  }finally{canvas.width=0;canvas.height=0;}
}

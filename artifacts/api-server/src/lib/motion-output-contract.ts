/** Strict approved generated motion-card output contract. No live provider dependency. */
export type MotionProbe = {streams?: Array<{width?:number;height?:number;duration?:string;codec_name?:string}>;format?:{duration?:string}};
export function isApprovedMotionOutput(metadata:MotionProbe):boolean {
  const stream=metadata.streams?.[0];
  if(!stream||!Number.isInteger(stream.width)||!Number.isInteger(stream.height)||!stream.width||!stream.height||stream.width<1||stream.height<1)return false;
  // Precise 9:16 and a four-second decoded video/container, within 1 ms probe rounding.
  const exactFour=(v:unknown)=>typeof v==="string"&&v.trim()!==""&&Number.isFinite(Number(v))&&Math.abs(Number(v)-4)<=0.001;
  return stream.width*16===stream.height*9&&Boolean(stream.codec_name)&&stream.codec_name!=="unknown"&&exactFour(stream.duration)&&exactFour(metadata.format?.duration);
}

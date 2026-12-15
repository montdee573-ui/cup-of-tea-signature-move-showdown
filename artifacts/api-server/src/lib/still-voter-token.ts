import { createHmac, timingSafeEqual } from "node:crypto";

// A server-authenticated anonymous browser identifier, NOT a verified human identity.
// No account, email, password, personal details or public login required.
export const SESSION_TTL_MS = 365 * 24 * 60 * 60 * 1000;
export function voterDigest(secret: string, value: string): string {
  return createHmac("sha256", secret).update(value).digest("hex");
}
function equalDigest(a:string,b:string):boolean {
  const x=Buffer.from(a),y=Buffer.from(b);
  return x.length===y.length && timingSafeEqual(x,y);
}
export function issueVoterToken(secret:string,id:string,now=Date.now()):string {
  const payload=id+"."+String(now+SESSION_TTL_MS);
  return payload+"."+voterDigest(secret,"anonymous-browser:"+payload);
}
export function verifiedVoterId(secret:string,token:unknown,now=Date.now()):string|null {
  if(typeof token!=="string"||token.length>200)return null;
  const parts=token.split(".");
  if(parts.length!==3)return null;
  const [id,exp,signature]=parts;
  if(!id||!exp||!signature||!/^([a-f0-9]{64})$/.test(id)||!/^\d{13}$/.test(exp))return null;
  const expiry=Number(exp);
  if(expiry<=now||expiry>now+SESSION_TTL_MS)return null;
  return equalDigest(signature,voterDigest(secret,"anonymous-browser:"+id+"."+exp))?id:null;
}

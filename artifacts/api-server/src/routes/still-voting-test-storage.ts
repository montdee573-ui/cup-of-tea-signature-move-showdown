// Review-test-only storage substitute. Never used by the runtime build.
import { Readable } from "node:stream";
const images=new Map<string,Buffer>();
export async function saveStillCardImage(id:string,bytes:Buffer):Promise<void>{images.set(id,Buffer.from(bytes));}
export function stillCardImageFile(id:string){
  return {
    createReadStream(){const bytes=images.get(id);if(!bytes)throw new Error("Test image missing");return Readable.from([bytes]);},
    async delete(){images.delete(id);},
  };
}
export function reelVideoFile():never {throw new Error("Unexpected reel access in still-card test");}
export async function saveReelVideo():Promise<never> {throw new Error("Unexpected reel write in still-card test");}
export async function verifyStorageAccess():Promise<never> {throw new Error("Unexpected storage probe in still-card test");}

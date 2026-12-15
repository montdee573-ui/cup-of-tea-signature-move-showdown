import { randomUUID } from "node:crypto";
import { Storage, type File } from "@google-cloud/storage";

const sidecar = "http://127.0.0.1:1106";

const storage = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${sidecar}/token`,
    type: "external_account",
    credential_source: {
      url: `${sidecar}/credential`,
      format: {
        type: "json",
        subject_token_field_name: "access_token",
      },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

function parsePrivatePath(objectPath: string): { bucketName: string; objectName: string } {
  const privateDir = process.env.PRIVATE_OBJECT_DIR;
  if (!privateDir) throw new Error("PRIVATE_OBJECT_DIR is not configured");
  const segments = `${privateDir}/${objectPath}`.split("/").filter(Boolean);
  const bucketName = segments.shift();
  if (!bucketName || segments.length === 0) throw new Error("Invalid private object path");
  return { bucketName, objectName: segments.join("/") };
}

function privateDirectory(): { bucketName: string; objectPrefix: string } {
  const { bucketName, objectName } = parsePrivatePath("");
  return { bucketName, objectPrefix: objectName.replace(/\/$/, "") };
}

export function reelVideoFile(id: number): File {
  const { bucketName, objectName } = parsePrivatePath(`reel-studio/${id}.mp4`);
  return storage.bucket(bucketName).file(objectName);
}

// Fixed promotional asset only: never expose private participant paths.
export function cardsBracketsCampaignFile(): File {
  const { bucketName, objectName } = parsePrivatePath("campaign-media/cards-brackets-audio-review.mp4");
  return storage.bucket(bucketName).file(objectName);
}

export function moveSubmissionVideoFile(id: string): File {
  const { bucketName, objectName } = parsePrivatePath(`move-submissions/${id}`);
  return storage.bucket(bucketName).file(objectName);
}

export function creatorMotionVideoFile(id: string): File {
  const { bucketName, objectName } = parsePrivatePath(`creator-motion/${id}.mp4`);
  return storage.bucket(bucketName).file(objectName);
}

export function studioReferenceClipFile(objectPath: string): File {
  const { bucketName, objectName } = parsePrivatePath(objectPath);
  if (!objectName.startsWith("studio-reference-clips/")) throw new Error("Invalid reference clip path");
  return storage.bucket(bucketName).file(objectName);
}

export async function verifyStorageAccess(): Promise<void> {
  const { bucketName, objectPrefix } = privateDirectory();
  const file = storage.bucket(bucketName).file(`${objectPrefix}/reel-studio/.probe-${randomUUID()}`);
  try {
    await file.save(Buffer.from("ok"), {
      resumable: false,
      metadata: { contentType: "text/plain", cacheControl: "no-store" },
    });
  } finally {
    await file.delete({ ignoreNotFound: true });
  }
}

export async function saveReelVideo(id: number, bytes: Buffer): Promise<void> {
  const file = reelVideoFile(id);
  await file.save(bytes, {
    resumable: false,
    metadata: {
      contentType: "video/mp4",
      cacheControl: "public, max-age=31536000, immutable",
    },
  });
}

export async function saveMoveSubmissionVideo(
  id: string,
  bytes: Buffer,
  contentType: string,
): Promise<string> {
  const objectPath = `move-submissions/${id}`;
  await moveSubmissionVideoFile(id).save(bytes, {
    resumable: false,
    metadata: {
      contentType,
      cacheControl: "private, no-store, max-age=0",
    },
  });
  return objectPath;
}

export async function saveCreatorMotionVideo(id: string, bytes: Buffer): Promise<string> {
  const objectPath = `creator-motion/${id}.mp4`;
  await creatorMotionVideoFile(id).save(bytes, {
    resumable: false,
    metadata: {
      contentType: "video/mp4",
      cacheControl: "private, no-store, max-age=0",
    },
  });
  return objectPath;
}

export async function saveStudioReferenceClip(
  objectPath: string,
  bytes: Buffer,
  contentType: string,
): Promise<void> {
  const file = studioReferenceClipFile(objectPath);
  await file.save(bytes, {
    resumable: false,
    metadata: {
      contentType,
      cacheControl: "private, no-store, max-age=0",
    },
  });
}

export async function deleteStudioReferenceClip(objectPath: string): Promise<void> {
  await studioReferenceClipFile(objectPath).delete({ ignoreNotFound: true });
}

export async function deleteMoveSubmissionVideo(id: string): Promise<void> {
  await moveSubmissionVideoFile(id).delete({ ignoreNotFound: true });
}

export function stillCardImageFile(id: string): File {
  if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error("Invalid still card ID");
  const { bucketName, objectName } = parsePrivatePath(`still-cards/${id}.jpg`);
  return storage.bucket(bucketName).file(objectName);
}
export async function saveStillCardImage(id:string,bytes:Buffer):Promise<void> {
  await stillCardImageFile(id).save(bytes,{resumable:false,metadata:{contentType:"image/jpeg",cacheControl:"private, no-store, max-age=0"}});
}

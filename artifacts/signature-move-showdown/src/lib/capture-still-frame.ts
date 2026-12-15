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

// The webcam side of a proctored attempt: open the camera, take a small
// still, and tell how much the picture changed since the last kept one.

export async function openCamera() {
  return navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: "user" },
    audio: false,
  });
}

export function stopCamera(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop());
}

export const cameraLive = (stream: MediaStream | null) =>
  !!stream && stream.getVideoTracks().some((track) => track.readyState === "live");

// A 32×24 grey thumbnail, enough to see a person move or leave the frame.
const probe = { width: 32, height: 24 };

export type Still = { image: string; grey: Uint8ClampedArray };

export function takeStill(video: HTMLVideoElement): Still | null {
  if (video.readyState < 2 || !video.videoWidth) return null;
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = Math.round((240 * video.videoHeight) / video.videoWidth);
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  const image = canvas.toDataURL("image/jpeg", 0.6);

  const small = document.createElement("canvas");
  small.width = probe.width;
  small.height = probe.height;
  const smallContext = small.getContext("2d", { willReadFrequently: true });
  if (!smallContext) return null;
  smallContext.drawImage(canvas, 0, 0, probe.width, probe.height);
  const { data } = smallContext.getImageData(0, 0, probe.width, probe.height);
  const grey = new Uint8ClampedArray(probe.width * probe.height);
  for (let index = 0; index < grey.length; index++) {
    const at = index * 4;
    grey[index] = (data[at] * 3 + data[at + 1] * 6 + data[at + 2]) / 10;
  }
  return { image, grey };
}

// 0-100: the share of the thumbnail that changed noticeably.
export function motionBetween(
  previous: Uint8ClampedArray | null,
  next: Uint8ClampedArray,
) {
  if (!previous) return 100;
  let changed = 0;
  for (let index = 0; index < next.length; index++) {
    if (Math.abs(next[index] - previous[index]) > 28) changed += 1;
  }
  return Math.round((changed / next.length) * 100);
}

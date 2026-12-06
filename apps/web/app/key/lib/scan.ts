// Request scanner for the phone: BarcodeDetector where it exists, jsqr otherwise. Never zxing-wasm (it needs a fetch, CSP says none).
import jsQR from "jsqr";

type Detector = { detect: (src: CanvasImageSource) => Promise<Array<{ rawValue: string }>> };
declare global {
  interface Window { BarcodeDetector?: new (o: { formats: string[] }) => Detector }
}

export type Scanner = { stop: () => void };

export async function startScan(video: HTMLVideoElement, onText: (t: string) => void, onError: (m: string) => void): Promise<Scanner> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } }, audio: false });
  } catch (e) {
    onError(e instanceof DOMException && e.name === "NotAllowedError" ? "Camera access was denied. Allow it for this app, or paste the request text." : "No camera could be opened. Paste the request text instead.");
    return { stop() {} };
  }
  video.srcObject = stream;
  await video.play().catch(() => {});
  const detector = window.BarcodeDetector ? new window.BarcodeDetector({ formats: ["qr_code"] }) : null;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  let live = true;
  let busy = false;
  const timer = window.setInterval(async () => {
    if (!live || busy || video.videoWidth === 0) return;
    busy = true;
    try {
      if (detector) {
        const r = await detector.detect(video);
        if (r[0]?.rawValue) onText(r[0].rawValue);
      } else {
        const w = Math.min(video.videoWidth, 800);
        const h = Math.round((video.videoHeight * w) / video.videoWidth);
        canvas.width = w; canvas.height = h;
        ctx.drawImage(video, 0, 0, w, h);
        const q = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" });
        if (q?.data) onText(q.data);
      }
    } catch { /* a frame that cannot be read is skipped */ } finally { busy = false; }
  }, 120);
  return {
    stop() {
      live = false;
      window.clearInterval(timer);
      stream.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    },
  };
}

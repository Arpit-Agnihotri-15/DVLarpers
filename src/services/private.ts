import { scanStill } from "./vision";
import { describe, type Result } from "./lens";
import { skew, region, transcribe } from "./ocr";
const assets = "/engines/";
async function initOcr() {
  const { createWorker } = await import("tesseract.js");
  const base = location.origin + assets;
  return createWorker(["eng", "hin"], 1, {
    workerPath: base + "worker.min.js",
    corePath: base,
    langPath: base.slice(0, -1),
    workerBlobURL: false,
    errorHandler: () => {},
  });
}
let cached: ReturnType<typeof initOcr> | undefined,
  expiry = 0;
function clearWorker() {
  clearTimeout(expiry);
  const old = cached;
  cached = undefined;
  void old?.then((w) => w.terminate()).catch(() => {});
}
export function warmText() {
  if (!cached) {
    const next = (cached = initOcr());
    next.catch(() => {
      if (next === cached) clearWorker();
    });
  }
  clearTimeout(expiry);
  expiry = window.setTimeout(clearWorker, 60000);
}
export async function onDevice(
  file: Blob,
  mode: "scene" | "text",
  signal: AbortSignal,
  detailed = false,
): Promise<Result> {
  const image = await createImageBitmap(file);
  try {
    signal.throwIfAborted();
    if (mode === "scene") {
      const { items, model } = await scanStill(image, detailed, signal);
      return {
        mode,
        provider: model === "Uniform image" ? "Device" : model + " Â· Device",
        items,
        speech: describe(items, false),
        hi: describe(items, true),
        unclear: !items.length || items.some((i) => i.score < 0.6),
      };
    }
    const c = document.createElement("canvas");
    const ratio = Math.min(1, 2400 / Math.max(image.width, image.height));
    const w = (c.width = Math.max(1, Math.round(image.width * ratio))),
      h = (c.height = Math.max(1, Math.round(image.height * ratio)));
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(image, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    const gray = new Uint8Array(w * h);
    for (let j = 0; j < w * h; j++)
      gray[j] = (data[j * 4] + data[j * 4 + 1] * 2 + data[j * 4 + 2]) / 4;
    const box = region(gray, w, h);
    const provider = "Tesseract Â· Device";
    if (!box) return { provider, mode, text: "", unclear: true };
    const { left, top, width, height, scale, invert } = box;
    const angle = skew(gray, w, h, invert);
    const clean = document.createElement("canvas");
    clean.width = Math.round(width * scale) + 50;
    clean.height = Math.round(height * scale) + 50;
    const cw = clean.width,
      ch = clean.height;
    if (angle) {
      clean.width += Math.ceil(Math.abs(Math.sin(angle)) * ch);
      clean.height += Math.ceil(Math.abs(Math.sin(angle)) * cw);
    }
    const out = clean.getContext("2d")!;
    out.fillStyle = "white";
    out.fillRect(0, 0, clean.width, clean.height);
    if (angle) {
      out.translate(clean.width / 2, clean.height / 2);
      out.rotate(angle);
      out.translate(-cw / 2, -ch / 2);
    }
    // Preserve fine gaps in compact, tightly cropped multiline screenshots.
    const compact =
      !angle &&
      height >= 35 &&
      height < 100 &&
      scale === 5 &&
      width < w &&
      height < h;
    out.imageSmoothingEnabled = !compact;
    out.filter =
      (compact
        ? "grayscale(1) contrast(0.85)"
        : "grayscale(1) contrast(1.15)") + (invert ? " invert(1)" : "");
    out.drawImage(c, left, top, width, height, 25, 25, cw - 50, ch - 50);
    signal.throwIfAborted();
    warmText();
    const pending = cached!;
    cached = undefined;
    clearTimeout(expiry);
    const worker = await pending;
    let reusable = false;
    try {
      signal.throwIfAborted();
      const result = await transcribe(
        worker,
        c,
        clean,
        height < 35 && width > height * 1.6,
        signal,
      );
      reusable = true;
      return { mode, provider, ...result };
    } finally {
      if (!cached && reusable && !signal.aborted) {
        cached = pending;
        warmText();
      } else await worker.terminate();
    }
  } finally {
    image.close();
  }
}

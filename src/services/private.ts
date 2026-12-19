import { agree, infer } from "./yolo";
import { describe, type Result } from "./lens";
import { region, transcribe } from "./ocr";
const assets = "/engines/";
type Ort = typeof import("onnxruntime-web");
let runtime:
  | Promise<{ ort: Ort; model: import("onnxruntime-web").InferenceSession }>
  | undefined;
async function load() {
  const path = assets + "ort.wasm.min.mjs";
  const ort: Ort = await import(/* webpackIgnore: true */ path);
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = location.origin + assets;
  return {
    ort,
    model: await ort.InferenceSession.create(assets + "yolox.onnx"),
  };
}
export async function onDevice(
  file: Blob,
  mode: "scene" | "text",
  signal: AbortSignal,
): Promise<Result> {
  const image = await createImageBitmap(file);
  try {
    const c = document.createElement("canvas");
    const ratio =
      mode === "scene" ? 640 / Math.max(image.width, image.height) : 1;
    const w = (c.width = Math.max(1, Math.round(image.width * ratio))),
      h = (c.height = Math.max(1, Math.round(image.height * ratio)));
    const ctx = c.getContext("2d")!;
    ctx.drawImage(image, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    if (mode === "scene") {
      const rgb = new Uint8Array(w * h * 3);
      for (let j = 0; j < w * h; j++)
        for (let k = 0; k < 3; k++) rgb[j * 3 + k] = data[j * 4 + k];
      runtime ??= load().catch((e) => {
        runtime = undefined;
        throw e;
      });
      const { ort, model } = await runtime;
      signal.throwIfAborted();
      const first = await infer(model, ort.Tensor, rgb, w, h);
      signal.throwIfAborted();
      const items = agree(
        first,
        await infer(model, ort.Tensor, rgb, w, h, true),
      );
      return {
        mode,
        provider: "YOLOX · Device",
        items,
        speech: describe(items, false),
        hi: describe(items, true),
        unclear: !items.length || items.some((i) => i.score < 0.6),
      };
    }
    const gray = new Uint8Array(w * h);
    for (let j = 0; j < w * h; j++)
      gray[j] = (data[j * 4] + data[j * 4 + 1] * 2 + data[j * 4 + 2]) / 4;
    const box = region(gray, w, h);
    const provider = "Tesseract · Device";
    if (!box) return { provider, mode, text: "", unclear: true };
    const { left, top, width, height, scale, invert } = box;
    const clean = document.createElement("canvas");
    clean.width = Math.round(width * scale) + 50;
    clean.height = Math.round(height * scale) + 50;
    const out = clean.getContext("2d")!;
    out.fillStyle = "white";
    out.fillRect(0, 0, clean.width, clean.height);
    out.filter = "grayscale(1) contrast(1.15)" + (invert ? " invert(1)" : "");
    out.drawImage(
      image,
      left,
      top,
      width,
      height,
      25,
      25,
      clean.width - 50,
      clean.height - 50,
    );
    const { createWorker } = await import("tesseract.js");
    const base = location.origin + assets;
    const worker = await createWorker(["eng", "hin"], 1, {
      workerPath: base + "worker.min.js",
      corePath: base,
      langPath: base.slice(0, -1),
      workerBlobURL: false,
      errorHandler: () => {},
    });
    try {
      return {
        mode,
        provider,
        ...(await transcribe(
          worker,
          c,
          clean,
          height < 35 && width > height * 1.6,
          signal,
        )),
      };
    } finally {
      await worker.terminate();
    }
  } finally {
    image.close();
  }
}
export async function frame(video: HTMLVideoElement) {
  runtime ??= load().catch((e) => {
    runtime = undefined;
    throw e;
  });
  const { ort, model } = await runtime;
  const c = document.createElement("canvas"),
    ratio = 640 / Math.max(video.videoWidth, video.videoHeight);
  const w = (c.width = Math.round(video.videoWidth * ratio)),
    h = (c.height = Math.round(video.videoHeight * ratio));
  const ctx = c.getContext("2d")!;
  ctx.drawImage(video, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const rgb = new Uint8Array(w * h * 3);
  for (let j = 0; j < w * h; j++)
    for (let k = 0; k < 3; k++) rgb[j * 3 + k] = data[j * 4 + k];
  return infer(model, ort.Tensor, rgb, w, h);
}

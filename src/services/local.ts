import * as ort from "onnxruntime-web";
import { createWorker } from "tesseract.js";
import sharp from "sharp";
import path from "node:path";
import { infer, agree } from "./yolo";
import { region, transcribe } from "./ocr";
const root = path.join(process.cwd(), "public/engines");
let detector: Promise<ort.InferenceSession> | undefined;
export async function detect(image: Buffer, signal: AbortSignal) {
  ort.env.wasm.numThreads = 1;
  detector ??= ort.InferenceSession.create(path.join(root, "yolox.onnx")).catch(
    (e) => {
      detector = undefined;
      throw e;
    },
  );
  const model = await detector;
  const { data, info } = await sharp(image)
    .resize(640, 640, { fit: "inside" })
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });
  const run = (flip: boolean) =>
    infer(model, ort.Tensor, data, info.width, info.height, flip);
  const first = await run(false);
  signal.throwIfAborted();
  return agree(first, await run(true));
}
export async function read(image: Buffer, signal: AbortSignal) {
  const { data, info } = await sharp(image)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const box = region(data, info.width, info.height);
  if (!box) return { text: "", unclear: true };
  const { left, top, width, height, scale, invert } = box;
  const cropped = await sharp(image)
    .extract({ left, top, width, height })
    .greyscale()
    .negate(invert)
    .normalize()
    .png()
    .toBuffer();
  const clean = await sharp(cropped)
    .resize(
      Math.max(1, Math.round(width * scale)),
      Math.max(1, Math.round(height * scale)),
      { fit: "fill" },
    )
    .extend({ top: 25, left: 25, right: 25, bottom: 25, background: "white" })
    .png()
    .toBuffer();
  const worker = await createWorker(["eng", "hin"], 1, {
    langPath: root,
    cacheMethod: "none",
    errorHandler: () => {},
  });
  try {
    return await transcribe(
      worker,
      image,
      clean,
      height < 35 && width > height * 1.6,
      signal,
    );
  } finally {
    await worker.terminate();
  }
}

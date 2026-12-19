import { mkdir, copyFile, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const dir = "public/engines/";
await mkdir(dir, { recursive: true });
const target = dir + "yolox.onnx";
const valid = (d) =>
  createHash("sha256").update(d).digest("hex") ===
  "c5c2d13e59ae883e6af3b45daea64af4833a4951c92d116ec270d9ddbe998063";
if (!valid(await readFile(target).catch(() => ""))) {
  let data = await readFile("models/yolox.onnx").catch(() => null);
  if (!data || !valid(data)) {
    const r = await fetch(
      "https://github.com/Megvii-BaseDetection/YOLOX/releases/download/0.1.1rc0/yolox_s.onnx",
      { signal: AbortSignal.timeout(120000) },
    );
    data = Buffer.from(await r.arrayBuffer());
  }
  if (!valid(data)) throw Error("YOLOX weight integrity mismatch");
  await writeFile(target, data);
}
const nano = dir + "nano.onnx";
const hash = (d) =>
  createHash("sha256").update(d).digest("hex") ===
  "c789161ed43c8269fcd4e67c67eeeb4e80c622da2eb296a20bc6007bd18a0b7d";
if (!hash(await readFile(nano).catch(() => ""))) {
  const result = await fetch(
    "https://github.com/Megvii-BaseDetection/YOLOX/releases/download/0.1.1rc0/yolox_nano.onnx",
    { signal: AbortSignal.timeout(120000) },
  );
  const bytes = Buffer.from(await result.arrayBuffer());
  if (!result.ok || !hash(bytes)) throw Error("YOLOX Nano checksum failed");
  await writeFile(nano, bytes);
}
for (const file of [
  "ort.wasm.min.mjs",
  "ort-wasm-simd-threaded.mjs",
  "ort-wasm-simd-threaded.wasm",
])
  await copyFile("node_modules/onnxruntime-web/dist/" + file, dir + file);
for (const lang of ["eng", "hin"]) {
  const file = lang + ".traineddata.gz";
  await copyFile(
    "node_modules/@tesseract.js-data/" + lang + "/4.0.0_best_int/" + file,
    dir + file,
  );
}
for (const prefix of ["", "-simd", "-relaxedsimd"]) {
  const file = "tesseract-core" + prefix + "-lstm.wasm.js";
  await copyFile("node_modules/tesseract.js-core/" + file, dir + file);
}
await copyFile(
  "node_modules/tesseract.js/dist/worker.min.js",
  dir + "worker.min.js",
);

for (const file of [
  "pdf.min.mjs",
  "pdf.worker.min.mjs",
  "pdf.renderer.min.mjs",
])
  await copyFile("node_modules/pdfjs-dist/build/" + file, dir + file);

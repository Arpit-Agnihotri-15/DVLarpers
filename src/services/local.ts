import * as tf from "@tensorflow/tfjs";
import { setWasmPaths } from "@tensorflow/tfjs-backend-wasm";
import * as coco from "@tensorflow-models/coco-ssd";
import { createWorker } from "tesseract.js";
import sharp from "sharp";
import path from "node:path";
import { readFile } from "node:fs/promises";

const root = path.join(process.cwd(), "models");
async function loadDetector() {
  setWasmPaths(
    path.join(
      process.cwd(),
      "node_modules/@tensorflow/tfjs-backend-wasm/dist",
    ) + path.sep,
  );
  await tf.setBackend("wasm");
  const graph = JSON.parse(
    await readFile(path.join(root, "model.json"), "utf8"),
  );
  const manifest = graph.weightsManifest[0];
  const data = Buffer.concat(
    await Promise.all(
      manifest.paths.map((name: string) => readFile(path.join(root, name))),
    ),
  );
  const handler = tf.io.fromMemory({
    modelTopology: graph.modelTopology,
    weightSpecs: manifest.weights,
    weightData: Uint8Array.from(data).buffer,
  });
  tf.io.registerLoadRouter((url) =>
    url === "sanjaya://model" ? handler : null!,
  );
  return coco.load({ modelUrl: "sanjaya://model" });
}
let detector: ReturnType<typeof loadDetector> | undefined;

export async function detect(image: Buffer) {
  const { data, info } = await sharp(image)
    .resize({ width: 720, height: 720, fit: "inside" })
    .removeAlpha()
    .toColourspace("srgb")
    .raw()
    .toBuffer({ resolveWithObject: true });
  detector ??= loadDetector().catch((e) => {
    detector = undefined;
    throw e;
  });
  const model = await detector;
  const input = tf.tensor3d(
    new Uint8Array(data),
    [info.height, info.width, 3],
    "int32",
  );
  try {
    const found = await model.detect(input, 5, 0.5);
    return found.map(({ class: name, score, bbox: [x, y, w, h] }) => ({
      name,
      score,
      x: (x + w / 2) / info.width,
      y: (y + h / 2) / info.height,
      width: w / info.width,
      height: h / info.height,
    }));
  } finally {
    input.dispose();
  }
}

export async function read(image: Buffer) {
  const worker = await createWorker(["eng", "hin"], 1, {
    langPath: root,
    cacheMethod: "none",
    errorHandler: () => {},
  });
  try {
    const { data } = await worker.recognize(
      image,
      {},
      { text: true, blocks: true },
    );
    const lines = (data.blocks ?? []).flatMap((block) =>
      block.paragraphs.flatMap((p) => p.lines),
    );
    const text = lines
      .map((line) =>
        line.words
          .map((w) => (w.confidence < 45 ? "[unclear]" : w.text))
          .join(" "),
      )
      .join("\n")
      .trim();
    return {
      text,
      unclear: !text || text.includes("[unclear]") || data.confidence < 65,
    };
  } finally {
    await worker.terminate();
  }
}

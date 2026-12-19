import { infer, agree } from "./yolo";
const root = self.location.origin + "/engines/";
async function load(size: number) {
  const path = root + "ort.wasm.min.mjs";
  const ort: typeof import("onnxruntime-web") = await import(
    /* webpackIgnore: true */ path
  );
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = root;
  const model = await ort.InferenceSession.create(
    root + (size === 416 ? "nano" : "yolox") + ".onnx",
  );
  return { ort, model };
}
let ready: ReturnType<typeof load> | undefined;
let queue = Promise.resolve();
self.onmessage = ({
  data: { id, size, image, still },
}: MessageEvent<{
  id: number;
  size: number;
  image?: ImageData;
  still: boolean;
}>) => {
  ready ??= load(size);
  const modelReady = ready;
  queue = queue.then(async () => {
    try {
      const { model, ort } = await modelReady;
      if (!image) {
        self.postMessage({ id, boxes: [] });
        return;
      }
      const run = (flip: boolean) =>
        infer(
          model,
          ort.Tensor,
          image.data,
          image.width,
          image.height,
          flip,
          size,
        );
      const first = await run(false);
      const boxes = still ? agree(first, await run(true)) : first;
      self.postMessage({ id, boxes });
    } catch {
      self.postMessage({ id, error: true });
    }
  });
};

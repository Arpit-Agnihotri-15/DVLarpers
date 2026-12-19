import type { infer } from "./yolo";
type Boxes = Awaited<ReturnType<typeof infer>>;
function engine(size: 416 | 640) {
  let worker: Worker | undefined,
    serial = 0,
    idle = 0;
  const jobs = new Map<
    number,
    { resolve: (b: Boxes) => void; reject: (e: Error) => void; timer: number }
  >();
  function reset() {
    worker?.terminate();
    worker = undefined;
    clearTimeout(idle);
    for (const job of jobs.values()) {
      clearTimeout(job.timer);
      job.reject(new Error("Vision unavailable"));
    }
    jobs.clear();
  }
  return (image?: ImageData, still = false) =>
    new Promise<Boxes>((resolve, reject) => {
      if (!worker) {
        const w = (worker = new Worker(
          new URL("./vision.worker.ts", import.meta.url),
          { type: "module" },
        ));
        w.onerror = reset;
        w.onmessage = ({ data }) => {
          if (worker !== w) return;
          if (data.error) {
            reset();
            return;
          }
          const item = jobs.get(data.id);
          if (!item) return;
          clearTimeout(item.timer);
          jobs.delete(data.id);
          item.resolve(data.boxes);
          if (!jobs.size) idle = window.setTimeout(reset, 90000);
        };
      }
      clearTimeout(idle);
      const id = ++serial;
      jobs.set(id, { resolve, reject, timer: window.setTimeout(reset, 65000) });
      worker.postMessage(
        { id, size, image, still },
        image ? [image.data.buffer] : [],
      );
    });
}
const fast = engine(416),
  full = engine(640);
export function warm(detailed = false) {
  void (detailed ? full : fast)().catch(() => {});
}
function capture(
  image: CanvasImageSource,
  w: number,
  h: number,
  size: number,
  c = document.createElement("canvas"),
) {
  const scale = size / Math.max(w, h);
  const width = Math.max(1, Math.round(w * scale)),
    height = Math.max(1, Math.round(h * scale));
  if (c.width !== width) c.width = width;
  if (c.height !== height) c.height = height;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height);
  const data = pixels.data;
  let sum = 0,
    samples = 0;
  for (let i = 0; i < data.length; i += 64) {
    sum += (data[i] + 2 * data[i + 1] + data[i + 2]) / 4;
    samples++;
  }
  const mean = sum / samples;
  if (mean > 8 && mean < 65) {
    const gain = Math.min(1.8, 82 / mean);
    for (let i = 0; i < data.length; i += 4) {
      data[i] *= gain;
      data[i + 1] *= gain;
      data[i + 2] *= gain;
    }
  }
  return pixels;
}
export async function scanStill(
  image: ImageBitmap,
  detailed: boolean,
  signal: AbortSignal,
) {
  const pixels = capture(
    image,
    image.width,
    image.height,
    detailed ? 640 : 416,
  );
  const data = pixels.data;
  let uniform = true;
  for (let i = 4; i < data.length; i += 4) {
    if (
      data[i] !== data[0] ||
      data[i + 1] !== data[1] ||
      data[i + 2] !== data[2] ||
      data[i + 3] !== data[3]
    ) {
      uniform = false;
      break;
    }
  }
  if (uniform) return { items: [] as Boxes, model: "Uniform image" };
  if (!detailed) {
    const boxes = await fast(pixels, true);
    signal.throwIfAborted();
    if (boxes.length && boxes.some((i) => i.score >= 0.64))
      return { items: boxes, model: "YOLOX Nano" };
  }
  return {
    items: await full(
      detailed ? pixels : capture(image, image.width, image.height, 640),
      true,
    ),
    model: "YOLOX S",
  };
}
export function frame(
  video: HTMLVideoElement,
  c: HTMLCanvasElement,
  detailed = false,
) {
  return (detailed ? full : fast)(
    capture(
      video,
      video.videoWidth,
      video.videoHeight,
      detailed ? 640 : 416,
      c,
    ),
  );
}

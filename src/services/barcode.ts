import {
  MultiFormatReader,
  DecodeHintType,
  RGBLuminanceSource,
  BinaryBitmap,
  HybridBinarizer,
} from "@zxing/library";
export async function barcode(image: HTMLImageElement, signal: AbortSignal) {
  await image.decode();
  const native = (
    window as Window & {
      BarcodeDetector?: new () => {
        detect: (img: HTMLImageElement) => Promise<{ rawValue: string }[]>;
      };
    }
  ).BarcodeDetector;
  if (native) {
    try {
      const found = await new native().detect(image);
      if (found[0]?.rawValue) return found[0].rawValue;
    } catch {}
  }
  const reader = new MultiFormatReader();
  reader.setHints(new Map([[DecodeHintType.TRY_HARDER, true]]));
  const canvas = document.createElement("canvas");
  const rawWidth = image.naturalWidth,
    rawHeight = image.naturalHeight;
  for (const [crop, rotate, res] of [
    [1, 0, 1024],
    [1, 1, 1440],
    [0.56, 0, 1100],
    [0.56, 1, 1100],
  ]) {
    signal.throwIfAborted();
    const a = rawWidth * crop,
      b = rawHeight * crop,
      scale = Math.min(4, res / Math.max(a, b));
    const w = Math.max(1, Math.round(a * scale)),
      h = Math.max(1, Math.round(b * scale));
    canvas.width = (rotate ? h : w) + 48;
    canvas.height = (rotate ? w : h) + 48;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    if (rotate) ctx.rotate(Math.PI / 2);
    ctx.imageSmoothingEnabled = scale < 1;
    ctx.drawImage(
      image,
      (rawWidth - a) / 2,
      (rawHeight - b) / 2,
      a,
      b,
      -w / 2,
      -h / 2,
      w,
      h,
    );
    const { data, width, height } = ctx.getImageData(
      0,
      0,
      canvas.width,
      canvas.height,
    );
    const gray = new Uint8ClampedArray(width * height);
    for (let i = 0; i < gray.length; i++)
      gray[i] = (data[i * 4] + 2 * data[i * 4 + 1] + data[i * 4 + 2]) >> 2;
    for (const invert of [false, true]) {
      signal.throwIfAborted();
      if (invert)
        for (let y = 24; y < height - 24; y++)
          for (let x = 24; x < width - 24; x++)
            gray[y * width + x] = 255 - gray[y * width + x];
      try {
        const bitmap = new BinaryBitmap(
          new HybridBinarizer(new RGBLuminanceSource(gray, width, height)),
        );
        const text = reader.decodeWithState(bitmap).getText();
        if (text) return text;
      } catch {
      } finally {
        reader.reset();
      }
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }
  throw Error("Unreadable");
}

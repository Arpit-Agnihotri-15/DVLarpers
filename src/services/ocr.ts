import type { Worker, ImageLike, PSM } from "tesseract.js";
// Find content on near-uniform screenshot margins. Avoid cropping natural photos.
export function region(gray: Uint8Array, w: number, h: number) {
  const border = [
    gray[0],
    gray[w - 1],
    gray[(h - 1) * w],
    gray[w * h - 1],
  ].sort((a, b) => a - b);
  const bg = border[1];
  let left = w,
    right = -1,
    top = h,
    bottom = -1,
    ink = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (Math.abs(gray[y * w + x] - bg) < 38) continue;
      ink++;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  if (ink < 8) return null;
  const trim = ink < w * h * 0.24 && border[3] - border[0] < 36;
  left = Math.max(0, left - 3);
  top = Math.max(0, top - 3);
  right = Math.min(w - 1, right + 3);
  bottom = Math.min(h - 1, bottom + 3);
  const width = trim ? right - left + 1 : w,
    height = trim ? bottom - top + 1 : h;
  return {
    left: trim ? left : 0,
    top: trim ? top : 0,
    width,
    height,
    invert: bg < 100 && trim,
    scale: Math.min(
      height < 30 ? 4 : 5,
      2200 / Math.max(width, height),
      Math.max(1, Math.min(5, 1550 / width), 55 / height),
    ),
  };
}
export async function transcribe(
  worker: Worker,
  original: ImageLike,
  clean: ImageLike,
  line: boolean,
  signal: AbortSignal,
) {
  const candidates: { text: string; quality: number; weak: boolean }[] = [];
  for (const [img, psm] of [
    [clean, line ? "7" : "6"],
    [original, "3"],
    [clean, "11"],
  ] as const) {
    signal.throwIfAborted();
    await worker.setParameters({ tessedit_pageseg_mode: psm as PSM });
    const { data } = await worker.recognize(
      img,
      {},
      { text: true, blocks: true },
    );
    const lines = (data.blocks ?? []).flatMap((block) =>
      block.paragraphs.flatMap((p) => p.lines),
    );
    const quality = data.confidence;
    const text = lines
      .map((l) =>
        l.words
          .map((w) => (w.confidence < 58 ? "[unclear]" : w.text))
          .join(" "),
      )
      .join("\n")
      .trim();
    if (
      quality >= 54 &&
      text.replaceAll("[unclear]", "").match(/[\p{L}\p{N}]/u)
    )
      candidates.push({
        text,
        quality,
        weak: quality < 80 || text.includes("[unclear]"),
      });
    if (
      quality >= 91 &&
      text &&
      !text.includes("[unclear]") &&
      (text.length > 6 || (line && quality >= 94 && text.length >= 3))
    )
      break;
  }
  const best = candidates.sort((a, b) => b.quality - a.quality)[0];
  if (!best) return { text: "", unclear: true };
  const conflict = candidates.some(
    (c) =>
      c.quality >= 80 &&
      c.text.replace(/\s/g, "") !== best.text.replace(/\s/g, ""),
  );
  return { text: best.text, unclear: best.weak || conflict };
}

// Estimate small text tilt only when a row projection is substantially clearer.
export function skew(gray: Uint8Array, w: number, h: number, invert: boolean) {
  if (w < 200 || h < 50) return 0;
  const points: number[] = [];
  const step = Math.max(1, Math.floor(Math.sqrt((w * h) / 220000)));
  for (let y = 0; y < h; y += step)
    for (let x = 0; x < w; x += step) {
      const v = gray[y * w + x];
      if (invert ? v > 165 : v < 95) points.push(x, y);
      if (points.length > 80000) return 0;
    }
  if (points.length < 400 || points.length * step * step > w * h * 0.42)
    return 0;
  const score = (deg: number) => {
    const slope = Math.tan((deg * Math.PI) / 180);
    const rows = new Uint32Array(Math.ceil((h + w * 0.32) / step) + 4);
    let s = 0;
    for (let i = 0; i < points.length; i += 2) {
      const row = Math.round(
        (points[i + 1] + w * 0.16 - points[i] * slope) / step,
      );
      s += 2 * rows[row] + 1;
      rows[row]++;
    }
    return s;
  };
  const base = score(0);
  let best = base,
    angle = 0;
  for (let a = -8; a <= 8; a += 0.5) {
    const value = score(a);
    if (value > best) {
      best = value;
      angle = a;
    }
  }
  return Math.abs(angle) >= 1 && best > base * 1.22
    ? (-angle * Math.PI) / 180
    : 0;
}

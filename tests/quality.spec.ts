import { test, expect } from "@playwright/test";
import { tracker, agree } from "../src/services/yolo";
import { quality } from "../src/components/Coach";
import { skew } from "../src/services/ocr";
test("Tracking matches the nearest same-label box and never reports stale tracks", () => {
  const box = (x: number) => ({
    x,
    y: 0.5,
    width: 0.35,
    height: 0.3,
    score: 0.91,
    name: "chair",
    hindi: "कुर्सी",
  });
  const track = tracker();
  const [a, b] = track([box(0.2), box(0.72)]);
  const next = track(agree([box(0.73), box(0.22)], [box(0.2), box(0.72)]));
  expect(next.map((i) => i.track)).toEqual([b.track, a.track]);
  expect(track([])).toEqual([]);
  expect(track([box(0.22)])[0].track).toBe(a.track);
  expect(agree([box(0.2)], [box(0.9)])).toEqual([]);
});
test("Guidance distinguishes dark, bright, flat, blurred and sharp frames", () => {
  const w = 192,
    h = 144;
  function scene(fn: (x: number, y: number) => number) {
    const pixels = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++)
      pixels.fill(fn(i % w, Math.floor(i / w)), 4 * i, 4 * i + 3);
    return quality(pixels, w, h);
  }
  expect(scene(() => 10)).toBe(1);
  expect(scene(() => 253)).toBe(2);
  expect(scene(() => 120)).toBe(3);
  expect(scene((x) => 40 + x)).toBe(4);
  expect(
    scene((x, y) => (x > 35 && x < 150 && y > 40 && y < 100 ? 20 : 230)),
  ).toBe(0);
});
test("Row projection estimates small document tilt in both directions", () => {
  for (const angle of [-6, 0, 4]) {
    const w = 600,
      h = 320,
      gray = new Uint8Array(w * h).fill(255);
    for (let y = 90; y < 250; y += 30)
      for (let x = 50; x < 550; x++)
        if (x % 13 < 9)
          for (let j = 0; j < 5; j++)
            gray[
              (y + j + Math.round(x * Math.tan((angle * Math.PI) / 180))) * w +
                x
            ] = 0;
    expect(
      Math.abs((skew(gray, w, h, false) * 180) / Math.PI + angle),
    ).toBeLessThan(0.6);
  }
});

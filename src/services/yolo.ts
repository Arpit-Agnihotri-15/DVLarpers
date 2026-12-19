import type { InferenceSession, Tensor } from "onnxruntime-web";
type Box = {
  name: string;
  hindi: string;
  x: number;
  y: number;
  width: number;
  height: number;
  score: number;
};
const labels = () => Object.keys(hindi);
function overlap(a: Box, b: Box) {
  const w = Math.max(
    0,
    Math.min(a.width, b.width, (a.width + b.width) / 2 - Math.abs(a.x - b.x)),
  );
  const h = Math.max(
    0,
    Math.min(
      a.height,
      b.height,
      (a.height + b.height) / 2 - Math.abs(a.y - b.y),
    ),
  );
  return (w * h) / (a.width * a.height + b.width * b.height - w * h);
}
export async function infer(
  session: InferenceSession,
  TensorClass: typeof Tensor,
  rgb: Uint8Array | Uint8ClampedArray,
  w: number,
  h: number,
  flip = false,
  size = 640,
) {
  const plane = size * size,
    channels = rgb.length === w * h * 4 ? 4 : 3;
  const data = new Float32Array(3 * plane).fill(114);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = y * size + x,
        j = (y * w + (flip ? w - 1 - x : x)) * channels;
      data[k] = rgb[j + 2];
      data[k + plane] = rgb[j + 1];
      data[k + 2 * plane] = rgb[j];
    }
  const result = await session.run({
    [session.inputNames[0]]: new TensorClass("float32", data, [
      1,
      3,
      size,
      size,
    ]),
  });
  const arr = result[session.outputNames[0]].data as Float32Array;
  const boxes: Box[] = [],
    names = labels();
  let n = 0;
  for (const stride of [8, 16, 32])
    for (let iy = 0; iy < size / stride; iy++)
      for (let ix = 0; ix < size / stride; ix++, n += 85) {
        if (arr[n + 4] < 0.25) continue;
        let best = 5;
        for (let j = 6; j < 85; j++) if (arr[n + j] > arr[n + best]) best = j;
        const score = arr[n + 4] * arr[n + best];
        if (score < 0.27) continue;
        const cx = (arr[n] + ix) * stride,
          cy = (arr[n + 1] + iy) * stride;
        const dx = (Math.exp(arr[n + 2]) * stride) / 2,
          dy = (Math.exp(arr[n + 3]) * stride) / 2;
        const l = Math.max(0, cx - dx),
          r = Math.min(w, cx + dx),
          t = Math.max(0, cy - dy),
          b = Math.min(h, cy + dy);
        if (r - l < 6 || b - t < 6) continue;
        const name = names[best - 5],
          x = (l + r) / 2 / w;
        boxes.push({
          name,
          hindi: hindi[name],
          score,
          x: flip ? 1 - x : x,
          y: (t + b) / 2 / h,
          width: (r - l) / w,
          height: (b - t) / h,
        });
      }
  const kept: Box[] = [];
  for (const box of boxes.sort((a, b) => b.score - a.score)) {
    if (
      !kept.some((a) => overlap(a, box) > (a.name === box.name ? 0.46 : 0.76))
    )
      kept.push(box);
  }
  return kept.slice(0, 40);
}
export function agree(a: Box[], b: Box[]) {
  const items: Box[] = [];
  const available = [...b];
  for (const box of a) {
    let idx = -1,
      best = 0.43;
    for (const [i, other] of available.entries()) {
      if (other.name !== box.name) continue;
      const value = overlap(box, other);
      if (value > best) {
        best = value;
        idx = i;
      }
    }
    if (idx < 0) continue;
    const other = available.splice(idx, 1)[0],
      score = (box.score + other.score) / 2;
    if (score >= 0.48 && Math.min(other.score, box.score) > 0.33)
      items.push({ ...box, score });
  }
  return items.slice(0, 10);
}
const hindi: Record<string, string> = {
  person: "व्यक्ति",
  bicycle: "साइकिल",
  car: "कार",
  motorcycle: "मोटरसाइकिल",
  airplane: "विमान",
  bus: "बस",
  train: "ट्रेन",
  truck: "ट्रक",
  boat: "नाव",
  "traffic light": "ट्रैफ़िक लाइट",
  "fire hydrant": "अग्निशमन नल",
  "stop sign": "रुकने का संकेत",
  "parking meter": "पार्किंग मीटर",
  bench: "बेंच",
  bird: "पक्षी",
  cat: "बिल्ली",
  dog: "कुत्ता",
  horse: "घोड़ा",
  sheep: "भेड़",
  cow: "गाय",
  elephant: "हाथी",
  bear: "भालू",
  zebra: "ज़ेब्रा",
  giraffe: "जिराफ़",
  backpack: "बैग",
  umbrella: "छाता",
  handbag: "हैंडबैग",
  tie: "टाई",
  suitcase: "सूटकेस",
  frisbee: "फ्रिस्बी",
  skis: "स्की",
  snowboard: "स्नोबोर्ड",
  "sports ball": "गेंद",
  kite: "पतंग",
  "baseball bat": "बल्ला",
  "baseball glove": "दस्ताना",
  skateboard: "स्केटबोर्ड",
  surfboard: "सर्फ़बोर्ड",
  "tennis racket": "रैकेट",
  bottle: "बोतल",
  "wine glass": "गिलास",
  cup: "कप",
  fork: "काँटा",
  knife: "चाकू",
  spoon: "चम्मच",
  bowl: "कटोरा",
  banana: "केला",
  apple: "सेब",
  sandwich: "सैंडविच",
  orange: "संतरा",
  broccoli: "ब्रोकली",
  carrot: "गाजर",
  "hot dog": "हॉट डॉग",
  pizza: "पिज़्ज़ा",
  donut: "डोनट",
  cake: "केक",
  chair: "कुर्सी",
  couch: "सोफ़ा",
  "potted plant": "पौधा",
  bed: "बिस्तर",
  "dining table": "मेज़",
  toilet: "शौचालय",
  tv: "टीवी",
  laptop: "लैपटॉप",
  mouse: "माउस",
  remote: "रिमोट",
  keyboard: "कीबोर्ड",
  "cell phone": "फ़ोन",
  microwave: "माइक्रोवेव",
  oven: "ओवन",
  toaster: "टोस्टर",
  sink: "सिंक",
  refrigerator: "फ़्रिज",
  book: "किताब",
  clock: "घड़ी",
  vase: "फूलदान",
  scissors: "कैंची",
  "teddy bear": "खिलौना भालू",
  "hair drier": "हेयर ड्रायर",
  toothbrush: "टूथब्रश",
};

// Associate only freshly confirmed boxes. Never announce a vanished track.
export function tracker() {
  let seq = 0;
  let tracks: (Box & { track: number; missed: number })[] = [];
  return (frame: Box[]) => {
    const unmatched = [...tracks];
    const visible = frame.map((box) => {
      let index = -1,
        best = 0.32;
      unmatched.forEach((prev, i) => {
        if (prev.name !== box.name) return;
        const score = overlap(prev, box);
        if (score > best) {
          best = score;
          index = i;
        }
      });
      if (index === -1) return { ...box, track: ++seq, missed: 0 };
      const prev = unmatched.splice(index, 1)[0];
      const smooth = (a: number, b: number) => 0.72 * a + 0.28 * b;
      return {
        ...box,
        x: smooth(box.x, prev.x),
        y: smooth(box.y, prev.y),
        width: smooth(box.width, prev.width),
        height: smooth(box.height, prev.height),
        track: prev.track,
        missed: 0,
      };
    });
    tracks = [
      ...visible,
      ...unmatched
        .filter((t) => t.missed < 2)
        .map((t) => ({ ...t, missed: t.missed + 1 })),
    ];
    return visible;
  };
}

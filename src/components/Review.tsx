import { useState, useEffect } from "react";
import { Crop, RotateCw } from "lucide-react";
export default function Review({
  src,
  h,
  busy,
  apply,
  pending,
}: {
  pending: (v: boolean) => void;
  src: string;
  h: boolean;
  busy: boolean;
  apply: (
    src: string,
    rotation: number,
    left: number,
    top: number,
    factor: number,
  ) => void;
}) {
  const t = (a: string, b: string) => (h ? b : a);
  const [zoom, set] = useState(1),
    [x, horizontal] = useState(50),
    [y, vertical] = useState(50);
  const [tip, hint] = useState("");
  useEffect(() => {
    pending(zoom > 1);
    return () => pending(false);
  }, [zoom, pending]);
  function inspect(img: HTMLImageElement) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0, 64, 64);
    const pixels = ctx.getImageData(0, 0, 64, 64).data;
    let sum = 0,
      min = 255,
      max = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const l = (pixels[i] + 2 * pixels[i + 1] + pixels[i + 2]) / 4;
      sum += l;
      max = Math.max(l, max);
      min = Math.min(l, min);
    }
    const avg = sum / 4096;
    hint(
      max - min < 24
        ? t(
            "Very little contrast. Try another photo.",
            "कंट्रास्ट कम है। दूसरी फ़ोटो लें।",
          )
        : avg < 22
          ? t(
              "Mostly dark. Check the lighting or crop to the text.",
              "फ़ोटो गहरी है। रोशनी जाँचें या पाठ तक काटें।",
            )
          : Math.min(img.naturalWidth, img.naturalHeight) < 140
            ? t(
                "Small image. A closer photo may help.",
                "फ़ोटो छोटी है। पास से फ़ोटो लें।",
              )
            : "",
    );
  }
  return (
    <>
      <div className="frame">
        <div>
          <img
            className="preview"
            onLoad={(e) => inspect(e.currentTarget)}
            src={src}
            alt={t("Selected photo", "चुनी गई फ़ोटो")}
          />
          {zoom > 1 && (
            <span
              style={{
                width: 100 / zoom + "%",
                height: 100 / zoom + "%",
                left: x * (1 - 1 / zoom) + "%",
                top: y * (1 - 1 / zoom) + "%",
              }}
            />
          )}
        </div>
      </div>
      <p role="status">{tip}</p>
      <details>
        <summary>
          {t("Crop or rotate before analysis", "जाँच से पहले काटें या घुमाएँ")}
        </summary>
        <fieldset className="edit" disabled={busy}>
          <p>
            {t(
              "Remove private details or isolate small text. Apply to update the preview.",
              "निजी जानकारी हटाएँ या छोटा पाठ चुनें। बदलाव लागू करें।",
            )}
          </p>
          <label>
            {t("Zoom", "ज़ूम")} {zoom}×
            <input
              type="range"
              min={1}
              max={6}
              step={0.25}
              value={zoom}
              onChange={(e) => set(+e.target.value)}
            />
          </label>
          {zoom > 1 && (
            <>
              <label>
                {t("Horizontal position", "क्षैतिज स्थिति")}
                <input
                  type="range"
                  value={x}
                  onChange={(e) => horizontal(+e.target.value)}
                />
              </label>
              <label>
                {t("Vertical position", "ऊर्ध्वाधर स्थिति")}
                <input
                  type="range"
                  value={y}
                  onChange={(e) => vertical(+e.target.value)}
                />
              </label>
            </>
          )}
          <div className="row">
            <button
              disabled={zoom === 1}
              className="primary"
              onClick={() => apply(src, 0, x, y, zoom)}
            >
              <Crop />
              {t("Apply crop", "काटें")}
            </button>
            <button onClick={() => apply(src, 1, 0, 0, 1)}>
              <RotateCw />
              {t("Rotate 90°", "90° घुमाएँ")}
            </button>
          </div>
        </fieldset>
      </details>
    </>
  );
}
export async function adjust(
  src: string,
  rotation: number,
  x: number,
  y: number,
  zoom: number,
) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const canvas = document.createElement("canvas");
  const w = Math.max(1, Math.round(img.width / zoom)),
    h = Math.max(1, Math.round(img.height / zoom));
  canvas.width = rotation ? h : w;
  canvas.height = rotation ? w : h;
  const ctx = canvas.getContext("2d")!;
  if (rotation) {
    ctx.translate(h, 0);
    ctx.rotate(Math.PI / 2);
  }
  ctx.drawImage(
    img,
    ((img.width - w) * x) / 100,
    ((img.height - h) * y) / 100,
    w,
    h,
    0,
    0,
    w,
    h,
  );
  return new Promise<Blob>((ok, fail) =>
    canvas.toBlob((blob) => (blob ? ok(blob) : fail()), "image/png"),
  );
}

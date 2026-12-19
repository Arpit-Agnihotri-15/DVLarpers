import { useState, useEffect, useRef } from "react";
import { Camera, ScanBarcode, Palette, ZoomIn } from "lucide-react";
export default function Tools({
  h,
  say,
  stop,
}: {
  h: boolean;
  say: (s: string) => void;
  stop: () => void;
}) {
  const t = (a: string, b: string) => (h ? b : a);
  const [zoom, set] = useState(1),
    [label, show] = useState(""),
    [source, url] = useState(""),
    [busy, wait] = useState(false),
    [contrast, enhance] = useState(false);
  const photo = useRef<HTMLImageElement>(null),
    run = useRef(0);
  useEffect(
    () => () => {
      run.current++;
      if (source) URL.revokeObjectURL(source);
    },
    [source],
  );
  function output(s: string) {
    show(s);
    say(s);
  }
  function color() {
    const image = photo.current!;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      image,
      image.naturalWidth * 0.48,
      image.naturalHeight * 0.48,
      image.naturalWidth * 0.04,
      image.naturalHeight * 0.04,
      0,
      0,
      1,
      1,
    );
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    const hi = Math.max(r, g, b),
      lo = Math.min(r, g, b),
      d = hi - lo;
    const hue =
      ((hi === r ? (g - b) / d : hi === g ? 2 + (b - r) / d : 4 + (r - g) / d) *
        60 +
        360) %
      360;
    const i =
      hi < 36
        ? 0
        : d < 24
          ? hi > 222
            ? 1
            : 2
          : hue < 15 || hue >= 345
            ? 3
            : hue < 45
              ? hi < 170
                ? 4
                : 5
              : hue < 70
                ? 6
                : hue < 166
                  ? 7
                  : hue < 193
                    ? 8
                    : hue < 255
                      ? 9
                      : hue < 299
                        ? 10
                        : 11;
    const names = h
      ? [
          "काला",
          "सफ़ेद",
          "धूसर",
          "लाल",
          "भूरा",
          "नारंगी",
          "पीला",
          "हरा",
          "फ़िरोज़ी",
          "नीला",
          "बैंगनी",
          "गुलाबी",
        ]
      : [
          "black",
          "white",
          "grey",
          "red",
          "brown",
          "orange",
          "yellow",
          "green",
          "cyan",
          "blue",
          "purple",
          "pink",
        ];
    output(
      t("Approximate center color: ", "बीच का अनुमानित रंग: ") +
        names[i] +
        t(". Lighting can change the result.", "। रोशनी से परिणाम बदल सकता है।"),
    );
  }
  async function scan() {
    const id = ++run.current;
    wait(true);
    try {
      const { BrowserMultiFormatReader } = await import("@zxing/library");
      const result =
        await new BrowserMultiFormatReader().decodeFromImageElement(
          photo.current!,
        );
      if (id === run.current)
        output(
          t("Code contents: ", "कोड में लिखा है: ") +
            result.getText().slice(0, 1000),
        );
    } catch {
      if (id === run.current)
        output(
          t(
            "No readable code. Center it and avoid glare.",
            "कोड नहीं मिला। चमक से बचाकर बीच में रखें।",
          ),
        );
    } finally {
      if (id === run.current) wait(false);
    }
  }
  return (
    <section className="panel">
      <p>
        {t(
          "Inspect a photo on this device. Center the color or barcode before capturing. Links never open automatically.",
          "इसी डिवाइस पर फ़ोटो जाँचें। रंग या बारकोड बीच में रखें। लिंक अपने आप नहीं खुलते।",
        )}
      </p>
      <div className="row">
        {[true, false].map((camera) => (
          <label key={String(camera)} className="picker">
            <Camera />
            {camera ? t("Camera", "कैमरा") : t("Gallery", "गैलरी")}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture={camera ? "environment" : undefined}
              onChange={(e) => {
                stop();
                show("");
                wait(false);
                set(1);
                const file = e.target.files?.[0];
                if (file && file.size < 25000000)
                  url(URL.createObjectURL(file));
                else show(t("Choose a smaller image.", "छोटी फ़ोटो चुनें।"));
                e.target.value = "";
              }}
            />
          </label>
        ))}
      </div>
      {source && (
        <>
          <div className="inspection">
            <img
              ref={photo}
              src={source}
              alt={t("Selected photo", "चुनी गई फ़ोटो")}
              style={{
                width: zoom * 100 + "%",
                maxWidth: "none",
                filter: contrast ? "grayscale(1) contrast(1.8)" : "none",
              }}
              onError={() => {
                url("");
                show(t("Invalid photo", "अमान्य फ़ोटो"));
              }}
            />
          </div>
          <label>
            <ZoomIn /> {t("Magnification", "आवर्धन")} {zoom}×
            <input
              type="range"
              min={1}
              max={5}
              step={0.5}
              value={zoom}
              onChange={(e) => set(Number(e.target.value))}
            />
          </label>
          <div className="row">
            <button onClick={color}>
              <Palette />
              {t("Center color", "बीच का रंग")}
            </button>
            <button disabled={busy} onClick={scan}>
              <ScanBarcode />
              {t("Scan code", "कोड पढ़ें")}
            </button>
            <button aria-pressed={contrast} onClick={() => enhance(!contrast)}>
              {t("High contrast", "अधिक कंट्रास्ट")}
            </button>
          </div>
        </>
      )}
      <p role="status">{label}</p>
    </section>
  );
}

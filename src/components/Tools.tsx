import { useState, useEffect, useRef } from "react";
import { Camera, ScanText, ScanBarcode, Palette, ZoomIn } from "lucide-react";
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
    run = useRef(0),
    job = useRef<AbortController | null>(null),
    fileRef = useRef<File | null>(null);
  useEffect(
    () => () => {
      run.current++;
      job.current?.abort();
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
  async function inspect(read: boolean) {
    const id = ++run.current;
    job.current?.abort();
    const task = (job.current = new AbortController());
    wait(true);
    stop();
    show(read ? t("Reading…", "पढ़ रहे हैं…") : t("Scanning…", "जाँच जारी है…"));
    try {
      const image = photo.current!;
      await image.decode();
      task.signal.throwIfAborted();
      let text: string;
      if (read) {
        const { onDevice } = await import("../services/private");
        const r = await onDevice(fileRef.current!, "text", task.signal);
        text =
          r.mode === "text" && r.text
            ? (r.unclear ? t("Check unclear words. ", "अस्पष्ट शब्द जाँचें। ") : "") +
              r.text
            : t(
                "No readable text. Try a closer photo.",
                "पाठ स्पष्ट नहीं है। पास से फ़ोटो लें।",
              );
      } else {
        const { barcode } = await import("../services/barcode");
        text =
          t("Code contents: ", "कोड में लिखा है: ") +
          (await barcode(image, task.signal)).slice(0, 1000);
      }
      if (id === run.current) output(text);
    } catch {
      if (id === run.current)
        output(
          read
            ? t(
                "Could not read this photo. Try again.",
                "फ़ोटो पढ़ नहीं सके। फिर कोशिश करें।",
              )
            : t(
                "No readable code. Center it and avoid glare.",
                "कोड नहीं मिला। चमक से बचाकर बीच में रखें।",
              ),
        );
    } finally {
      if (id === run.current) wait(false);
    }
  }
  return (
    <section className="panel pocketPanel">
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
                run.current++;
                job.current?.abort();
                if (
                  file &&
                  file.size < 25000000 &&
                  /^image\/(jpeg|png|webp)$/.test(file.type)
                ) {
                  fileRef.current = file;
                  url(URL.createObjectURL(file));
                } else {
                  fileRef.current = null;
                  url("");
                  show(
                    t(
                      "Choose a JPEG, PNG or WebP under 25 MB.",
                      "25 MB से छोटी JPEG, PNG या WebP चुनें।",
                    ),
                  );
                }
                e.target.value = "";
              }}
            />
          </label>
        ))}
      </div>
      {source && (
        <>
          <div className="row actions">
            <button disabled={busy} onClick={() => inspect(true)}>
              <ScanText />
              {t("Read text", "पाठ पढ़ें")}
            </button>
            <button disabled={busy} onClick={color}>
              <Palette />
              {t("Center color", "बीच का रंग")}
            </button>
            <button disabled={busy} onClick={() => inspect(false)}>
              <ScanBarcode />
              {t("Scan code", "कोड पढ़ें")}
            </button>
            <button aria-pressed={contrast} onClick={() => enhance(!contrast)}>
              {t("High contrast", "अधिक कंट्रास्ट")}
            </button>
          </div>
          {busy && (
            <button
              onClick={() => {
                job.current?.abort();
                run.current++;
                wait(false);
                show("");
              }}
            >
              {t("Cancel", "रद्द करें")}
            </button>
          )}
          <p role="status">{label}</p>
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
        </>
      )}
      {!source && <p role="status">{label}</p>}
    </section>
  );
}

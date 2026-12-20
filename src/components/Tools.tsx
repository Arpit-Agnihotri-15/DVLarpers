import { useState, useEffect, useRef } from "react";
import { Camera, ScanText, ScanBarcode, Palette, ZoomIn } from "lucide-react";
export default function Tools({
  h,
  owner,
  items,
  setItems,
  say,
  stop,
}: {
  h: boolean;
  owner: string;
  items: Map<string, string>;
  setItems: (v: Map<string, string>) => void;
  say: (s: string) => void;
  stop: () => void;
}) {
  const t = (a: string, b: string) => (h ? b : a);
  const key = "sj-labels-" + owner;
  const [saved, keep] = useState(() => {
    try {
      return new Map<string, string>(
        JSON.parse(localStorage.getItem(key) || "[]"),
      );
    } catch {
      return new Map<string, string>();
    }
  });
  const all = new Map([...saved, ...items]);
  function persist(next: Map<string, string>) {
    try {
      if (next.size) localStorage.setItem(key, JSON.stringify([...next]));
      else localStorage.removeItem(key);
      keep(next);
      return true;
    } catch {
      output(t("Storage unavailable.", "संग्रह उपलब्ध नहीं।"));
      return false;
    }
  }
  const [code, identify] = useState("");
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
    identify("");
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
        const raw = await barcode(image, task.signal);
        if (id !== run.current) return;
        const digest = await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(owner + "|" + raw),
        );
        if (id !== run.current) return;
        const fingerprint = Array.from(new Uint8Array(digest), (n) =>
          n.toString(16).padStart(2, "0"),
        ).join("");
        identify(fingerprint);
        const name = all.get(fingerprint);
        text = name
          ? t("Your label for this code is ", "इस कोड का आपका नाम है ") + name
          : t("Code contents: ", "कोड में लिखा है: ") + raw.slice(0, 1000);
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
      {all.size > 0 && (
        <details>
          <summary>
            {t("My items", "मेरी वस्तुएँ")} ({all.size})
          </summary>
          {Array.from(all, ([key, value]) => (
            <div key={key}>
              <button
                onClick={() => {
                  const disk = new Map(saved);
                  if (disk.delete(key) && !persist(disk)) return;
                  const next = new Map(items);
                  next.delete(key);
                  setItems(next);
                  if (code === key) {
                    identify("");
                    show("");
                    stop();
                  }
                }}
              >
                {t("Forget ", "हटाएँ ") + value}
              </button>
            </div>
          ))}
        </details>
      )}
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
                identify("");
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
            <button
              data-voice="toolRead"
              disabled={busy}
              onClick={() => inspect(true)}
            >
              <ScanText />
              {t("Read text", "पाठ पढ़ें")}
            </button>
            <button data-voice="color" disabled={busy} onClick={color}>
              <Palette />
              {t("Center color", "बीच का रंग")}
            </button>
            <button
              data-voice="code"
              disabled={busy}
              onClick={() => inspect(false)}
            >
              <ScanBarcode />
              {t("Scan code", "कोड पढ़ें")}
            </button>
            <button
              data-voice="contrast"
              aria-pressed={contrast}
              onClick={() => enhance(!contrast)}
            >
              {t("High contrast", "अधिक कंट्रास्ट")}
            </button>
          </div>
          {busy && (
            <button
              onClick={() => {
                job.current?.abort();
                run.current++;
                wait(false);
                identify("");
                show("");
              }}
            >
              {t("Cancel", "रद्द करें")}
            </button>
          )}
          <p role="status">{label}</p>
          {code && (
            <form
              key={code}
              onSubmit={(e) => {
                e.preventDefault();
                const name = String(
                  new FormData(e.currentTarget).get("item") || "",
                ).trim();
                if (name) {
                  const disk = new Map(saved);
                  if (new FormData(e.currentTarget).has("remember"))
                    disk.set(code, name);
                  else disk.delete(code);
                  if ((disk.has(code) || saved.has(code)) && !persist(disk))
                    return;
                  setItems(new Map(items).set(code, name));
                  output(t("Label saved. ", "नाम सहेजा गया। ") + name);
                }
              }}
            >
              <label>
                {t("Item name", "वस्तु का नाम")}
                <input
                  name="item"
                  required
                  maxLength={60}
                  defaultValue={all.get(code) || ""}
                />
              </label>
              <p>
                {t(
                  "Matching codes share a name. Saved names are readable on this browser. Use Forget to erase them.",
                  "एक कोड का एक ही नाम होगा। सहेजे नाम इस ब्राउज़र में दिखेंगे। हटाने के लिए हटाएँ चुनें।",
                )}
              </p>
              <label>
                <input
                  type="checkbox"
                  name="remember"
                  defaultChecked={saved.has(code)}
                />
                {t("Remember on this browser", "इस ब्राउज़र में याद रखें")}
              </label>
              <button type="submit">
                {t("Name this code", "कोड का नाम रखें")}
              </button>
            </form>
          )}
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

import { download } from "../services/download";
import { useState } from "react";
import type { Item } from "../services/lens";
export function Reader({
  text,
  h,
  play,
}: {
  text: string;
  h: boolean;
  play: (s: string) => void;
}) {
  const t = (a: string, b: string) => (h ? b : a);
  const [query, search] = useState(""),
    [mark, bookmark] = useState<number | null>(null);
  const [index, set] = useState(0);
  const parts = text
    .split(/\n+|(?<=[.!?।])\s+/)
    .flatMap((x) => x.match(/.{1,200}(?:\s|$)|.{1,200}/gu) || [])
    .filter((x) => x.trim());
  const groups: [string, RegExp][] = [
    [t("Price", "मूल्य"), /₹|\$|\b(?:mrp|price|rs\.?|inr)\b|मूल्य|कीमत/i],
    [
      t("Dates", "तिथियाँ"),
      /\b(?:exp|expiry|expires|mfg|best before|use by)\b|\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|समाप्ति/i,
    ],
    [t("Quantity", "मात्रा"), /\d\s*(?:g|kg|mg|l|ml|oz|pcs)\b|ग्राम|लीटर/i],
    [
      t("Warnings and instructions", "चेतावनी और निर्देश"),
      /warning|caution|keep|directions|avoid|चेतावनी|सावधान|निर्देश/i,
    ],
  ];
  return (
    <>
      <details>
        <summary>{t("Label details", "लेबल विवरण")}</summary>
        <p>
          {t(
            "Matching lines from the scan. Verify numbers against the original.",
            "जाँच की संबंधित पंक्तियाँ। अंक मूल से मिलाएँ।",
          )}
        </p>
        {groups.map(([title, re]) => {
          const found = parts.filter((x) => re.test(x)).join("\n");
          return (
            <article key={title}>
              <strong>{title}</strong>
              <p>{found || t("No match", "नहीं मिला")}</p>
              {found && (
                <button onClick={() => play(found)}>
                  {t("Listen", "सुनें")} · {title}
                </button>
              )}
            </article>
          );
        })}
      </details>
      {!!parts.length && (
        <details>
          <summary>{t("Read in sections", "भागों में पढ़ें")}</summary>
          <label>
            {t("Find in document", "दस्तावेज़ में खोजें")}
            <input
              type="search"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          {!!query.trim() && (
            <div className="row">
              {parts.map(
                (v, i) =>
                  v.toLowerCase().includes(query.toLowerCase()) && (
                    <button key={i} onClick={() => set(i)}>
                      {i + 1} · {v.slice(0, 40)}
                    </button>
                  ),
              )}
            </div>
          )}
          <div className="row">
            <button onClick={() => bookmark(index)}>
              {t("Mark this section", "भाग चिह्नित करें")}
            </button>
            {mark !== null && (
              <button onClick={() => set(mark)}>
                {t("Return to section ", "भाग पर जाएँ ")}
                {mark + 1}
              </button>
            )}
            <button onClick={() => download("sanjaya.txt", text)}>
              {t("Download text", "पाठ डाउनलोड")}
            </button>
          </div>
          <p aria-live="polite">
            {index + 1} / {parts.length} · {parts[index]}
          </p>
          <div className="row">
            <button disabled={!index} onClick={() => set(index - 1)}>
              {t("Previous", "पिछला")}
            </button>
            <button onClick={() => play(parts[index])}>
              {t("Read section", "भाग सुनें")}
            </button>
            <button
              disabled={index >= parts.length - 1}
              onClick={() => set(index + 1)}
            >
              {t("Next", "आगे")}
            </button>
          </div>
        </details>
      )}
    </>
  );
}
const uses: Record<string, string[]> = {
  chair: [
    "Seating. The photo cannot confirm stability.",
    "बैठने की वस्तु। मज़बूती की पुष्टि नहीं होती।",
  ],
  bottle: [
    "Container for liquids. Scan the label to check its contents.",
    "तरल का पात्र। सामग्री के लिए लेबल पढ़ें।",
  ],
  cup: [
    "Drinking vessel. The camera cannot tell temperature.",
    "पीने का पात्र। तापमान पता नहीं चलता।",
  ],
  "dining table": ["Surface often used for meals.", "भोजन की मेज़।"],
  person: [
    "A person is visible. Identity and intent are unknown.",
    "व्यक्ति दिख रहा है। पहचान और इरादा अज्ञात है।",
  ],
  "cell phone": ["Handheld communication device.", "संचार का उपकरण।"],
  book: [
    "Printed pages. Use Read text on one open page.",
    "एक खुले पन्ने पर पाठ पढ़ें चुनें।",
  ],
};
export function Guide({ items, h }: { items: Item[]; h: boolean }) {
  const list = items.filter(
    (i, k) => uses[i.name] && items.findIndex((x) => x.name === i.name) === k,
  );
  return list.length ? (
    <details>
      <summary>{h ? "वस्तु परिचय" : "Object guide"}</summary>
      {list.map((i) => (
        <p key={i.name}>
          <strong>{h ? i.hindi : i.name}</strong> · {uses[i.name][Number(h)]}
        </p>
      ))}
    </details>
  ) : null;
}

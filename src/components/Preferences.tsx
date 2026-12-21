import { useState, useEffect } from "react";
import { pages, type Page } from "./Hub";
export const defaults = {
  theme: "system",
  size: "normal",
  interaction: "both",
  contrast: false,
  simple: false,
  reader: false,
  motion: false,
  large: false,
  focus: false,
  prompt: false,
  spoken: "match",
  pitch: 1,
  brief: false,
  front: false,
  quality: 1600,
  instructions: true,
  storage: "session",
  shortcuts: [] as Page[],
};
export type Options = typeof defaults;
export default function Preferences({
  read,
  h,
  o,
  set,
  auto,
  rate,
  change,
  contact,
  name,
  setup,
  done,
}: {
  h: boolean;
  o: Options;
  set: (v: Options) => void;
  auto: boolean;
  rate: number;
  change: (hi: boolean, auto: boolean, rate: number) => void;
  contact: string;
  name: (v: string) => void;
  setup: boolean;
  read: (s: string) => void;
  done: () => void;
}) {
  const [step, next] = useState(0),
    [permission, check] = useState("");
  const t = (a: string, b: string) => (h ? b : a);
  const flag = (key: keyof Options, en: string, hi: string) => (
    <button
      data-voice={key}
      aria-pressed={!!o[key]}
      onClick={() => set({ ...o, [key]: !o[key] })}
    >
      {o[key] ? "✓ " : ""}
      {t(en, hi)}
    </button>
  );
  const choice = (
    key: keyof Options,
    label: string,
    values: string[],
    names: string[],
  ) => (
    <label>
      {label}
      <select
        value={String(o[key])}
        onChange={(e) =>
          set({
            ...o,
            [key]: key === "quality" ? Number(e.target.value) : e.target.value,
          })
        }
      >
        {values.map((v, i) => (
          <option key={v} value={v}>
            {names[i]}
          </option>
        ))}
      </select>
    </label>
  );
  const titles = [
    "Language",
    "Daily shortcuts",
    "Display",
    "Interaction",
    "Speech",
    "Demo contact",
    "Your setup",
    "Camera and privacy",
  ];
  const steps = h
    ? [
        "भाषा",
        "दैनिक शॉर्टकट",
        "दृश्य",
        "नियंत्रण",
        "आवाज़",
        "डेमो संपर्क",
        "आपकी पसंद",
        "कैमरा और गोपनीयता",
      ]
    : titles;
  const [category, choose] = useState(-1);
  const [narrate, speak] = useState(false);
  useEffect(() => {
    if (setup && narrate)
      read(
        step +
          1 +
          " / 7. " +
          steps[step] +
          ". " +
          t("Adjust your preferences or choose Next.", "पसंद चुनें या आगे दबाएँ।"),
      );
  }, [step, narrate, h]);
  const sections = [
    <div key="language" className="row">
      <button aria-pressed={!h} onClick={() => change(false, auto, rate)}>
        English
      </button>
      <button aria-pressed={h} onClick={() => change(true, auto, rate)}>
        हिन्दी
      </button>
    </div>,
    <div key="shortcuts" className="row">
      {(
        ["scene", "text", "objects", "voice", "sos", "live", "tools"] as Page[]
      ).map((k) => (
        <button
          key={k}
          aria-pressed={o.shortcuts.includes(k)}
          onClick={() =>
            set({
              ...o,
              shortcuts: o.shortcuts.includes(k)
                ? o.shortcuts.filter((x) => x !== k)
                : [...o.shortcuts, k],
            })
          }
        >
          {pages[k][h ? 1 : 0]}
        </button>
      ))}
    </div>,
    <>
      {choice(
        "size",
        t("Text size", "पाठ आकार"),
        ["small", "normal", "large", "xl"],
        h
          ? ["छोटा", "सामान्य", "बड़ा", "बहुत बड़ा"]
          : ["Small", "Normal", "Large", "Extra large"],
      )}
      {choice(
        "theme",
        t("Appearance", "थीम"),
        ["system", "light", "dark"],
        h ? ["सिस्टम", "हल्का", "गहरा"] : ["System", "Light", "Dark"],
      )}
      <div className="row">
        {flag("contrast", "High contrast", "अधिक कंट्रास्ट")}
        {flag("motion", "Reduce motion", "कम गति")}
        {flag("simple", "Minimal interface", "सरल रूप")}
        {flag("reader", "Screen reader mode", "स्क्रीन रीडर")}
        {flag("large", "Larger buttons", "बड़े बटन")}
        {flag("focus", "Strong focus", "स्पष्ट फ़ोकस")}
      </div>
    </>,
    <>
      {choice(
        "interaction",
        t("Preferred controls", "नियंत्रण"),
        ["touch", "voice", "both"],
        h
          ? ["स्पर्श", "आवाज़ पहले", "दोनों"]
          : ["Touch first", "Voice first", "Both"],
      )}
      {flag("prompt", "Announce feature names", "विकल्प का नाम बोलें")}
    </>,
    <>
      {choice(
        "spoken",
        t("Spoken descriptions", "बोलने की भाषा"),
        ["match", "en", "hi"],
        h
          ? ["ऐप की भाषा", "अंग्रेज़ी", "हिंदी"]
          : ["Match interface", "English", "Hindi"],
      )}
      <label>
        {t("Speech speed", "गति")} {rate}×
        <input
          type="range"
          min=".6"
          max="1.6"
          step=".1"
          value={rate}
          onChange={(e) => change(h, auto, +e.target.value)}
        />
      </label>
      <label>
        {t("Pitch", "स्वर")} {o.pitch}
        <input
          type="range"
          min=".6"
          max="1.5"
          step=".1"
          value={o.pitch}
          onChange={(e) => set({ ...o, pitch: +e.target.value })}
        />
      </label>
      <div className="row">
        {flag("brief", "Concise results", "संक्षिप्त उत्तर")}
        <button aria-pressed={auto} onClick={() => change(h, !auto, rate)}>
          {t("Speak results automatically", "परिणाम बोलें")}
        </button>
      </div>
      {o.reader && (
        <p>
          {t(
            "Screen reader mode silences automatic app speech.",
            "स्क्रीन रीडर मोड में ऐप की स्वतः आवाज़ बंद है।",
          )}
        </p>
      )}
    </>,
    <label key="alias">
      {t("Fictional alias for this session only", "इस सत्र का काल्पनिक नाम")}
      <input
        value={contact}
        onChange={(e) => name(e.target.value)}
        maxLength={32}
      />
    </label>,
    <p key="summary">
      {h ? "हिंदी" : "English"} ·{" "}
      {o.shortcuts.map((k) => pages[k][h ? 1 : 0]).join(", ")} ·{" "}
      {t("Text scale", "पाठ आकार")}{" "}
      {
        (
          { small: 90, normal: 100, large: 115, xl: 130 } as Record<
            string,
            number
          >
        )[o.size]
      }
      % ·{" "}
      {auto && !o.reader
        ? t("Automatic speech", "स्वतः आवाज़")
        : t("Manual playback", "मैनुअल आवाज़")}{" "}
      {rate}× {o.contrast && t(" · High contrast", " · अधिक कंट्रास्ट")}
    </p>,
    <>
      <div className="row">
        {flag("front", "Prefer front camera", "सामने का कैमरा")}
        {flag("instructions", "Capture tips", "फ़ोटो निर्देश")}
      </div>
      {choice(
        "quality",
        t("Photo resolution limit", "फ़ोटो सीमा"),
        ["960", "1600", "2400"],
        ["960 px", "1600 px", "2400 px"],
      )}
      {choice(
        "storage",
        t("Keep explicitly saved text", "सहेजा पाठ रखें"),
        ["session", "local"],
        h ? ["इस टैब में", "इसी ब्राउज़र में"] : ["This tab", "This browser"],
      )}
      <button
        onClick={async () => {
          try {
            const v = await navigator.permissions.query({
              name: "camera" as PermissionName,
            });
            check(
              h
                ? {
                    denied: "अनुमति नहीं",
                    granted: "अनुमति मिली",
                    prompt: "पहली बार पूछें",
                  }[v.state]
                : v.state,
            );
          } catch {
            check(t("Check site settings", "साइट सेटिंग्स देखें"));
          }
        }}
      >
        {t("Check camera permission", "कैमरा अनुमति देखें")}
      </button>
      <p role="status">{permission}</p>
    </>,
  ];
  return (
    <div className="preferencesGrid">
      {setup ? (
        <button aria-pressed={narrate} onClick={() => speak(!narrate)}>
          {t("Speak setup steps", "चरण सुनें")}
        </button>
      ) : (
        <label>
          {t("Settings category", "सेटिंग्स श्रेणी")}
          <select
            value={category}
            onChange={(e) => choose(Number(e.target.value))}
          >
            <option value={-1}>{t("All settings", "सभी सेटिंग्स")}</option>
            {steps.map(
              (title, i) =>
                i !== 6 && (
                  <option value={i} key={i}>
                    {title}
                  </option>
                ),
            )}
          </select>
        </label>
      )}
      {setup && (
        <progress
          aria-label={t("Setup progress", "प्रगति")}
          value={step + 1}
          max={7}
        />
      )}
      {sections.map(
        (node, i) =>
          (setup
            ? step === i
            : i !== 6 && (category < 0 || i === category)) && (
            <section className="panel" key={i}>
              <h2 aria-live="polite">
                {setup && i + 1 + " / 7 · "}
                {h
                  ? [
                      "भाषा",
                      "दैनिक शॉर्टकट",
                      "दृश्य",
                      "नियंत्रण",
                      "आवाज़",
                      "डेमो संपर्क",
                      "आपकी पसंद",
                      "कैमरा और गोपनीयता",
                    ][i]
                  : titles[i]}
              </h2>
              {node}
            </section>
          ),
      )}
      {setup && (
        <div className="row">
          {step > 0 && (
            <button data-voice="previous" onClick={() => next(step - 1)}>
              {t("Back", "पीछे")}
            </button>
          )}
          <button
            data-voice={step === 6 ? "finish" : "next"}
            className="primary"
            onClick={() => {
              if (step === 6) done();
              else {
                next(step + 1);
                window.scrollTo(0, 0);
              }
            }}
          >
            {step === 6 ? t("Finish setup", "पूरा करें") : t("Next", "आगे")}
          </button>
          <button onClick={done}>{t("Skip", "छोड़ें")}</button>
        </div>
      )}
    </div>
  );
}

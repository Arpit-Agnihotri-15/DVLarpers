import { Mic, Send, Square } from "lucide-react";
import { useRef, useState, useEffect } from "react";
import { answer, Result } from "../services/lens";
type Recognition = {
  lang: string;
  start: () => void;
  abort: () => void;
  onerror: () => void;
  onend: () => void;
  onresult: (event: { results: { transcript: string }[][] }) => void;
};
type Engine = new () => Recognition;
export default function Voice({
  h,
  result,
  say,
  stop,
  open,
}: {
  h: boolean;
  result: Result | null;
  say: (s: string, hi?: boolean) => void;
  stop: () => void;
  open: (mode: import("./Hub").Page) => void;
}) {
  const t = (a: string, b: string) => (h ? b : a);
  const [question, ask] = useState(""),
    [reply, set] = useState(""),
    [listening, listen] = useState(false);
  const rec = useRef<Recognition | null>(null);
  useEffect(
    () => () => {
      const r = rec.current;
      rec.current = null;
      r?.abort();
    },
    [],
  );
  function respond(q: string) {
    if (!q.trim()) return;
    ask(q);
    if (/^(live|open camera|लाइव)/i.test(q)) return open("live");
    if (/^(home|होम)/i.test(q)) return open("home");
    if (/^(settings|सेटिंग)/i.test(q)) return open("settings");
    if (/^(discover|खोजें)/i.test(q)) return open("discover");
    if (/^(sos|मदद)/i.test(q)) return open("sos");
    if (/^(stop|रुको)/i.test(q)) return stop();
    if (reply && /^repeat$|^दोहराएँ$/i.test(q)) return say(reply, h);
    if (/read (this|text|a\b|the)|लेबल पढ़|पाठ पढ़/i.test(q)) return open("text");
    if (result?.mode !== "scene" && /around|front|describe|सामने|आसपास/i.test(q))
      return open("scene");
    const s = answer(q, result, h);
    set(s);
    say(s, /[\u0900-\u097f]/.test(s));
  }
  function start() {
    stop();
    if (listening) {
      rec.current?.abort();
      rec.current = null;
      listen(false);
      return;
    }
    const w = window as Window & {
      SpeechRecognition?: Engine;
      webkitSpeechRecognition?: Engine;
    };
    const R = w.SpeechRecognition || w.webkitSpeechRecognition;
    const fail = () => {
      listen(false);
      set(
        t(
          "Voice input unavailable. Type your question below.",
          "आवाज़ उपलब्ध नहीं है। नीचे सवाल लिखें।",
        ),
      );
    };
    if (!R) return fail();
    const r = (rec.current = new R());
    r.lang = h ? "hi-IN" : "en-IN";
    r.onresult = (e) => {
      if (rec.current === r) respond(e.results[0][0].transcript);
    };
    r.onerror = () => {
      if (rec.current === r) fail();
    };
    r.onend = () => {
      if (rec.current === r) listen(false);
    };
    try {
      set("");
      listen(true);
      r.start();
    } catch {
      fail();
    }
  }
  const examples =
    result?.mode === "scene"
      ? [
          t("Which objects are visible?", "कौन सी वस्तुएँ हैं?"),
          ...result.items
            .slice(0, 5)
            .map((i) =>
              h ? i.hindi + " कहाँ है?" : "Where is the " + i.name + "?",
            ),
          t("What is on the table?", "मेज़ पर क्या है?"),
          t("Repeat in Hindi", "फिर से दोहराएँ"),
        ]
      : result?.mode === "text"
        ? [
            t("Read again", "फिर से पढ़ें"),
            t("Which lines have numbers?", "किन पंक्तियों में अंक हैं?"),
          ]
        : [
            t("What is around me?", "मेरे आसपास क्या है?"),
            t("Read this label", "यह लेबल पढ़ें"),
          ];
  return (
    <div className="voice">
      <h2>{t("Ask Sanjaya", "संजय से पूछें")}</h2>
      <p>
        {t(
          "Questions use only the last photo. Take another if you move. Your browser may send microphone audio to its speech service.",
          "सवाल केवल पिछली फ़ोटो पर आधारित हैं। जगह बदलने पर नई फ़ोटो लें। ब्राउज़र आवाज़ अपनी वाणी सेवा को भेज सकता है।",
        )}
      </p>
      <button className="primary" onClick={start}>
        {listening ? (
          <>
            <Square />
            {t("Stop listening", "सुनना रोकें")}
          </>
        ) : (
          <>
            <Mic />
            {t("Use microphone", "माइक इस्तेमाल करें")}
          </>
        )}
      </button>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          respond(question);
        }}
      >
        <label>
          {t("Your question", "आपका सवाल")}
          <input
            value={question}
            maxLength={200}
            onChange={(e) => ask(e.target.value)}
          />
        </label>
        <button>
          <Send />
          {t("Ask", "पूछें")}
        </button>
      </form>
      <div role="status">{reply && <p className="answer">{reply}</p>}</div>
      <div className="row">
        {examples.map((q, i) => (
          <button key={i} onClick={() => respond(q)}>
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}

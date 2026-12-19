import { Mic, Send, Square } from "lucide-react";
import { useRef, useState, useEffect } from "react";
import { chat, lookup, topic, type Turn } from "../services/chat";
import type { Result } from "../services/lens";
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
  compare,
  h,
  result,
  say,
  stop,
  open,
}: {
  h: boolean;
  compare: Result | null;
  result: Result | null;
  say: (s: string, hi?: boolean) => void;
  stop: () => void;
  open: (mode: import("./Hub").Page) => void;
}) {
  const t = (a: string, b: string) => (h ? b : a);
  const [question, ask] = useState(""),
    [reply, set] = useState(""),
    [listening, listen] = useState(false);
  const [history, save] = useState<Turn[]>([]),
    [pending, suggest] = useState(""),
    [busy, working] = useState(false);
  const lookupJob = useRef<AbortController | null>(null);
  function cancel() {
    lookupJob.current?.abort();
    lookupJob.current = null;
    working(false);
    suggest("");
    set("");
  }
  function append(turn: Turn) {
    save((v) => [...v.slice(-23), turn]);
    set(turn.text);
    say(turn.text, /[\u0900-\u097f]/.test(turn.text));
  }
  async function search() {
    const job = (lookupJob.current = new AbortController());
    working(true);
    stop();
    try {
      const next = await lookup(
        pending,
        AbortSignal.any([job.signal, AbortSignal.timeout(8500)]),
      );
      if (!job.signal.aborted) {
        append(next);
        suggest("");
      }
    } catch {
      if (!job.signal.aborted)
        set(
          t(
            "No clear article found. Check your connection or try a more specific topic.",
            "स्पष्ट लेख नहीं मिला। कनेक्शन जाँचें या विषय बदलें।",
          ),
        );
    } finally {
      if (lookupJob.current === job) working(false);
    }
  }
  const rec = useRef<Recognition | null>(null);
  useEffect(
    () => () => {
      lookupJob.current?.abort();
      const r = rec.current;
      rec.current = null;
      r?.abort();
    },
    [],
  );
  useEffect(() => {
    document
      .querySelector(".thread article:last-child")
      ?.scrollIntoView({ block: "nearest" });
  }, [history]);
  function respond(q: string) {
    if (!q.trim()) return;
    q = q.trim();
    ask("");
    cancel();
    stop();
    const command = q
      .toLowerCase()
      .replace(/^(open|show|go to)\s+/, "")
      .replace(/[.!?।]+$/, "");
    const routes: Record<string, Parameters<typeof open>[0]> = {
      camera: "live",
      "live detection": "live",
      "read text": "text",
      reader: "text",
      document: "text",
      pdf: "text",
      "पाठ पढ़ें": "text",
      "describe surroundings": "scene",
      scene: "scene",
      photo: "scene",
      फ़ोटो: "scene",
      tools: "tools",
      "pocket tools": "tools",
      "scan code": "tools",
      उपकरण: "tools",
      account: "account",
      profile: "account",
      खाता: "account",
      "saved notes": "activity",
      activity: "activity",
      गतिविधि: "activity",
      help: "guide",
      सहायता: "guide",
      settings: "settings",
      home: "home",
      setup: "setup",
      privacy: "privacy",
      discover: "discover",
    };
    if (Object.hasOwn(routes, command)) return open(routes[command]);
    if (/^(live|live detection|open camera|लाइव)$/i.test(q))
      return open("live");
    if (/^(home|होम)$/i.test(q)) return open("home");
    if (/^(settings|सेटिंग)/i.test(q)) return open("settings");
    if (/^(discover|खोजें)/i.test(q)) return open("discover");
    if (/^(sos|मदद)$/i.test(q)) return open("sos");
    if (/^(stop|रुको)$/i.test(q)) return stop();
    if (history.length && /^(repeat|दोहराएँ)$/i.test(q))
      return say(history.at(-1)!.text, h);
    if (/^(read (this|text|a\b|the)|यह लेबल पढ़|पाठ पढ़)/i.test(q))
      return open("text");
    if (
      result?.mode !== "scene" &&
      /around me|in front of me|describe (this|scene)|सामने|आसपास/i.test(q)
    )
      return open("scene");
    if (/^(compare|what changed|तुलना)/i.test(q)) {
      if (
        compare?.mode !== "scene" ||
        result?.mode !== "scene" ||
        compare === result
      )
        return append({
          question: q,
          text: t(
            "Choose Use for comparison on a scene, then scan another photo.",
            "पहली फ़ोटो पर तुलना के लिए रखें चुनें और दूसरी फ़ोटो जाँचें।",
          ),
        });
      const list = (r: typeof compare) =>
        r.items.map((x) => (h ? x.hindi : x.name));
      const first = list(compare),
        second = list(result);
      const changes = [...new Set([...first, ...second])]
        .map((name) => {
          const a = first.filter((x) => x === name).length,
            b = second.filter((x) => x === name).length;
          return a === b ? "" : name + " " + a + " → " + b;
        })
        .filter(Boolean);
      return append({
        question: q,
        text: changes.length
          ? t(
              "Detected counts, first to second. ",
              "पहली से दूसरी में दिखी गिनती। ",
            ) + changes.join(", ")
          : t(
              "The detected counts match. Positions or missed objects may differ.",
              "गिनती एक जैसी है। जगह या छूटी चीज़ें अलग हो सकती हैं।",
            ),
      });
    }
    const turn = chat(q, result, h, history);
    if (turn) append(turn);
    else {
      suggest(q);
      set(
        t(
          "I don’t have a local answer. You can look up the topic below.",
          "स्थानीय उत्तर नहीं मिला। विषय नीचे खोज सकते हैं।",
        ),
      );
    }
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
          ...(compare && compare !== result
            ? [t("Compare photos", "तुलना करें")]
            : []),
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
            t("Key points", "सार"),
            t("Which lines have numbers?", "किन पंक्तियों में अंक हैं?"),
          ]
        : [
            t("What is around me?", "मेरे आसपास क्या है?"),
            t("Read this label", "यह लेबल पढ़ें"),
          ];
  return (
    <div className="voice">
      <p>
        {t(
          "Ask about your last scan, calculations, units or a new topic. Microphone audio may go to your browser’s speech service. Chat clears when you leave.",
          "पिछली जाँच, गणना, इकाई या नए विषय पर सवाल पूछें। ब्राउज़र आवाज़ ऑनलाइन भेज सकता है। बाहर जाने पर बातचीत मिटती है।",
        )}
      </p>
      {history.length > 0 && (
        <div
          className="thread"
          role="log"
          aria-label={t("Conversation", "बातचीत")}
        >
          {history.map((turn, i) => (
            <article key={i}>
              <p>{turn.question}</p>
              <div className={i === history.length - 1 ? "answer" : "past"}>
                {turn.text}
                {turn.link && (
                  <small>
                    <a target="_blank" rel="noreferrer" href={turn.link}>
                      Wikipedia · {turn.title}
                    </a>{" "}
                    ·{" "}
                    <a
                      href="https://creativecommons.org/licenses/by-sa/4.0/"
                      target="_blank"
                      rel="noreferrer"
                    >
                      CC BY-SA
                    </a>
                  </small>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      <div className="row">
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
        {history.at(-1)?.more && (
          <button onClick={() => respond(t("Tell me more", "और बताओ"))}>
            {t("Tell me more", "और बताओ")}
          </button>
        )}
        {(history.length > 0 || pending) && (
          <button
            onClick={() => {
              cancel();
              stop();
              save([]);
              ask("");
            }}
          >
            {t("Clear chat", "बातचीत मिटाएँ")}
          </button>
        )}
      </div>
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
      <div role="status">
        {busy
          ? t("Searching…", "खोज जारी है…")
          : reply !== history.at(-1)?.text
            ? reply
            : null}
      </div>
      {pending && (
        <section className="lookup">
          <p>
            {t(
              "Only this topic will be sent to Wikipedia. Leave out personal information.",
              "केवल यह विषय विकिपीडिया को भेजा जाएगा। निजी जानकारी हटाएँ।",
            )}
          </p>
          <strong>{topic(pending)}</strong>
          <div className="row">
            <button disabled={busy || !topic(pending)} onClick={search}>
              {t("Search Wikipedia", "विकिपीडिया खोजें")}
            </button>
            <button
              onClick={() => {
                ask(pending);
                cancel();
              }}
            >
              {t("Edit question", "सवाल बदलें")}
            </button>
          </div>
        </section>
      )}
      <h3>{t("Try asking", "उदाहरण")}</h3>
      <div className="row">
        {[
          ...examples,
          t("15% of 240", "15% of 240"),
          t("What is photosynthesis?", "प्रकाश संश्लेषण क्या है?"),
        ].map((q, i) => (
          <button key={i} onClick={() => respond(q)}>
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}

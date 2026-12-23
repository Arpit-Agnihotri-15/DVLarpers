import { Send } from "lucide-react";
import { useRef, useState, useEffect } from "react";
import { chat, lookup, topic, type Turn } from "../services/chat";
import { output, type Result } from "../services/lens";
import { MicButton } from "./Microphone";
import { type Command } from "../services/commands";
import { recognizeCommand } from "../services/intent-model";
import { pages } from "./pages";
export default function Voice({
  compare,
  h,
  result,
  say,
  stop,
  run,
  runVoiceCommand,
  clearCommand,
}: {
  h: boolean;
  compare: Result | null;
  result: Result | null;
  say: (s: string, hi?: boolean) => void;
  stop: () => void;
  run: (command: Command) => void;
  runVoiceCommand: (transcript: string) => void;
  clearCommand: () => void;
}) {
  const t = (a: string, b: string) => (h ? b : a);
  const [question, ask] = useState(""),
    [reply, set] = useState("");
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
  useEffect(() => () => lookupJob.current?.abort(), []);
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
    const explicit = q.match(/^(?:command|आदेश)[\s:]+(.+)$/i);
    if (explicit) return runVoiceCommand(explicit[1]);
    if (
      /^(confirm command|cancel|आदेश चलाओ|आदेश की पुष्टि करो|रद्द करें|रद्द करो)$/i.test(
        q,
      )
    )
      return runVoiceCommand(q);
    clearCommand();
    const command = recognizeCommand(q, pages);
    if (command === "repeat") {
      if (history.length) return say(history.at(-1)!.text, h);
      if (result) return append({ question: q, text: output(result, h) });
    }
    // A question about the last scan must not start a fresh camera session.
    const followUp =
      (command === "describe" && result?.mode === "scene") ||
      (command === "readText" && result?.mode === "text");
    if (command && command !== "clarify" && !followUp) return run(command);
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
      const message = t(
        "I don’t have a local answer. You can look up the topic below.",
        "स्थानीय उत्तर नहीं मिला। विषय नीचे खोज सकते हैं।",
      );
      set(message);
      say(message);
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
          "Ask about your last scan, calculations, units or a new topic. Microphone audio may go to your browser’s speech service. Start with “Command” to use voice actions. Chat clears when you leave.",
          "पिछली जाँच, गणना, इकाई या नए विषय पर सवाल पूछें। ब्राउज़र आवाज़ ऑनलाइन भेज सकता है। आवाज़ के आदेश के लिए “आदेश” से शुरू करें। बाहर जाने पर बातचीत मिटती है।",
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
        <MicButton question onSpeech={respond} />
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
      <h2>{t("Try asking", "उदाहरण")}</h2>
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

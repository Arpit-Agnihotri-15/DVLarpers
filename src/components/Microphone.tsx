import {
  createContext,
  useContext,
  useCallback,
  useEffectEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { Mic, Square } from "lucide-react";

import {
  recognitionEngine,
  speechLanguage,
  type Recognition,
} from "../services/speech";

import { commandPhrase } from "../services/commands";

type Receive = (text: string) => void;
const endWords =
  /^(stop listening|stop voice control|end voice control|turn off voice control|सुनना रोकें|सुनना बंद करो|सुनना बंद करें|सुनना बंद कर दो|स्टॉप लिसनिंग|आवाज़ से नियंत्रण बंद करें|वॉइस कंट्रोल बंद करो)$/;

export function useMicrophone(
  h: boolean,
  stop: () => void,
  report: Receive,
  command: Receive,
  localOnly: boolean,
  readyForNext: () => boolean,
  cancelPending: () => void,
) {
  const [listening, setListening] = useState(false);
  const [session, setSession] = useState(false);
  const active = useRef(false);
  // A longer session is explicitly requested and never persisted between sessions.
  const extendedUntil = useRef(0);
  const [extended, setExtended] = useState(false);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const silentTurns = useRef(0);
  function extend() {
    extendedUntil.current = Date.now() + 120000;
    setExtended(true);
  }
  const quietSince = useRef(0);
  const receivers = useRef(new Map<HTMLElement, Receive>());
  const registerReceiver = useCallback(
    (scope: HTMLElement, receive: Receive) => {
      receivers.current.set(scope, receive);
      return () => {
        receivers.current.delete(scope);
      };
    },
    [],
  );
  const current = useRef<Recognition | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const timer = useRef(0);
  const beep = useCallback((hz: number) => {
    try {
      const ctx = audio.current;
      if (!ctx || ctx.state !== "running") return;
      const tone = ctx.createOscillator(),
        gain = ctx.createGain();
      tone.frequency.value = hz;
      gain.gain.value = 0.08;
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
      tone.connect(gain).connect(ctx.destination);
      tone.start();
      tone.stop(ctx.currentTime + 0.11);
    } catch {
      /* Optional on browsers without Web Audio. */
    }
  }, []);
  const cancel = useCallback(() => {
    quietSince.current = Date.now();
    const r = current.current;
    if (!r) return;
    current.current = null;
    clearTimeout(timer.current);
    setListening(false);
    beep(420);
    try {
      r.abort();
    } catch {}
  }, [beep]);
  const endSession = useCallback(() => {
    extendedUntil.current = 0;
    silentTurns.current = 0;
    pausedRef.current = false;
    setPaused(false);
    setExtended(false);
    active.current = false;
    setSession(false);
    cancel();
    cancelPending();
  }, [cancel, cancelPending]);
  const endMessage = () =>
    h ? "आवाज़ से नियंत्रण बंद है।" : "Voice control stopped.";
  function stopSession() {
    const wasActive = active.current;
    endSession();
    if (wasActive) report(endMessage());
  }
  useEffect(() => {
    function hidden() {
      if (document.hidden) endSession();
    }
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", endSession);
    return () => {
      endSession();
      void audio.current?.close();
      audio.current = null;
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", endSession);
    };
  }, [endSession]);
  function listen(receive: Receive, automatic = false) {
    if (!automatic) {
      stop();
      if (current.current) {
        if (active.current) stopSession();
        else cancel();
        return;
      }
    } else if (!active.current || current.current || document.hidden) return;
    const Engine = recognitionEngine();
    function fail(idle = false) {
      const wasActive = active.current;
      // Bound rapid restarts on browsers that immediately end recognition.
      if (
        idle &&
        wasActive &&
        Date.now() < extendedUntil.current &&
        !document.hidden &&
        !document.querySelector("dialog[open]") &&
        ++silentTurns.current <= 18
      ) {
        cancel();
        return;
      }
      endSession();
      if (idle && wasActive) {
        report(
          h
            ? "कोई आदेश नहीं मिला। आवाज़ से नियंत्रण बंद है। फिर शुरू कर सकते हैं।"
            : "No command heard. Voice control stopped. Start voice control again when ready.",
        );
        return;
      }
      report(
        localOnly
          ? h
            ? "ऑफ़लाइन आवाज़ नहीं मिली। सेटिंग्स में भाषा पैक जाँचें या आदेश लिखें।"
            : "Offline voice input unavailable. Check the language pack in Settings or type a command."
          : h
            ? "आवाज़ नहीं मिली। माइक की अनुमति जाँचें या संजय से पूछें में लिखें।"
            : "No voice input. Check microphone access or type in Ask Sanjaya.",
      );
    }
    if (!Engine || (localOnly && !("processLocally" in Engine.prototype)))
      return fail();
    try {
      audio.current ??= new AudioContext();
      void audio.current.resume().catch(() => {});
    } catch {}
    try {
      const r = (current.current = new Engine());
      r.lang = speechLanguage(h);
      if (localOnly) r.processLocally = true;
      r.onstart = () => {
        if (current.current === r) beep(840);
      };
      r.onresult = (e) => {
        if (current.current !== r) return;
        const text = e.results[e.resultIndex ?? 0]?.[0]?.transcript?.trim();
        if (!text) return fail();
        cancel();
        const phrase = commandPhrase(text);
        if (active.current && endWords.test(phrase)) {
          stopSession();
          return;
        }
        if (active.current) {
          if (pausedRef.current) {
            if (
              !/^(resume commands|resume listening|hey sanjaya|hey sanjay|संजय|फिर सुनो|सुनना शुरू करो)$/.test(
                phrase,
              )
            ) {
              if (Date.now() >= extendedUntil.current) stopSession();
              return;
            }
            pausedRef.current = false;
            setPaused(false);
            silentTurns.current = 0;
            extend();
            report(h ? "फिर सुन रहे हैं।" : "Commands resumed.");
            return;
          }
          silentTurns.current = 0;
          if (!document.querySelector("dialog[open]")) {
            if (
              /^(keep listening|stay listening|सुनते रहो|सुनते रहें|sunte raho)$/.test(
                phrase,
              )
            ) {
              extend();
              report(
                h
                  ? "दो मिनट की चुप्पी तक सुनेंगे। रोकने के लिए सुनना बंद करो बोलें।"
                  : "Listening through pauses for up to two minutes of silence. Say pause commands or stop listening.",
              );
              return;
            }
            if (
              /^(pause commands|pause voice control|आदेश रोकें|आदेश रोको)$/.test(
                phrase,
              )
            ) {
              cancelPending();
              extend();
              pausedRef.current = true;
              setPaused(true);
              report(
                h
                  ? "आदेश रुके हैं। माइक चालू है। फिर सुनो या सुनना बंद करो बोलें।"
                  : "Commands paused. The microphone stays active. Say resume commands or stop listening.",
              );
              return;
            }
          }
          if (extendedUntil.current) extend();
        }
        receive(text);
      };
      r.onerror = (event) => {
        if (current.current !== r) return;
        if (event?.error === "network") {
          endSession();
          report(
            h
              ? "आवाज़ सेवा से संपर्क नहीं हुआ। इंटरनेट जाँचें या आदेश लिखें।"
              : "Speech service unavailable. Check your connection or type a command in Ask Sanjaya.",
          );
          return;
        }
        fail(event?.error === "no-speech");
      };
      r.onend = () => {
        if (current.current === r) fail(true);
      };
      setListening(true);
      const remaining = extendedUntil.current
        ? extendedUntil.current - Date.now()
        : 15000;
      timer.current = window.setTimeout(
        () => {
          if (current.current === r) fail(true);
        },
        Math.min(15000, Math.max(1, remaining)),
      );
      r.start();
    } catch {
      fail();
    }
  }
  function scopedReceiver() {
    const modal = Array.from(
      document.querySelectorAll<HTMLDialogElement>("dialog[open]"),
    ).at(-1);
    // Never route a modal utterance to a background screen.
    if (modal) return receivers.current.get(modal);
    const main = document.querySelector("main");
    return (main && receivers.current.get(main)) || command;
  }
  function toggleSession() {
    if (active.current) return stopSession();
    // The first recognition starts directly in the activation gesture.
    const receive = scopedReceiver();
    if (!receive) return;
    cancel();
    active.current = true;
    setSession(true);
    listen(receive);
  }
  const tick = useEffectEvent(() => {
    if (!active.current || document.hidden || current.current) return;
    if (extendedUntil.current && Date.now() >= extendedUntil.current)
      return stopSession();
    const synth = window.speechSynthesis;
    if (synth?.speaking || synth?.pending || !readyForNext()) {
      quietSince.current = Date.now();
      return;
    }
    if (Date.now() - quietSince.current < 800) return;
    const receive = scopedReceiver();
    if (receive) listen(receive, true);
  });
  useEffect(() => {
    if (!session) return;
    const interval = window.setInterval(() => tick(), 200);
    return () => clearInterval(interval);
  }, [session]);
  return {
    h,
    session,
    extended,
    paused,
    toggleSession,
    endSession,
    registerReceiver,
    localOnly,
    listening,
    listen,
    cancel,
    recognition: current,
    command,
  };
}
export const MicContext = createContext<ReturnType<
  typeof useMicrophone
> | null>(null);
export const useMic = () => useContext(MicContext)!;

export function MicButton({
  onSpeech,
  question = false,
}: {
  onSpeech?: Receive;
  question?: boolean;
}) {
  const { h, localOnly, listening, listen, command, registerReceiver } =
    useMic();
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const scope =
      button.current?.closest("dialog") ||
      (question ? button.current?.closest("main") : null);
    if (scope && onSpeech) return registerReceiver(scope, onSpeech);
  }, [registerReceiver, onSpeech, question]);
  const description = useId();
  return (
    <>
      <span hidden id={description}>
        {localOnly
          ? h
            ? "आवाज़ केवल डिवाइस पर। एक आदेश बोलें।"
            : "On-device microphone only. Say one command."
          : h
            ? "ब्राउज़र आवाज़ ऑनलाइन भेज सकता है। एक आदेश बोलें।"
            : "Your browser may process audio online. Say one command."}
      </span>
      <button
        ref={button}
        type="button"
        className="primary talk"
        aria-pressed={listening}
        aria-describedby={description}
        onClick={() => listen(onSpeech ?? command)}
      >
        {listening ? <Square /> : <Mic />}
        {listening
          ? h
            ? "सुनना रोकें"
            : "Stop listening"
          : question
            ? h
              ? "माइक इस्तेमाल करें"
              : "Use microphone"
            : h
              ? "बोलें"
              : "Talk"}
      </button>
    </>
  );
}

export function VoiceControlButton() {
  const {
    h,
    session,
    listening,
    toggleSession,
    localOnly,
    extended,
    paused,
    command,
    cancel,
  } = useMic();
  const [typed, setTyped] = useState("");
  const description = useId();
  return (
    <section
      className="voice-control"
      aria-label={h ? "आवाज़ से नियंत्रण" : "Voice control"}
    >
      <button
        type="button"
        className="primary voice-control-start"
        aria-pressed={session}
        aria-describedby={description}
        onClick={toggleSession}
      >
        {session ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />}
        {session
          ? h
            ? "आवाज़ से नियंत्रण बंद करें"
            : "Stop voice control"
          : h
            ? "आवाज़ से नियंत्रण शुरू करें"
            : "Start voice control"}
      </button>
      <small id={description}>
        {paused
          ? h
            ? "माइक चालू है। फिर सुनो या सुनना बंद करो बोलें।"
            : "Mic active. Say resume commands or stop listening."
          : extended
            ? h
              ? "दो मिनट की चुप्पी तक माइक चालू है। सुनना बंद करो बोलें।"
              : "Extended session. Stops after two minutes of silence. Say stop listening."
            : session
              ? listening
                ? h
                  ? "सुन रहे हैं। एक आदेश बोलें।"
                  : "Listening. Say one command."
                : h
                  ? "जवाब के बाद फिर सुनेंगे।"
                  : "Listening resumes after the response."
              : h
                ? "एक बार दबाएँ, फिर संकेत के बाद बोलें। सुनते रहो, सहायता या सुनना बंद करो कहें।"
                : "Activate once, then speak after each tone. Say keep listening, help or stop listening."}{" "}
        {localOnly
          ? h
            ? "केवल डिवाइस पर।"
            : "On-device only."
          : h
            ? "ब्राउज़र आवाज़ ऑनलाइन भेज सकता है।"
            : "Your browser may process audio online."}
      </small>
      <details>
        <summary>{h ? "आदेश लिखें" : "Type a command"}</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const text = typed.trim();
            if (!text || document.querySelector("dialog[open]")) return;
            cancel();
            setTyped("");
            command(text);
          }}
        >
          <label>
            {h ? "आदेश" : "Command"}
            <input
              value={typed}
              maxLength={240}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={h ? "होम पर जाओ" : "Go home"}
            />
          </label>
          <button type="submit" disabled={!typed.trim()}>
            {h ? "आदेश चलाएँ" : "Run command"}
          </button>
        </form>
      </details>
    </section>
  );
}

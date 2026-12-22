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
) {
  const [listening, setListening] = useState(false);
  const [session, setSession] = useState(false);
  const active = useRef(false);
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
    active.current = false;
    setSession(false);
    cancel();
  }, [cancel]);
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
        if (active.current && endWords.test(commandPhrase(text))) {
          stopSession();
          return;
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
      timer.current = window.setTimeout(() => fail(true), 15000);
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
  const { h, session, listening, toggleSession, localOnly } = useMic();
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
        {session
          ? listening
            ? h
              ? "सुन रहे हैं। एक आदेश बोलें।"
              : "Listening. Say one command."
            : h
              ? "जवाब के बाद फिर सुनेंगे।"
              : "Listening resumes after the response."
          : h
            ? "एक बार दबाएँ, फिर संकेत के बाद बोलें। सहायता या सुनना बंद करो कहें।"
            : "Activate once, then speak after each tone. Say help or stop listening."}{" "}
        {localOnly
          ? h
            ? "केवल डिवाइस पर।"
            : "On-device only."
          : h
            ? "ब्राउज़र आवाज़ ऑनलाइन भेज सकता है।"
            : "Your browser may process audio online."}
      </small>
    </section>
  );
}

import {
  createContext,
  useContext,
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

type Receive = (text: string) => void;

export function useMicrophone(
  h: boolean,
  stop: () => void,
  report: Receive,
  command: Receive,
  localOnly: boolean,
) {
  const [listening, setListening] = useState(false);
  const current = useRef<Recognition | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const timer = useRef(0);
  function beep(hz: number) {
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
  }
  function cancel() {
    const r = current.current;
    if (!r) return;
    current.current = null;
    clearTimeout(timer.current);
    setListening(false);
    beep(420);
    try {
      r.abort();
    } catch {}
  }
  useEffect(() => {
    function hidden() {
      if (document.hidden) cancel();
    }
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", cancel);
    return () => {
      cancel();
      void audio.current?.close();
      audio.current = null;
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", cancel);
    };
  }, []);
  function listen(receive: Receive) {
    stop();
    if (current.current) return cancel();
    const Engine = recognitionEngine();
    function fail() {
      cancel();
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
        const text = e.results[0]?.[0]?.transcript?.trim();
        if (!text) return fail();
        cancel();
        receive(text);
      };
      r.onerror = r.onend = () => {
        if (current.current === r) fail();
      };
      setListening(true);
      timer.current = window.setTimeout(fail, 15000);
      r.start();
    } catch {
      fail();
    }
  }
  return {
    h,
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
  const { h, localOnly, listening, listen, command } = useMic();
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

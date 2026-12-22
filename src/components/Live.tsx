import { useRef, useState, useEffect } from "react";
import { Video, Square, SwitchCamera, Volume2 } from "lucide-react";
import { position, type Item } from "../services/lens";
import { frame, warm } from "../services/vision";
import { tracker, agree, infer } from "../services/yolo";
type Boxes = Awaited<ReturnType<typeof infer>>;
export function report(items: Item[], h: boolean) {
  const sorted = [...items].sort(
    (a, b) =>
      Number(b.name === "person") - Number(a.name === "person") || a.x - b.x,
  );
  const counts = new Map<string, number>();
  for (const i of sorted) {
    const label = position(i, h);
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  return Array.from(counts, ([name, n]) => (n > 1 ? name + " × " + n : name))
    .slice(0, 4)
    .join(", ");
}
export default function Live({
  controls,
  launch,
  h,
  say,
  stop,
  front,
  quality,
  auto,
}: {
  controls: React.ReactNode;
  launch: boolean;
  h: boolean;
  say: (s: string, hi?: boolean, manual?: boolean) => void;
  stop: () => void;
  front: boolean;
  quality: number;
  auto: boolean;
}) {
  const t = (a: string, b: string) => (h ? b : a);
  const [stats, measure] = useState(""),
    [detail, choose] = useState(false);
  const video = useRef<HTMLVideoElement>(null),
    generation = useRef(0),
    stream = useRef<MediaStream | null>(null),
    timer = useRef<number>(0);
  const [active, set] = useState(false),
    [message, status] = useState(""),
    [boxes, draw] = useState<ReturnType<ReturnType<typeof tracker>>>([]),
    [selfie, face] = useState(front),
    [people, filter] = useState(false);
  const changed = useRef(0);
  const only = useRef(false),
    speak = useRef(say);
  useEffect(() => {
    speak.current = say;
  }, [say]);
  function release() {
    generation.current++;
    clearTimeout(timer.current);
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  }
  function end(reason = "") {
    release();
    stop();
    set(false);
    draw([]);
    status(reason);
    if (reason) speak.current(reason);
  }
  useEffect(() => {
    warm();
    const begin =
      launch && !document.hidden
        ? window.setTimeout(() => {
            if (!document.hidden) void start();
          }, 0)
        : 0;
    function hide() {
      if (document.hidden) end();
    }
    function leave() {
      end();
    }
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", leave);
    return () => {
      clearTimeout(begin);
      release();
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", leave);
    };
  }, []);
  async function start() {
    release();
    set(true);
    speak.current(t("Starting live detection.", "लाइव पहचान शुरू हो रही है।"));
    measure("");
    const id = generation.current;
    const current = () => id === generation.current;
    status(t("Waiting for the camera…", "कैमरे की प्रतीक्षा…"));
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: selfie ? "user" : "environment" },
          width: { ideal: Math.min(quality, 960) },
          frameRate: { ideal: 20, max: 30 },
        },
        audio: false,
      });
      if (!current()) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = media;
      const v = video.current!;
      v.srcObject = media;
      media.getVideoTracks()[0].onended = () => {
        if (current()) end(t("Camera disconnected.", "कैमरा बंद हुआ।"));
      };
      await v.play();
      if (!current()) return;
      status(t("Loading detector on this device…", "मॉडल लोड हो रहा है…"));
      const canvas = document.createElement("canvas");
      let lastFrame = -1,
        revision = changed.current;
      const track = tracker();
      let previous: Boxes = [],
        last = "",
        time = 0,
        missing = 0;
      async function tick() {
        if (!current()) return;
        try {
          if (v.readyState < 2 || v.currentTime === lastFrame) {
            timer.current = window.setTimeout(tick, 50);
            return;
          }
          lastFrame = v.currentTime;
          const stamp = performance.now();
          const found = await frame(v, canvas, detail);
          if (!current()) return;
          measure(Math.round(performance.now() - stamp) + " ms");
          const stable = agree(found, previous).filter(
            (i) => !only.current || i.name === "person",
          );
          previous = found;
          if (revision !== changed.current) {
            revision = changed.current;
            time = 0;
            last = "";
          }
          const tracked = track(stable);
          draw(tracked);
          const text = report(tracked, h);
          if (!text) {
            if (++missing >= 3) last = "";
            status(
              t(
                "Scanning · hold still for two readings",
                "जाँच जारी है · कैमरा स्थिर रखें",
              ),
            );
          } else {
            missing = 0;
            status(text);
            if (
              text !== last &&
              (!time ||
                (Date.now() - time > 2400 && !window.speechSynthesis?.speaking))
            ) {
              speak.current(text, h);
              last = text;
              time = Date.now();
            }
          }
          timer.current = window.setTimeout(
            tick,
            Math.max(16, 130 - (performance.now() - stamp)),
          );
        } catch {
          if (current())
            end(
              t(
                "Detector unavailable. Check your connection and try again.",
                "मॉडल उपलब्ध नहीं है। कनेक्शन जाँचें।",
              ),
            );
        }
      }
      await tick();
    } catch (e) {
      if (current())
        end(
          e instanceof Error && e.name === "NotAllowedError"
            ? t(
                "Camera access denied. Allow it in site settings and retry.",
                "कैमरे की अनुमति नहीं मिली। साइट सेटिंग्स जाँचें।",
              )
            : t(
                "Camera unavailable. Close other camera apps or try another device.",
                "कैमरा उपलब्ध नहीं है। दूसरे ऐप बंद करें।",
              ),
        );
    }
  }
  return (
    <section className="panel live">
      <p hidden={active}>
        {t(
          "Frames are analyzed on this device. No recording or upload. People are counted without identifying them. Results can lag or miss objects. Stay still indoors. Never use for navigation.",
          "फ़्रेम इसी डिवाइस पर जाँचे जाते हैं। रिकॉर्डिंग या अपलोड नहीं। लोगों की पहचान नहीं होती। नतीजे देर से या गलत हो सकते हैं। अंदर स्थिर रहें। रास्ता जानने के लिए उपयोग न करें।",
        )}
      </p>
      <div className="row">
        {active ? (
          <button
            data-voice="endCamera"
            className="danger"
            onClick={() => end(t("Camera stopped.", "कैमरा बंद है।"))}
          >
            <Square />
            {t("Stop camera", "कैमरा रोकें")}
          </button>
        ) : (
          <>
            <button className="primary" onClick={start}>
              <Video />
              {t("Start camera", "कैमरा शुरू करें")}
            </button>
            <button data-voice="flip" onClick={() => face(!selfie)}>
              <SwitchCamera />
              {selfie
                ? t("Front camera", "सामने का कैमरा")
                : t("Rear camera", "पीछे का कैमरा")}
            </button>
          </>
        )}
        <button
          data-voice="people"
          aria-pressed={people}
          onClick={() => {
            only.current = !people;
            changed.current++;
            filter(!people);
            draw([]);
            status("");
            say(
              people
                ? t("Showing all objects.", "सभी वस्तुएँ दिख रही हैं।")
                : t("People only.", "केवल लोग।"),
            );
          }}
        >
          {t("People only", "केवल लोग")}
        </button>
        {controls}
      </div>
      <p className="answer" aria-live={active && auto ? "off" : "polite"}>
        {message || t("Ready when you are.", "शुरू करने के लिए तैयार।")}
      </p>
      {!active ? (
        <button
          className="wide"
          aria-pressed={detail}
          onClick={() => {
            choose(!detail);
            warm(!detail);
          }}
        >
          {detail
            ? t("Detailed mode · slower", "विस्तृत जाँच · धीमी")
            : t("Try detailed mode · 36 MB", "विस्तृत जाँच · 36 MB")}
        </button>
      ) : (
        <small>
          {detail ? "YOLOX-S" : "YOLOX Nano"} · {t("Last frame", "पिछला फ़्रेम")}{" "}
          {stats || "…"}
        </small>
      )}
      <div className="feed" hidden={!active}>
        <video ref={video} muted playsInline />
        {boxes.map((i) => (
          <span
            key={i.track}
            style={{
              left: (i.x - i.width / 2) * 100 + "%",
              top: (i.y - i.height / 2) * 100 + "%",
              width: i.width * 100 + "%",
              height: i.height * 100 + "%",
            }}
          >
            <b>{h ? i.hindi : i.name}</b>
          </span>
        ))}
      </div>
      {boxes.length > 0 && (
        <button onClick={() => say(message, h, true)}>
          <Volume2 />
          {t("Repeat detection", "फिर सुनें")}
        </button>
      )}
    </section>
  );
}

import { useRef, useState, useEffect } from "react";
export function quality(data: Uint8ClampedArray, w: number, h: number) {
  let mean = 0,
    texture = 0,
    diff = 0,
    edges = 0,
    margin = 0;
  const gray = new Uint8Array(w * h);
  for (let i = 0; i < gray.length; i++) {
    gray[i] = (data[i * 4] + 2 * data[i * 4 + 1] + data[i * 4 + 2]) / 4;
    mean += gray[i];
  }
  mean /= gray.length;
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      diff += (gray[i] - mean) ** 2;
      texture +=
        (4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - w] - gray[i + w]) **
        2;
      if (
        Math.abs(gray[i] - gray[i - 1]) + Math.abs(gray[i] - gray[i - w]) >
        48
      ) {
        edges++;
        if (x < 5 || x > w - 6 || y < 5 || y > h - 6) margin++;
      }
    }
  return mean < 40
    ? 1
    : mean > 247
      ? 2
      : diff / gray.length < 120
        ? 3
        : texture / gray.length < 90 || edges < 25
          ? 4
          : margin > edges * 0.32
            ? 5
            : 0;
}
export default function Coach({
  h,
  front,
  say,
  stop,
  take,
  quick,
}: {
  h: boolean;
  front: boolean;
  say: (s: string) => void;
  stop: () => void;
  take: (file: File, analyze: boolean) => void;
  quick: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null),
    oneShot = useRef(quick),
    stream = useRef<MediaStream | null>(null),
    gen = useRef(0),
    timer = useRef(0),
    auto = useRef(false);
  const [active, set] = useState(false),
    [hint, msg] = useState(""),
    [snap, toggle] = useState(false);
  const t = (a: string, b: string) => (h ? b : a);
  function release() {
    gen.current++;
    clearInterval(timer.current);
    stream.current?.getTracks().forEach((x) => x.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
  }
  function end() {
    oneShot.current = false;
    release();
    stop();
    set(false);
    msg("");
  }
  useEffect(() => {
    function hide() {
      if (document.hidden) end();
    }
    const launch =
      oneShot.current && !document.hidden
        ? window.setTimeout(() => {
            if (!document.hidden && oneShot.current) void start();
          }, 0)
        : 0;
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", end);
    return () => {
      clearTimeout(launch);
      release();
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", end);
    };
  }, []);
  function capture() {
    const v = video.current;
    if (!v?.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    const analyze = oneShot.current;
    end();
    const id = gen.current;
    c.toBlob(
      (b) => {
        if (id === gen.current && b)
          take(new File([b], "capture.jpg", { type: "image/jpeg" }), analyze);
      },
      "image/jpeg",
      0.96,
    );
  }
  async function start() {
    release();
    set(true);
    const id = gen.current;
    msg(t("Waiting for permission…", "अनुमति की प्रतीक्षा…"));
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: front ? "user" : "environment" },
          width: { ideal: 1920 },
        },
      });
      if (gen.current !== id) {
        s.getTracks().forEach((x) => x.stop());
        return;
      }
      stream.current = s;
      s.getVideoTracks()[0].onended = end;
      const v = video.current!;
      v.srcObject = s;
      await v.play();
      if (id !== gen.current) return;
      const c = document.createElement("canvas");
      c.width = 192;
      c.height = 144;
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      const opened = performance.now();
      let last = -1,
        repeat = 0,
        prev: Uint8ClampedArray | undefined,
        stamp = -1;
      timer.current = window.setInterval(() => {
        if (oneShot.current && performance.now() - opened > 10000) {
          end();
          const error = t(
            "No frame. Try again.",
            "फ़्रेम नहीं मिला। फिर कोशिश करें।",
          );
          msg(error);
          say(error);
          return;
        }
        if (v.readyState < 2 || stamp === v.currentTime) return;
        stamp = v.currentTime;
        if (oneShot.current) {
          if (performance.now() - opened >= 1800) capture();
          return;
        }
        ctx.drawImage(v, 0, 0, 192, 144);
        const data = ctx.getImageData(0, 0, 192, 144).data;
        let motion = 0;
        if (prev)
          for (let i = 1; i < data.length; i += 16)
            motion += Math.abs(data[i] - prev[i]);
        const code =
          quality(data, 192, 144) ||
          (!prev || motion / (data.length / 16) > 6 ? 6 : 0);
        prev = data;
        repeat = last === code ? repeat + 1 : 1;
        last = code;
        if (repeat === 2) {
          const text = (
            h
              ? [
                  "स्थिर और स्पष्ट लग रहा है। फ़ोटो लें।",
                  "रोशनी बढ़ाएँ।",
                  "बहुत तेज़ रोशनी है। चमक घटाएँ।",
                  "कंट्रास्ट कम है। विषय बीच में रखें।",
                  "धुंधला लग रहा है। फ़ोकस जाँचें।",
                  "किनारे कट सकते हैं। थोड़ा पीछे करें।",
                  "कैमरा स्थिर रखें।",
                ]
              : [
                  "View looks steady. Check the edges and capture.",
                  "Too dark. Add light.",
                  "Very bright. Reduce glare.",
                  "Low contrast. Center the subject.",
                  "Possibly blurred. Check focus.",
                  "Edges may be clipped. Frame a wider view.",
                  "Hold the camera steady.",
                ]
          )[code];
          msg(text);
          say(text);
        }
        if (!code && repeat >= 5 && auto.current) {
          navigator.vibrate?.(60);
          capture();
        }
      }, 450);
    } catch {
      if (id === gen.current) {
        end();
        const text = t(
          "Camera unavailable. Check permission or use Gallery.",
          "कैमरा उपलब्ध नहीं। अनुमति जाँचें या गैलरी चुनें।",
        );
        msg(text);
        say(text);
      }
    }
  }
  return (
    <section className="coach">
      <video hidden={!active} muted playsInline ref={video} />
      {active ? (
        <>
          <div className="row">
            <button data-voice="capture" onClick={capture}>
              {t("Capture now", "फ़ोटो लें")}
            </button>
            <button data-voice="endCamera" onClick={end}>
              {t("Stop camera", "कैमरा रोकें")}
            </button>
          </div>
        </>
      ) : (
        <button data-voice="guided" className="wide" onClick={start}>
          {t("Guided camera", "कैमरा मार्गदर्शन")}
        </button>
      )}
      <label>
        <input
          type="checkbox"
          checked={snap}
          onChange={(e) => {
            toggle(e.target.checked);
            auto.current = e.target.checked;
          }}
        />
        {t("Auto-capture after a steady view", "स्थिर होने पर अपने आप फ़ोटो लें")}
      </label>
      <p role="status">{hint}</p>
    </section>
  );
}

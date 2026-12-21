import { MicButton, useMic } from "./Microphone";
import { normalize } from "../services/commands";
import { useRef, useState } from "react";
import { Siren, MapPin } from "lucide-react";
export default function Sos({
  h,
  interrupt,
  say,
  stop,
  contact,
  buttonRef,
}: {
  h: boolean;
  interrupt: () => void;
  say: (s: string) => void;
  stop: () => void;
  contact: string;
  buttonRef: React.Ref<HTMLButtonElement>;
}) {
  const t = (a: string, b: string) => (h ? b : a);
  const mic = useMic();
  const dialog = useRef<HTMLDialogElement>(null),
    cancel = useRef<HTMLButtonElement>(null),
    seq = useRef(0);
  const [stage, set] = useState("ask"),
    [coords, locate] = useState("");
  const done = stage === "done",
    pending = stage === "pending";
  function clear() {
    mic.cancel();
    seq.current++;
    set("ask");
    locate("");
    stop();
  }
  function finish(value = "") {
    mic.cancel();
    seq.current++;
    locate(value);
    set("done");
    say(message("done", value));
    cancel.current?.focus();
  }
  function message(s: string, c: string) {
    if (s === "done")
      return c
        ? t(
            "Demo alert simulated with location. No message was sent.",
            "स्थान सहित डेमो अलर्ट का अभ्यास हुआ। कोई संदेश नहीं भेजा गया।",
          )
        : t(
            "Demo alert simulated without location. No message was sent.",
            "बिना स्थान के डेमो अलर्ट का अभ्यास हुआ। कोई संदेश नहीं भेजा गया।",
          );
    if (s === "pending") return t("Getting location…", "स्थान मिल रहा है…");
    if (s === "denied")
      return t(
        "Location denied. No alert sent.",
        "स्थान की अनुमति नहीं मिली। कोई अलर्ट नहीं भेजा गया।",
      );
    if (s === "timeout")
      return t(
        "Location timed out. No alert sent.",
        "स्थान मिलने में समय सीमा समाप्त हुई। कोई अलर्ट नहीं भेजा गया।",
      );
    if (s === "error")
      return t(
        "Location unavailable. No alert sent.",
        "स्थान उपलब्ध नहीं है। कोई अलर्ट नहीं भेजा गया।",
      );
    return t(
      "Include your current location in the preview? It stays on this screen.",
      "क्या पूर्वावलोकन में आपका स्थान शामिल करें? यह यहीं रहेगा।",
    );
  }
  function request() {
    if (pending || done) return;
    mic.cancel();
    stop();
    const id = ++seq.current;
    set("pending");
    say(message("pending", ""));
    cancel.current?.focus();
    function failed(s: string) {
      if (seq.current === id) {
        seq.current++;
        set(s);
        say(message(s, ""));
      }
    }
    if (!navigator.geolocation) return failed("error");
    try {
      navigator.geolocation.getCurrentPosition(
        ({ coords: c }) => {
          if (seq.current === id)
            finish(c.latitude.toFixed(4) + ", " + c.longitude.toFixed(4));
        },
        (e) =>
          failed(e.code === 1 ? "denied" : e.code === 3 ? "timeout" : "error"),
        { timeout: 8000, maximumAge: 0 },
      );
    } catch {
      failed("error");
    }
  }
  const prompt = t(
    "Demo SOS for " +
      contact +
      ". No message will be sent. After the listening tone, say yes to preview without location, with location to include it, or cancel. If voice control is off, tap Talk first.",
    contact +
      " के लिए डेमो SOS। संदेश नहीं जाएगा। सुनने के संकेत के बाद बिना स्थान के लिए हाँ, स्थान के लिए स्थान के साथ, या रद्द करें कहें। आवाज़ से नियंत्रण बंद है तो पहले बोलें दबाएँ।",
  );
  function confirm(input: string) {
    if (!dialog.current?.open) return;
    const q = normalize(input);
    if (
      /^(cancel|no|stop|close|back|रद्द करें|रद्द करो|नहीं|बंद करें|रुको|वापस)$/.test(q)
    ) {
      clear();
      dialog.current.close();
    } else if (pending || done) say(message(stage, coords));
    else if (
      /^(yes|confirm|without location|yes without location|हाँ|हां|haan|बिना स्थान)$/.test(
        q,
      )
    )
      finish();
    else if (
      /^(with location|yes with location|confirm with location|स्थान के साथ|लोकेशन के साथ)$/.test(
        q,
      )
    )
      request();
    else say(prompt);
  }
  return (
    <>
      <button
        ref={buttonRef}
        className="danger"
        onClick={() => {
          interrupt();
          clear();
          dialog.current?.showModal();
          say(prompt);
          cancel.current?.focus();
        }}
      >
        <Siren />
        {t("SOS demo", "एसओएस डेमो")}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="sos-heading"
        aria-describedby="notice"
        onClose={() => {
          clear();
          say(t("SOS preview closed.", "SOS पूर्वावलोकन बंद हुआ।"));
        }}
        onCancel={clear}
      >
        <h2 id="sos-heading">
          {done
            ? t("SOS demo · Alert preview", "एसओएस डेमो · अलर्ट पूर्वावलोकन")
            : t("SOS demo", "एसओएस डेमो")}
        </h2>
        <strong>
          {contact} – {t("Demo Contact", "डेमो संपर्क")}
        </strong>
        <p id="notice">
          {t(
            "This is a simulation. No actual message will be sent.",
            "यह केवल अभ्यास है। कोई वास्तविक संदेश नहीं भेजा जाएगा।",
          )}
        </p>
        <p role="status">{message(stage, coords)}</p>
        {coords && (
          <p>
            <MapPin /> {coords}
          </p>
        )}
        <div className="stack">
          <button
            ref={cancel}
            onClick={() => {
              clear();
              dialog.current?.close();
            }}
          >
            {done ? t("Close", "बंद करें") : t("Cancel", "रद्द करें")}
          </button>
          <MicButton onSpeech={confirm} />
          {!pending && !done && <p>{prompt}</p>}
          {!pending && !done && (
            <>
              <button className="primary" onClick={request}>
                {stage === "ask"
                  ? t("Confirm with location", "स्थान के साथ पुष्टि करें")
                  : t("Retry location", "स्थान फिर से लें")}
              </button>
              <button onClick={() => finish()}>
                {t("Simulate without location", "बिना स्थान अभ्यास करें")}
              </button>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}

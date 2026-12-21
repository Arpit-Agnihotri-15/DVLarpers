import { useState } from "react";
import {
  checkSpeechPack,
  installSpeechPack,
  type SpeechPack,
} from "../services/speech";

export default function VoiceSettings({
  h,
  localOnly,
  setLocalOnly,
}: {
  h: boolean;
  localOnly: boolean;
  setLocalOnly: (value: boolean) => void;
}) {
  const t = (en: string, hi: string) => (h ? hi : en);
  const [status, setStatus] = useState<
    SpeechPack | "unchecked" | "checking" | "failed"
  >("unchecked");
  async function check() {
    setStatus("checking");
    setStatus(await checkSpeechPack(h));
  }
  const label = {
    unchecked: t(
      "Check whether your browser supports offline speech.",
      "जाँचें कि ब्राउज़र ऑफ़लाइन आवाज़ पहचान सकता है या नहीं।",
    ),
    checking: t("Checking language support…", "भाषा की उपलब्धता जाँच रहे हैं…"),
    available: t("Language pack ready.", "भाषा पैक तैयार है।"),
    downloadable: t(
      "Language pack can be downloaded.",
      "भाषा पैक डाउनलोड हो सकता है।",
    ),
    downloading: t("Downloading language pack…", "भाषा पैक डाउनलोड हो रहा है…"),
    unavailable: t(
      "This browser does not provide offline recognition for this language.",
      "इस ब्राउज़र में इस भाषा की ऑफ़लाइन पहचान उपलब्ध नहीं है।",
    ),
    failed: t(
      "Could not install the language pack. Retry when online.",
      "भाषा पैक नहीं आया। ऑनलाइन होने पर फिर कोशिश करें।",
    ),
  }[status];
  return (
    <section className="panel">
      <h2>{t("Local voice commands", "डिवाइस पर आवाज़ से नियंत्रण")}</h2>
      <p>
        {t(
          "Sanjaya understands English, Hindi and common Hinglish commands on this device. No AI subscription, API key or transcript upload is needed.",
          "संजय अंग्रेज़ी, हिंदी और सामान्य हिंग्लिश आदेश इसी डिवाइस पर समझता है। AI सदस्यता, API कुंजी या आदेश भेजना ज़रूरी नहीं है।",
        )}
      </p>
      <p>
        {t(
          "For offline microphone recognition, install the current language pack when your browser supports it. Local-only mode also requires a local speaking voice and never switches to online speech automatically. Typed commands remain available.",
          "ऑफ़लाइन माइक के लिए ब्राउज़र में उपलब्ध होने पर वर्तमान भाषा पैक डाउनलोड करें। केवल डिवाइस मोड बोलने के लिए भी स्थानीय आवाज़ माँगता है और अपने आप ऑनलाइन नहीं होता। लिखकर आदेश दे सकते हैं।",
        )}
      </p>
      <p role="status">{label}</p>
      {(status === "unchecked" ||
        status === "unavailable" ||
        status === "downloading" ||
        status === "failed") && (
        <button onClick={check}>
          {t("Check offline speech support", "ऑफ़लाइन आवाज़ की उपलब्धता जाँचें")}
        </button>
      )}
      {(status === "downloadable" || status === "failed") && (
        <button
          onClick={async () => {
            setStatus("downloading");
            const ok = await installSpeechPack(h);
            setStatus(ok ? await checkSpeechPack(h) : "failed");
          }}
        >
          {t("Download offline language pack", "ऑफ़लाइन भाषा पैक डाउनलोड करें")}
        </button>
      )}
      <button aria-pressed={localOnly} onClick={() => setLocalOnly(!localOnly)}>
        {t("Local-only microphone", "केवल डिवाइस पर माइक")}
      </button>
      {localOnly && status !== "available" && (
        <p>
          {t(
            "Until the pack is ready, use typed commands or switch this setting off explicitly.",
            "पैक तैयार होने तक आदेश लिखें या यह सेटिंग ख़ुद बंद करें।",
          )}
        </p>
      )}
    </section>
  );
}

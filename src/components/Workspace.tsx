import Image from "next/image";
import {
  ArrowRight,
  Camera,
  ChevronRight,
  ScanText,
  MessagesSquare,
  Video,
  ShieldCheck,
} from "lucide-react";
import type { Page } from "./pages";

export function Workspace({
  h,
  go,
  voice,
  result,
}: {
  h: boolean;
  go: (s: Page) => void;
  voice: boolean;
  result: boolean;
}) {
  const t = (en: string, hi: string) => (h ? hi : en);
  const tasks = [
    [
      "scene",
      Camera,
      t("Describe surroundings", "आसपास का वर्णन"),
      t(
        "Take a photo to hear what’s on the left, right or in the center.",
        "फ़ोटो लें और सुनें कि बाएँ, दाएँ या बीच में क्या है।",
      ),
    ],
    [
      "text",
      ScanText,
      t("Read text", "पाठ पढ़ें"),
      t(
        "Read a label aloud or listen to a PDF one section at a time.",
        "लेबल पढ़कर सुनें या पीडीएफ़ को एक बार में एक भाग सुनें।",
      ),
    ],
    [
      "voice",
      MessagesSquare,
      t("Ask about a photo", "फ़ोटो के बारे में पूछें"),
      result
        ? t("Ask a follow-up or compare photos.", "आगे पूछें या फ़ोटो की तुलना करें।")
        : t(
            "Try “Where is the bottle?” after a scan. Speak or type.",
            "जाँच के बाद बोलकर या लिखकर पूछें, “बोतल कहाँ है?”",
          ),
    ],
  ] as const;
  const order = voice ? [tasks[2], tasks[0], tasks[1]] : tasks;
  return (
    <div className="workspace">
      <div className="tasks">
        {order.map(([key, Icon, title, detail]) => (
          <button
            key={key}
            className={"task " + (key === "voice" ? "ask" : key)}
            onClick={() => go(key)}
          >
            <span className="taskIcon">
              <Icon />
            </span>
            <span>
              <strong>{title}</strong>
              <small>{detail}</small>
            </span>
            <ChevronRight />
          </button>
        ))}
      </div>
      <button className="liveLink" onClick={() => go("live")}>
        <span className="exampleScene" aria-hidden="true">
          <Image src="/scene.jpg" alt="" fill unoptimized loading="eager" />
          <span className="exampleTag">{t("Sample photo", "नमूना फ़ोटो")}</span>
          <span className="marker chair">{t("Chair", "कुर्सी")}</span>
          <span className="marker cup">{t("Cup", "कप")}</span>
        </span>
        <strong>{t("Live detection", "लाइव पहचान")}</strong>
        <small>
          {t(
            "Hear updates as objects enter or leave the camera view.",
            "कैमरे के सामने वस्तुएँ आने या हटने पर जानकारी सुनें।",
          )}
        </small>
        <span className="launch">
          <Video />
          {t("Open live mode", "लाइव मोड खोलें")}
          <ArrowRight />
        </span>
      </button>
    </div>
  );
}

export function Privacy({ h }: { h: boolean }) {
  return (
    <span className="local">
      <ShieldCheck />
      {h ? "डिफ़ॉल्ट रूप से डिवाइस पर" : "On-device by default"}
    </span>
  );
}

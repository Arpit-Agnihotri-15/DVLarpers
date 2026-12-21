import { useId } from "react";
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

export function Signal() {
  const id = useId();
  return (
    <svg
      className="signal"
      aria-hidden="true"
      viewBox="0 0 480 204"
      fill="none"
    >
      <defs>
        <linearGradient id={id}>
          <stop stopColor="#78ecff" stopOpacity=".12" />
          <stop offset=".3" stopColor="#8af6ff" />
          <stop offset=".68" stopColor="#e2f9ff" />
          <stop offset="1" stopColor="#89a9ff" stopOpacity=".18" />
        </linearGradient>
      </defs>
      {[1, -1].map((side) => (
        <g
          key={side}
          transform={side === 1 ? "" : "translate(480 204) rotate(180)"}
        >
          <g className="wave">
            {Array.from({ length: 29 }, (_, i) => (
              <path
                key={i}
                stroke={`url(#${id})`}
                opacity={0.35 + i * 0.019}
                strokeWidth=".95"
                d={`M-8 ${71 + i * 3} C84 ${-74 + i * 7} 119 ${222 - i * 4} 187 ${98 + i * 0.29} S308 ${11 + i * 5} 370 ${82 + i * 2} S473 ${191 - i * 6} 520 ${90 + i * 2}`}
              />
            ))}
          </g>
        </g>
      ))}
      <circle
        cx="240"
        cy="102"
        r="94"
        stroke="#d6efff"
        opacity=".28"
        strokeDasharray="1 6"
      />
      <circle cx="240" cy="102" r="79" stroke="#b2eaff" opacity=".55" />
      <circle
        cx="240"
        cy="102"
        r="66"
        fill="#1241c4"
        fillOpacity=".89"
        stroke="#99eaff"
      />
      <g
        className="iris"
        stroke="white"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M196 102 Q240 44 284 102 Q240 160 196 102Z" />
        <circle cx="240" cy="102" r="15" />
        <circle cx="246" cy="96" r="4" fill="white" />
      </g>
      <g className="orbit" fill="#bcfdff">
        <circle cx="240" cy="23" r="4" />
        <circle cx="240" cy="181" r="4" />
      </g>
    </svg>
  );
}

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
      t("Identify objects and where they are.", "वस्तुएँ और उनकी जगह जानें।"),
    ],
    [
      "text",
      ScanText,
      t("Read text", "पाठ पढ़ें"),
      t("Listen to labels, signs and PDFs.", "लेबल, संकेत और पीडीएफ़ सुनें।"),
    ],
    [
      "voice",
      MessagesSquare,
      t("Ask about a photo", "फ़ोटो के बारे में पूछें"),
      result
        ? t("Ask a follow-up or compare photos.", "आगे पूछें या फ़ोटो की तुलना करें।")
        : t("Ask a question by voice or text.", "बोलकर या लिखकर सवाल पूछें।"),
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
        <Signal />
        <strong>{t("Live detection", "लाइव पहचान")}</strong>
        <small>
          {t(
            "Hear what’s in view as it changes.",
            "सामने का दृश्य बदलते ही उसका वर्णन सुनें।",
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

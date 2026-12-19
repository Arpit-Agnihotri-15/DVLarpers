import { Information } from "./Information";
import { useRef } from "react";
import {
  Menu,
  Home,
  Compass,
  ScanEye,
  Bookmark,
  UserRound,
  Video,
  BookOpen,
  Mic,
  Settings,
  Shield,
  Info,
  LifeBuoy,
  LogOut,
  Camera,
  Mail,
  FileText,
  Siren,
  Boxes,
  X,
  Accessibility,
} from "lucide-react";
export const pages = {
  home: ["Home", "होम", Home],
  discover: ["Discover", "खोजें", Compass],
  assist: ["Assist", "सहायता", ScanEye],
  activity: ["Activity", "गतिविधि", Bookmark],
  account: ["Profile", "प्रोफ़ाइल", UserRound],
  live: ["Live detection", "लाइव पहचान", Video],
  scene: ["Describe surroundings", "आसपास का वर्णन", Camera],
  objects: ["Object guide", "वस्तु पहचान", Boxes],
  text: ["Read text", "पाठ पढ़ें", BookOpen],
  voice: ["Voice assistant", "आवाज़ सहायक", Mic],
  tools: ["Pocket tools", "उपकरण", Accessibility],
  sos: ["Emergency assistance", "आपात सहायता", Siren],
  settings: ["Settings", "सेटिंग्स", Settings],
  setup: ["Personal setup", "व्यक्तिगत सेटअप", Settings],
  guide: ["Help and support", "सहायता केंद्र", LifeBuoy],
  about: ["About Sanjaya", "परिचय", Info],
  contact: ["Contact us", "संपर्क करें", Mail],
  privacy: ["Privacy policy", "गोपनीयता", Shield],
  terms: ["Terms and conditions", "शर्तें", FileText],
  logout: ["Sign out", "साइन आउट", LogOut],
} as const;
export type Page = keyof typeof pages;
export const all = Object.keys(pages) as Page[];
type Props = { h: boolean; go: (p: Page) => void; screen: Page; user?: string };
export function Nav({
  h,
  go,
  screen,
  user,
  drawer = false,
  interrupt,
}: Props & { drawer?: boolean; interrupt: () => void }) {
  const d = useRef<HTMLDialogElement>(null);
  const active = all.slice(0, 5).includes(screen)
    ? screen
    : screen === "settings"
      ? "account"
      : "assist";
  const links = (
    <nav aria-label={h ? "मुख्य" : "Main"}>
      {all
        .slice(0, drawer ? all.length : 5)
        .filter((k) => user || k !== "logout")
        .map((k) => {
          const [en, hi, Icon] = pages[k];
          return (
            <button
              key={k}
              aria-current={
                (drawer ? screen : active) === k ? "page" : undefined
              }
              aria-label={
                !drawer ? " " + (h ? hi : en) + (h ? " टैब" : " tab") : undefined
              }
              onClick={() => {
                d.current?.close();
                go(k);
              }}
            >
              <Icon />
              {h ? hi : en}
            </button>
          );
        })}
    </nav>
  );
  return drawer ? (
    <>
      <button
        onClick={() => {
          interrupt();
          d.current?.showModal();
        }}
      >
        <Menu />
        {h ? "मेनू" : "Menu"}
      </button>
      <dialog className="drawer" aria-label={h ? "मेनू" : "Menu"} ref={d}>
        <button onClick={() => d.current?.close()}>
          <X />
          {h ? "बंद करें" : "Close"}
        </button>
        <p>
          {user || (h ? "अतिथि" : "Guest")} · {h ? "हिन्दी" : "English"}
        </p>
        {links}
      </dialog>
    </>
  ) : (
    links
  );
}
export function Hub({ screen, h, go, user }: Props) {
  const t = (a: string, b: string) => (h ? b : a);
  const details = {
    about: t(
      "Sanjaya combines private visual recognition, reading and bilingual speech. It is an indoor accessibility prototype.",
      "संजय में निजी दृश्य पहचान, पठन और द्विभाषी आवाज़ हैं। यह अंदर अभ्यास के लिए है।",
    ),
    privacy: t(
      "Live frames stay on your device. Only an explicit server scan sends a photo. Saved text is readable on this browser. Clear it in Activity on shared devices. Speech services can use the internet. Location stays in the SOS preview.",
      "लाइव फ़्रेम यहीं रहते हैं। सर्वर चुनने पर ही फ़ोटो जाती है। सहेजा पाठ इस ब्राउज़र पर दिखता है। गतिविधि से मिटाएँ। आवाज़ सेवा ऑनलाइन हो सकती है। स्थान केवल SOS में दिखता है।",
    ),
    terms: t(
      "Use only with permission indoors. Check every result. Never rely on a scan for directions, hazards, medication or emergency response. No message is sent.",
      "केवल अनुमति से अंदर उपयोग करें। नतीजे जाँचें। दिशा, ख़तरे, दवा या आपात स्थिति में इस पर निर्भर न रहें। संदेश नहीं जाता।",
    ),
    contact: t(
      "Report a problem in our public issue tracker. Omit private photos, names, locations and account details.",
      "सार्वजनिक मंच पर समस्या लिखें। निजी फ़ोटो, नाम, स्थान या खाता विवरण न डालें।",
    ),
    objects: t(
      "Photograph a household item. The detector compares two views and labels common objects. A label cannot establish safety.",
      "घरेलू वस्तु की फ़ोटो लें। मॉडल दो दृश्यों से पहचानता है। पहचान से सुरक्षा तय नहीं होती।",
    ),
  };
  if (screen in details)
    return (
      <section className="panel">
        <p>{details[screen as keyof typeof details]}</p>
        <Information screen={screen} h={h} />
        {screen === "contact" ? (
          <a
            className="issueLink"
            target="_blank"
            rel="noreferrer"
            href="https://github.com/Arpit-Agnihotri-15/DVLarpers/issues/new"
          >
            {t("Open public issue form", "समस्या लिखें")}
          </a>
        ) : (
          <button onClick={() => go(screen === "objects" ? "scene" : "guide")}>
            {screen === "objects"
              ? t("Identify an item", "वस्तु पहचानें")
              : t("Get help", "सहायता")}
          </button>
        )}
      </section>
    );
  const groups: [string, Page[]][] = [
    [t("Everyday life", "दैनिक जीवन"), ["live", "scene", "objects", "text"]],
    [t("Learning and reading", "पढ़ाई"), ["text", "voice"]],
    [t("Accessibility", "सुलभता"), ["tools", "settings", "setup"]],
    [
      t("Personal assistance", "व्यक्तिगत सहायता"),
      ["activity", "account", "sos"],
    ],
  ];
  return (
    <>
      {groups.slice(0, screen === "assist" ? 1 : 4).map(([label, links], i) => (
        <section className="panel" key={label}>
          <h2>{label}</h2>
          <p>
            {
              [
                t(
                  "Identify objects or read signs and packaging. Check medicine labels with a qualified person.",
                  "वस्तुएँ पहचानें या लेबल पढ़ें। दवा की पुष्टि विशेषज्ञ से करें।",
                ),
                t(
                  "Read a page, hear an excerpt or ask for lines with numbers. Chart interpretation is planned.",
                  "पृष्ठ, सार या अंक वाली पंक्तियाँ सुनें। चार्ट व्याख्या आगामी है।",
                ),
                t(
                  "Adjust text, contrast and speech.",
                  "पाठ, कंट्रास्ट और आवाज़ बदलें।",
                ),
                user ||
                  t(
                    "Save useful results on this browser.",
                    "उपयोगी नतीजे इस ब्राउज़र में रखें।",
                  ),
              ][i]
            }
          </p>
          <div className="row">
            {links.map((k) => {
              const [en, hi, I] = pages[k];
              return (
                <button key={k} onClick={() => go(k)}>
                  <I />
                  {t(en, hi)}
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}

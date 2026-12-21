import { Information } from "./Information";
import { useRef, Fragment } from "react";
import { Menu, X, Check } from "lucide-react";
import { pages, all, type Page } from "./pages";
export { pages, all, type Page } from "./pages";
import { MicButton, useMic } from "./Microphone";
type Props = { h: boolean; go: (p: Page) => void; screen: Page; user?: string };
export function Nav({
  h,
  go,
  screen,
  user,
  drawer = false,
  interrupt,
}: Props & { drawer?: boolean; interrupt: () => void }) {
  const mic = useMic();
  const d = useRef<HTMLDialogElement>(null);
  const active = all.slice(0, 5).includes(screen)
    ? screen
    : screen === "settings"
      ? "account"
      : "assist";
  const sections: [string, Page[]][] = [
    [
      h ? "मुख्य पन्ने" : "Main pages",
      ["home", "discover", "assist", "activity", "account"],
    ],
    [
      h ? "देखें और पढ़ें" : "Vision and reading",
      ["scene", "live", "text", "voice", "objects", "tools"],
    ],
    [h ? "आपकी पसंद" : "Preferences", ["setup", "settings"]],
    [
      h ? "सहायता और जानकारी" : "Help and information",
      ["guide", "sos", "about", "privacy", "terms", "contact", "logout"],
    ],
  ];
  const links = (
    <nav aria-label={h ? "मुख्य" : "Main"}>
      {(drawer
        ? sections
        : ([["", all.slice(0, 5)]] as [string, Page[]][])
      ).map(([label, items]) => (
        <Fragment key={label}>
          {drawer && <h3>{label}</h3>}
          {items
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
                    !drawer
                      ? " " + (h ? hi : en) + (h ? " टैब" : " tab")
                      : undefined
                  }
                  onClick={() => {
                    d.current?.close();
                    go(k);
                  }}
                >
                  <Icon />
                  <span>{h ? hi : en}</span>
                  {drawer && screen === k && <Check className="selectedMark" />}
                </button>
              );
            })}
        </Fragment>
      ))}
    </nav>
  );
  return drawer ? (
    <>
      <button
        aria-haspopup="dialog"
        onClick={() => {
          interrupt();
          d.current?.showModal();
          if (d.current) d.current.scrollTop = 0;
        }}
      >
        <Menu />
        {h ? "मेनू" : "Menu"}
      </button>
      <dialog
        onClose={mic.cancel}
        className="drawer"
        aria-label={h ? "मेनू" : "Menu"}
        ref={d}
      >
        <div className="menuTitle">
          <h2>{h ? "मेनू" : "Menu"}</h2>
          <button onClick={() => d.current?.close()}>
            <X />
            {h ? "बंद करें" : "Close"}
          </button>
        </div>
        <div className="menuUser">
          <p>
            {user || (h ? "अतिथि" : "Guest")} · {h ? "हिन्दी" : "English"}
          </p>
          <MicButton
            onSpeech={(q) => {
              d.current?.close();
              mic.command(q);
            }}
          />
        </div>
        {links}
      </dialog>
    </>
  ) : (
    links
  );
}
export function Hub({ screen, h, go }: Props) {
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
    [t("Explore a room", "कमरे में क्या है"), ["live", "scene", "objects", "text"]],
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
                  "Use Live detection for changes in view. Choose Describe surroundings to pause on one photo and ask where an object appears.",
                  "बदलते दृश्य के लिए लाइव पहचान चुनें। किसी एक फ़ोटो में वस्तु की जगह पूछने के लिए आसपास का वर्णन चुनें।",
                ),
                t(
                  "Read a page, hear an excerpt or ask for lines with numbers.",
                  "पृष्ठ, सार या अंक वाली पंक्तियाँ सुनें।",
                ),
                t(
                  "Magnify small print in Pocket tools. In Settings, choose larger text, higher contrast or less motion.",
                  "उपकरण में छोटे अक्षर बड़े करें। सेटिंग्स में बड़े अक्षर, अधिक कंट्रास्ट या कम गति चुनें।",
                ),
                t(
                  "Find saved text in Activity. SOS is a practice preview and sends no alert.",
                  "सहेजा पाठ गतिविधि में देखें। एसओएस केवल अभ्यास है, कोई संदेश नहीं जाता।",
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

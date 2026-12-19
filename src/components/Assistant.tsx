"use client";
import { Information } from "./Information";
import { Reader, Guide } from "./Reader";
import { Offline } from "./Offline";
import Coach from "./Coach";
import { DocumentInput } from "./DocumentInput";
import { useState, useEffect, useRef, useEffectEvent } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Camera,
  ChevronRight,
  Copy,
  ImagePlus,
  Languages,
  Mic,
  ScanEye,
  ScanText,
  Settings,
  ShieldCheck,
  Square,
  Volume2,
  VolumeX,
  AudioLines,
  Images,
  BookOpen,
  RotateCw,
} from "lucide-react";
import { output, position, Result } from "../services/lens";
import Account, { type Profile, type Preferences } from "./Account";
import Tools from "./Tools";
import Review, { adjust } from "./Review";
import { UserRound, ScanBarcode, Home } from "lucide-react";

import Live from "./Live";
import PreferencesPanel, { defaults, type Options } from "./Preferences";
import { Nav, Hub, pages, type Page } from "./Hub";
import { Memory, type Note } from "./Memory";
import { account } from "./Account";
import { Video } from "lucide-react";
import Sos from "./Sos";
import Voice from "./Voice";
type Mode = "scene" | "text";
type Screen = Page;
async function prepare(file: File, reading: boolean, quality: number) {
  if (file.size > 25000000 || !/^image\/(jpeg|png|webp)$/.test(file.type))
    throw Error();
  const img = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas"),
      ratio = Math.min(1, quality / Math.max(img.width, img.height));
    canvas.width = Math.round(img.width * ratio);
    canvas.height = Math.round(img.height * ratio);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((ok, no) =>
      canvas.toBlob(
        (b) => (b ? ok(b) : no()),
        reading && file.type === "image/png" ? "image/png" : "image/jpeg",
        0.95,
      ),
    );
  } finally {
    img.close();
  }
}
export default function Assistant({ cloud }: { cloud: boolean }) {
  const [detailed, detail] = useState(false);
  const [pending, setPending] = useState(false);
  const [user, update] = useState<Profile | null>(null),
    [rate, speed] = useState(1),
    [device, local] = useState(true),
    [gemini, setGemini] = useState(false),
    [first, welcome] = useState(false);
  const [h, language] = useState(false),
    [auto, audio] = useState(true),
    [ready, init] = useState(false),
    [screen, show] = useState<Screen>("home"),
    [file, select] = useState<Blob | null>(null),
    [url, preview] = useState(""),
    [busy, loading] = useState(false),
    [result, save] = useState<Result | null>(null),
    [status, notify] = useState(""),
    [voiceError, warn] = useState(""),
    [contact, name] = useState("Asha"),
    [version, resetVoice] = useState(0);
  const request = useRef<AbortController | null>(null),
    seq = useRef(0),
    main = useRef<HTMLElement>(null),
    speech = useRef(0);
  const t = (en: string, hi: string) => (h ? hi : en);
  const [o, options] = useState(defaults),
    [notes, setNotes] = useState<Note[]>([]),
    [paused, pause] = useState(false);
  const last = useRef("");
  const [compare, baseline] = useState<Result | null>(null);
  const [items, setItems] = useState(new Map<string, string>());
  const owner = user?.id || "guest";
  const storageKey = "sj-memory-" + owner;
  function change(v: Options) {
    options(v);
    try {
      localStorage.setItem("sj-options-" + owner, JSON.stringify(v));
      if (o.storage !== v.storage) {
        (v.storage === "local" ? localStorage : sessionStorage).setItem(
          storageKey,
          JSON.stringify(notes),
        );
        (v.storage === "local" ? sessionStorage : localStorage).removeItem(
          storageKey,
        );
      }
    } catch {
      notify(t("Storage unavailable", "संग्रह उपलब्ध नहीं"));
    }
  }
  function remember(items: Note[]) {
    try {
      (o.storage === "local" ? localStorage : sessionStorage).setItem(
        storageKey,
        JSON.stringify(items),
      );
      setNotes(items);
    } catch {
      notify(t("Storage unavailable", "संग्रह उपलब्ध नहीं"));
    }
  }
  useEffect(() => {
    try {
      const v = {
        ...defaults,
        ...user?.prefs?.options,
        ...JSON.parse(localStorage.getItem("sj-options-" + owner) || "{}"),
      };
      options(v);
      setNotes(
        JSON.parse(
          (v.storage === "local" ? localStorage : sessionStorage).getItem(
            storageKey,
          ) || "[]",
        ),
      );
    } catch {
      options(defaults);
      setNotes([]);
    }
  }, [owner]);
  useEffect(() => {
    const root = document.documentElement;
    root.style.fontSize = (
      { normal: "100%", small: "90%", large: "115%", xl: "130%" } as Record<
        string,
        string
      >
    )[o.size];
    root.dataset.theme = o.theme;
    for (const key of [
      "contrast",
      "focus",
      "simple",
      "large",
      "motion",
    ] as const)
      root.classList.toggle(key, o[key]);
  }, [o]);
  const title: Record<Page, string> = {
    ...(Object.fromEntries(
      Object.entries(pages).map(([k, v]) => [k, v[h ? 1 : 0]]),
    ) as Record<Page, string>),
    tools: t("Pocket tools", "उपकरण"),
    account: t("Account", "खाता"),
    home: user
      ? t("Hello, ", "नमस्ते, ") + (user.name || user.username)
      : t("How can I help?", "मैं कैसे मदद करूँ?"),
    scene: t("Describe surroundings", "आसपास का वर्णन"),
    text: t("Read text", "पाठ पढ़ें"),
    settings: t("Settings", "सेटिंग्स"),
    voice: t("Ask Sanjaya", "संजय से पूछें"),
    guide: t("Help and support", "सहायता केंद्र"),
  };
  const privacy = device
    ? t(
        "Your photo stays on this device. First use downloads the recognition model.",
        "फ़ोटो इस डिवाइस पर रहती है। पहली बार मॉडल डाउनलोड होता है।",
      )
    : gemini
      ? t(
          "Uploads to Sanjaya and Google Gemini. Only use public, non-sensitive images. Google may review them.",
          "फ़ोटो संजय और Google Gemini को भेजी जाएगी। केवल सार्वजनिक फ़ोटो चुनें। Google इसकी समीक्षा कर सकता है।",
        )
      : t(
          "Analyze photo sends a copy without metadata to Sanjaya’s server. No scan history is saved.",
          "फ़ोटो जाँचें दबाने पर बिना मेटाडेटा की प्रति सर्वर पर जाती है। कोई इतिहास नहीं रखा जाता।",
        );
  function apply(p: Preferences) {
    speed(p.rate);
    language(p.lang === "hi");
    audio(p.auto);
    try {
      localStorage.rate = String(p.rate);
      localStorage.lang = p.lang;
      localStorage.auto = p.auto ? "on" : "off";
    } catch {
      notify(t("Temporary settings", "अस्थायी सेटिंग्स"));
    }
  }
  function profile(u: Profile | null) {
    setItems(new Map());
    update(u);
    if (!u) {
      last.current = "";
      interrupt();
      save(null);
      baseline(null);
      name("Asha");
      local(true);
    }
  }
  const guide = (
    <>
      <p>
        {t(
          "Use a camera photo, gallery image or sample to hear what’s around you or read a label. Use a screen reader or turn on automatic speech.",
          "कैमरा, गैलरी या नमूने से आसपास का वर्णन या लेबल सुनें। स्क्रीन रीडर या अपने आप बोलने का विकल्प चुनें।",
        )}
      </p>
      <p>{privacy}</p>
      <p>
        {t(
          "Demo SOS lets you practice asking for help. Location is optional and stays on this screen. No message is sent.",
          "डेमो SOS में सहायता माँगने का अभ्यास करें। स्थान वैकल्पिक है और यहीं रहता है। कोई संदेश नहीं भेजा जाता।",
        )}
      </p>
    </>
  );
  useEffect(() => {
    try {
      language(localStorage.lang === "hi");
      audio(localStorage.auto !== "off");
      if (!localStorage.visited) {
        welcome(true);
        localStorage.visited = "yes";
      }
    } catch {
      welcome(true);
    }
    account("session")
      .then((u) => {
        setItems(new Map());
        update(u);
        if (location.search.includes("auth=")) {
          show("account");
          history.replaceState(null, "", "/");
        }
      })
      .catch(() => update(null));
    try {
      const value = Number(localStorage.rate);
      if (value >= 0.6 && value <= 1.6) speed(value);
    } catch {}

    init(true);
    window.speechSynthesis?.getVoices();
    return () => window.speechSynthesis?.cancel();
  }, []);
  useEffect(() => {
    document.documentElement.lang = h ? "hi" : "en";
  }, [h]);
  useEffect(() => {
    if (ready) {
      main.current?.focus();
      window.scrollTo(0, 0);
    }
  }, [screen, ready, result]);
  useEffect(() => {
    if (!file) {
      preview("");
      return;
    }
    const src = URL.createObjectURL(file);
    preview(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  function stop() {
    pause(false);
    speech.current++;
    window.speechSynthesis?.cancel();
    warn("");
  }
  function say(text: string, hi = h, manual = false) {
    stop();
    last.current = text;
    if (!manual && (!auto || o.reader)) return;
    const id = speech.current;
    const fail = () => {
      if (speech.current === id)
        warn(
          t(
            "Speech unavailable. Read the text or try Play again.",
            "आवाज़ उपलब्ध नहीं है। पाठ पढ़ें या फिर सुनें।",
          ),
        );
    };
    const synth = window.speechSynthesis;
    if (!synth) return fail();
    const voices = synth.getVoices(),
      voice =
        voices.find(
          (v) => v.localService && v.lang.startsWith(hi ? "hi" : "en"),
        ) || voices.find((v) => v.lang.startsWith(hi ? "hi" : "en"));
    if (hi && !voice && voices.length) {
      warn(
        t(
          "No Hindi voice installed. Text is available.",
          "हिंदी आवाज़ उपलब्ध नहीं है। पाठ पढ़ सकते हैं।",
        ),
      );
      return;
    }
    const u = new SpeechSynthesisUtterance(
      text
        .replace(/(\d)\s*ml\b/gi, hi ? "$1 मिलीलीटर" : "$1 milliliters")
        .replace(/(\d)\s*kg\b/gi, hi ? "$1 किलोग्राम" : "$1 kilograms"),
    );
    u.pitch = o.pitch;
    u.rate = rate;
    u.lang = hi ? "hi-IN" : "en-IN";
    if (voice) u.voice = voice;
    u.onerror = fail;
    try {
      synth.speak(u);
    } catch {
      fail();
    }
  }
  function interrupt() {
    seq.current++;
    request.current?.abort();
    request.current = null;
    stop();
    resetVoice((v) => v + 1);
    if (busy) {
      loading(false);
      notify(t("Analysis canceled.", "जाँच रद्द हुई।"));
    }
  }
  const restore = useEffectEvent(() => {
    const target = location.hash.slice(1) as Page;
    go(
      Object.hasOwn(pages, target) && target !== "logout" && target !== "sos"
        ? target
        : "home",
      false,
    );
  });
  useEffect(() => {
    if (location.hash && !location.search.includes("auth=")) restore();
    const route = () => restore();
    window.addEventListener("hashchange", route);
    return () => window.removeEventListener("hashchange", route);
  }, []);
  function go(s: Screen, push = true) {
    interrupt();
    select(null);
    notify("");
    if (s === "sos") {
      document.querySelector<HTMLButtonElement>("footer .danger")?.click();
      return;
    }
    if (s === "logout") {
      account("logout")
        .then(() => {
          profile(null);
          go("home");
        })
        .catch(() => notify(t("Sign out failed", "साइन आउट विफल")));
      return;
    }
    if (push && location.hash !== "#" + s) history.pushState(null, "", "#" + s);
    show(s);
    if (o.prompt) say(title[s]);
    local(true);
    setGemini(false);
    welcome(false);
    if (s === "scene" || s === "text") save(null);
  }
  function toggle() {
    stop();
    audio(!auto);
    try {
      localStorage.auto = auto ? "off" : "on";
    } catch {
      notify(t("Preferences are temporary.", "सेटिंग्स अस्थायी हैं।"));
    }
  }
  async function choose(source: File | string) {
    interrupt();
    const id = seq.current;
    select(null);
    notify(t("Preparing photo…", "फ़ोटो तैयार हो रही है…"));
    try {
      const image =
        typeof source === "string"
          ? await fetch(source).then((r) => {
              if (!r.ok) throw Error();
              return r.blob();
            })
          : await prepare(source, screen === "text", o.quality);
      if (seq.current === id) {
        select(image);
        notify(t("Photo ready.", "फ़ोटो तैयार है।"));
      }
    } catch {
      if (seq.current === id)
        notify(
          t(
            "Choose a readable JPEG, WebP or PNG under 25 MB.",
            "25 MB से छोटी JPEG, WebP या PNG फ़ोटो चुनें।",
          ),
        );
    }
  }
  async function edit(
    src: string,
    rotation: number,
    x: number,
    y: number,
    z: number,
  ) {
    interrupt();
    const id = seq.current;
    try {
      const changed = await adjust(src, rotation, x, y, z);
      if (id === seq.current) {
        select(changed);
        notify(t("Preview updated.", "पूर्वावलोकन बदल गया।"));
      }
    } catch {
      if (id === seq.current)
        notify(t("Could not edit the photo.", "फ़ोटो बदल नहीं सके।"));
    }
  }
  async function documents(files: File[]) {
    interrupt();
    select(null);
    local(true);
    setGemini(false);
    const id = seq.current,
      controller = (request.current = new AbortController());
    loading(true);
    notify(t("Opening on device…", "पन्ने खोल रहे हैं…"));
    const timeout = setTimeout(() => controller.abort(), 180000);
    try {
      const { extract } = await import("../services/document");
      const data = await extract(files, controller.signal, (n) => {
        if (seq.current === id) notify(t("Reading page ", "पन्ना पढ़ रहे हैं ") + n);
      });
      if (seq.current !== id) return;
      const text = data.pages
        .map(
          (v, i) =>
            (data.pages.length > 1 ? t("Page ", "पृष्ठ ") + (i + 1) + "\n" : "") +
            (v || t("[unclear]", "[अस्पष्ट]")),
        )
        .join("\n\n");
      save({
        mode: "text",
        text,
        unclear: data.unclear,
        provider: t("Document · Device", "दस्तावेज़ · डिवाइस"),
      });
      notify("");
      say(text.slice(0, 500), /[\u0900-\u097f]/.test(text));
    } catch {
      if (seq.current === id)
        notify(
          t(
            "Cannot read document. Use an unlocked PDF or images up to 10 pages, 25 MB and 60,000 characters.",
            "दस्तावेज़ नहीं खुला। खुली PDF या फ़ोटो चुनें। सीमा 10 पन्ने, 25 MB और 60,000 वर्ण।",
          ),
        );
    } finally {
      clearTimeout(timeout);
      if (seq.current === id) loading(false);
    }
  }
  async function analyze() {
    if (!file || busy || pending) return;
    if (!device && file.size > 4000000) {
      notify(
        t(
          "This image is too large for upload. Crop it or use On device.",
          "फ़ोटो बड़ी है। इसे काटें या डिवाइस पर जाँचें।",
        ),
      );
      return;
    }
    interrupt();
    const id = seq.current,
      controller = (request.current = new AbortController());
    const data = new FormData();
    data.set(
      "image",
      file,
      file.type === "image/png" ? "image.png" : "image.jpg",
    );
    data.set("mode", screen);
    loading(true);
    notify(t("Analyzing photo…", "फ़ोटो की जाँच हो रही है…"));
    const timer = setTimeout(() => controller.abort(), device ? 120000 : 40000);
    try {
      let r: Result;
      if (device) {
        const { onDevice } = await import("../services/private");
        r = await onDevice(file, screen as Mode, controller.signal, detailed);
        controller.signal.throwIfAborted();
      } else {
        if (gemini && !(await account("session"))) {
          setItems(new Map());
          update(null);
          local(true);
          setGemini(false);
          throw Error("Sign in");
        }
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: gemini ? { "x-cloud-consent": "gemini" } : {},
          body: data,
          signal: controller.signal,
        });
        if (!res.ok) throw Error();
        r = await res.json();
      }
      if (seq.current !== id) return;
      save(r);
      select(null);
      notify(
        gemini && r.provider !== "Gemini"
          ? t(
              "Gemini unavailable. Used the server model instead.",
              "Gemini उपलब्ध नहीं है। सर्वर मॉडल इस्तेमाल हुआ।",
            )
          : "",
      );
      const spoken = o.spoken === "match" ? h : o.spoken === "hi";
      const s =
        (r.unclear && r.mode === "text" && r.text
          ? t("Some text is uncertain. ", "कुछ शब्द अस्पष्ट हैं। ")
          : "") +
        (o.brief && r.mode === "scene" && r.items.length
          ? r.items
              .map((i) => position(i, spoken))
              .slice(0, 3)
              .join(", ")
          : output(r, spoken));
      say(s, r.mode === "text" && r.text ? /[\u0900-\u097f]/.test(s) : spoken);
    } catch {
      if (seq.current === id)
        say(t("Analysis failed. Try again.", "जाँच विफल हुई।"));
      if (seq.current === id)
        notify(
          t(
            "Couldn’t analyze the photo. Try again or switch processing modes.",
            "फ़ोटो की जाँच नहीं हुई। कनेक्शन जाँचें और फिर कोशिश करें।",
          ),
        );
    } finally {
      clearTimeout(timer);
      if (seq.current === id) loading(false);
    }
  }
  useEffect(() => {
    if (!device || !file) return;
    if (screen === "scene")
      void import("../services/vision")
        .then((v) => v.warm(detailed))
        .catch(() => {});
    if (screen === "text")
      void import("../services/private")
        .then((v) => v.warmText())
        .catch(() => {});
  }, [file, device, detailed, screen]);
  const speechToggle = (
    <button aria-pressed={auto} onClick={toggle}>
      {auto ? <Volume2 /> : <VolumeX />}
      {auto ? t("Speech on", "आवाज़ चालू") : t("Speech off", "आवाज़ बंद")}
    </button>
  );
  const ask = (
    <button className="ask" onClick={() => go("voice")}>
      <span className="round">
        <Mic />
      </span>
      <span>
        {t("Ask Sanjaya", "संजय से पूछें")}
        <small>
          {t("Use your voice or type a question", "बोलकर या लिखकर सवाल पूछें")}
        </small>
      </span>
      <AudioLines />
      <ChevronRight />
    </button>
  );
  const home = screen === "home";
  const nav = { screen, h, go, user: user?.username, interrupt };
  const settings = {
    o,
    read: (v: string) => play(v),
    set: change,
    h,
    rate,
    auto,
    contact,
    name,
    change: (hi: boolean, auto: boolean, rate: number) =>
      apply({ lang: hi ? "hi" : "en", auto, rate }),
    done: () => go("home"),
  };
  const play = (s: string) => say(s, /[\u0900-\u097f]/.test(s), true);
  return (
    <>
      {!ready && (
        <div className="splash" aria-hidden="true">
          <img src="/mark.svg" alt="" />
          <strong>SANJAYA</strong>See More. Understand Better. Live
          Independently.
        </div>
      )}
      <header>
        <div className="wrap bar">
          <Nav {...nav} drawer />
          <button className="brand" onClick={() => go("home")}>
            <img src="/mark.svg" alt="" />
            SANJAYA
          </button>
          <button
            lang={h ? "en" : "hi"}
            onClick={() => {
              interrupt();
              notify("");
              language(!h);
              try {
                localStorage.lang = h ? "en" : "hi";
              } catch {
                notify(t("Language is temporary.", "भाषा अस्थायी है।"));
              }
            }}
          >
            <Languages />
            {h ? "English" : "हिन्दी"}
          </button>
          <button className="profile" onClick={() => go("account")}>
            <UserRound />
            <span>{user ? "@" + user.username : t("Account", "खाता")}</span>
          </button>
          <button onClick={() => go("settings")}>
            <Settings />
            {title.settings}
          </button>
        </div>
      </header>
      <Nav {...nav} />
      <main className="wrap" tabIndex={-1} ref={main} aria-labelledby="title">
        {!home && screen !== "guide" && (
          <button className="back" onClick={() => go("home")}>
            <ArrowLeft />
            {t("Home", "होम")}
          </button>
        )}
        <div className={home || screen === "guide" ? "hero" : "heading"}>
          {(home || screen === "guide") && (
            <span className="eyebrow">
              {t("Your visual assistant", "आपका दृश्य सहायक")}
            </span>
          )}
          <h1 id="title">{title[screen]}</h1>
          {home && (
            <button className="glass" aria-pressed={auto} onClick={toggle}>
              {auto ? <Volume2 /> : <VolumeX />}
              {auto ? t("Speech on", "आवाज़ चालू") : t("Speech off", "आवाज़ बंद")}
            </button>
          )}
        </div>
        {home && first && (
          <div className="intro">
            <span>
              {t(
                "Choose a tool. Photos stay on your device by default.",
                "उपकरण चुनें। फ़ोटो डिफ़ॉल्ट रूप से यहीं रहती हैं।",
              )}
            </span>
            <button onClick={() => go("setup")}>
              {t("Personalize", "अपनी पसंद")}
            </button>
            <button onClick={() => welcome(false)}>
              {t("Get started", "शुरू करें")}
            </button>
          </div>
        )}
        {home ? (
          <>
            <button className="liveLink" onClick={() => go("live")}>
              <Video />
              <span>
                {title.live}
                <small>
                  {t(
                    "Hear people and objects in view",
                    "लोगों और वस्तुओं का वर्णन सुनें",
                  )}
                </small>
              </span>
              <ChevronRight />
            </button>
            {o.interaction === "voice" && ask}
            <div className="row">
              {o.shortcuts.map((k) => (
                <button key={k} onClick={() => go(k)}>
                  {title[k]}
                </button>
              ))}
              {notes.length > 0 && (
                <button onClick={() => go("activity")}>
                  {t("Recent", "हाल का")} · {notes[0].title}
                </button>
              )}
            </div>
            <div className="section">
              <h2>{t("Explore", "चुनें")}</h2>
              <span>
                <ShieldCheck />
                {t("Private by default", "निजी मोड")}
              </span>
            </div>
            <div className="choices">
              {(["scene", "text"] as const).map((m, i) => (
                <button key={m} className={"choice " + m} onClick={() => go(m)}>
                  <span className="badge">
                    {i ? <ScanText /> : <ScanEye />}
                  </span>
                  <ArrowUpRight />
                  <strong>{title[m]}</strong>
                  <small>
                    {i
                      ? t("Hear signs and labels.", "संकेत, लेबल और छपे शब्द सुनें।")
                      : t(
                          "Find objects and positions.",
                          "वस्तुएँ और उनकी जगह जानें।",
                        )}
                  </small>
                </button>
              ))}
            </div>
            <div className="secondary">
              {o.interaction !== "voice" && ask}
              <button className="ask pocket" onClick={() => go("tools")}>
                <span className="round">
                  <ScanBarcode />
                </span>
                <span>
                  {title.tools}
                  <small>
                    {t(
                      "Read text, scan codes and zoom",
                      "पाठ और कोड पढ़ें, बड़ा करें",
                    )}
                  </small>
                </span>
                <ChevronRight />
              </button>
            </div>
            <div className="row">
              {result && (
                <button
                  onClick={() => {
                    history.pushState(null, "", "#" + result.mode);
                    show(result.mode);
                    notify("");
                  }}
                >
                  <RotateCw />
                  {t("Last result", "पिछला परिणाम")}
                </button>
              )}
              <button className="back" onClick={() => go("guide")}>
                <BookOpen />
                {t("How it works", "कैसे काम करता है")}
              </button>
            </div>
          </>
        ) : screen === "live" ? (
          <>
            <Live
              controls={speechToggle}
              key={version}
              h={h}
              say={say}
              stop={stop}
              auto={auto && !o.reader}
              front={o.front}
              quality={o.quality}
            />
          </>
        ) : screen === "activity" ? (
          <Memory key={owner} {...{ notes, h, play }} set={remember} />
        ) : screen === "setup" ? (
          <PreferencesPanel {...settings} setup />
        ) : screen === "tools" ? (
          <Tools
            key={owner + version}
            {...{ h, say, stop, items, setItems, owner }}
          />
        ) : screen === "account" ? (
          <Account
            {...{ h, user, apply }}
            update={profile}
            preferences={{ lang: h ? "hi" : "en", rate, auto, options: o }}
          />
        ) : screen === "guide" || screen === "settings" ? (
          <section
            className={screen === "settings" ? "panel preferences" : "panel"}
          >
            {screen === "guide" && (
              <button className="primary wide" onClick={() => go("home")}>
                {t("Get started", "शुरू करें")}
                <ChevronRight />
              </button>
            )}
            {screen === "guide" && (
              <>
                {guide}
                <Information screen="guide" h={h} />
              </>
            )}
            {speechToggle}
            <p>
              {t(
                "Your browser may process voice and speech through its own online services. Turn off speech and type questions for private scans.",
                "ब्राउज़र आवाज़ के लिए ऑनलाइन सेवाएँ इस्तेमाल कर सकता है। निजी जाँच के लिए आवाज़ बंद करें और सवाल लिखें।",
              )}
            </p>
            {screen === "settings" && (
              <>
                <PreferencesPanel {...settings} setup={false} />
                <Offline h={h} />
                <div className="row">
                  <button onClick={() => go("activity")}>
                    {title.activity}
                  </button>
                  <button onClick={() => go("privacy")}>{title.privacy}</button>
                  <button
                    onClick={() => {
                      save(null);
                      baseline(null);
                      last.current = "";
                      name("Asha");
                      stop();
                      notify(t("Cleared.", "हटा दिया गया।"));
                    }}
                  >
                    {t(
                      "Clear last result and alias",
                      "पिछला परिणाम और नाम हटाएँ",
                    )}
                  </button>
                  <button onClick={() => go("account")}>
                    <UserRound />
                    {user
                      ? "@" + user.username
                      : t(
                          "Create account or sign in",
                          "खाता बनाएँ या साइन इन करें",
                        )}
                  </button>
                </div>
              </>
            )}
          </section>
        ) : screen === "voice" ? (
          <section className="panel">
            <Voice
              compare={compare}
              key={version}
              {...{ h, result, say, stop }}
              open={go}
            />
          </section>
        ) : screen !== "scene" && screen !== "text" ? (
          <Hub {...nav} />
        ) : result ? (
          <>
            <section className="panel">
              <span className="eyebrow">
                {result.provider} · {t("Last photo", "पिछली फ़ोटो")}
              </span>
              {result.unclear && (
                <p>
                  {t(
                    "Some details are uncertain. Check the result or retake the photo.",
                    "कुछ विवरण स्पष्ट नहीं हैं। अधिक रोशनी में फिर कोशिश करें।",
                  )}
                </p>
              )}
              <p
                className="result"
                role={o.reader || !auto ? "status" : undefined}
                dir="auto"
              >
                {output(result, h)}
              </p>
              {result.mode === "scene" && (
                <ol>
                  {result.items.map((i, k) => (
                    <li key={k}>
                      {position(i, h)}{" "}
                      {i.score !== undefined &&
                        " · " + Math.round(i.score * 100) + "%"}
                    </li>
                  ))}
                </ol>
              )}
              {result.mode === "scene" && !!result.items.length && (
                <figure className="map">
                  <figcaption>
                    {t(
                      "Photo map · approximate positions",
                      "फ़ोटो मानचित्र · अनुमानित जगह",
                    )}
                  </figcaption>
                  <div aria-hidden="true">
                    {result.items.map((item, k) => (
                      <span
                        key={k}
                        style={{
                          left: Math.min(94, Math.max(6, item.x * 100)) + "%",
                          top: Math.min(90, Math.max(10, item.y * 100)) + "%",
                        }}
                      >
                        {k + 1}
                      </span>
                    ))}
                  </div>
                </figure>
              )}
              {result.mode === "scene" && !result.items.length && (
                <p>
                  {t(
                    "The detector covers 80 common categories. Bring the subject closer, or switch to Read text for a screenshot.",
                    "मॉडल 80 तरह की चीज़ें पहचानता है। पास से फ़ोटो लें या स्क्रीनशॉट के लिए पाठ पढ़ें चुनें।",
                  )}
                </p>
              )}
              {result.mode === "text" ? (
                <Reader owner={owner} text={result.text} h={h} play={play} />
              ) : (
                <Guide items={result.items} h={h} />
              )}
              <div className="row">
                <button
                  onClick={() => {
                    remember(
                      [
                        {
                          title:
                            title[result.mode] +
                            " · " +
                            new Date().toLocaleDateString(),
                          text: output(result, h),
                        },
                        ...notes,
                      ].slice(0, 30),
                    );
                    go("activity");
                  }}
                >
                  {t("Save text", "पाठ सहेजें")}
                </button>
                {result.mode === "text" && result.text && (
                  <>
                    <button
                      onClick={() => {
                        if (paused) window.speechSynthesis?.resume();
                        else window.speechSynthesis?.pause();
                        pause(!paused);
                      }}
                    >
                      {paused ? t("Resume", "जारी रखें") : t("Pause", "रोकें")}
                    </button>
                    <button
                      onClick={() =>
                        play(
                          result.text
                            .split(/[.!?।\n]+/)
                            .filter(Boolean)
                            .slice(0, 2)
                            .join(". "),
                        )
                      }
                    >
                      {t("Hear first two sentences", "पहले दो वाक्य सुनें")}
                    </button>
                    <label>
                      {t("Speed", "गति")} {rate}×
                      <input
                        type="range"
                        min=".6"
                        max="1.6"
                        step=".1"
                        value={rate}
                        onChange={(e) => speed(+e.target.value)}
                      />
                    </label>
                  </>
                )}
                <button
                  className="primary"
                  onClick={() =>
                    say(
                      output(result, h),
                      result.mode === "text" && result.text
                        ? /[\u0900-\u097f]/.test(result.text)
                        : h,
                      true,
                    )
                  }
                >
                  <Volume2 />
                  {t("Play again", "फिर सुनें")}
                </button>
                {result.mode === "text" && result.text && (
                  <button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(result.text);
                        notify(t("Copied", "कॉपी हुआ"));
                      } catch {
                        notify(
                          t(
                            "Select the text and copy manually.",
                            "पाठ चुनकर कॉपी करें।",
                          ),
                        );
                      }
                    }}
                  >
                    <Copy />
                    {t("Copy text", "कॉपी करें")}
                  </button>
                )}
                {result.mode === "scene" && (
                  <button
                    aria-pressed={!!compare}
                    onClick={() => {
                      baseline(compare ? null : result);
                      notify(
                        compare
                          ? t("Comparison cleared.", "तुलना हटी।")
                          : t(
                              "Scan another photo and ask Compare photos. Only detections stay in memory.",
                              "दूसरी फ़ोटो जाँचें और तुलना करें पूछें। केवल पहचान याद रहती है।",
                            ),
                      );
                    }}
                  >
                    {compare
                      ? t("Clear comparison", "तुलना हटाएँ")
                      : t("Use for comparison", "तुलना के लिए रखें")}
                  </button>
                )}
                <button onClick={() => go(screen)}>
                  <RotateCw />
                  {t("Another photo", "नई फ़ोटो")}
                </button>
              </div>
            </section>
            {ask}
            <button
              onClick={() => {
                save(null);
                baseline(null);
                go("home");
              }}
            >
              {t("Forget this scan", "परिणाम हटाएँ")}
            </button>
          </>
        ) : (
          <section className="panel">
            <p hidden={!o.instructions}>
              {t(
                "Use your camera or gallery. Keep the subject centered and avoid glare.",
                "कैमरे से एक फ़ोटो लें, गैलरी से चुनें या नमूना आज़माएँ।",
              )}
            </p>
            <div className="row">
              {[true, false].map((camera) => (
                <label key={String(camera)} className="picker">
                  <input
                    type="file"
                    disabled={busy}
                    accept="image/jpeg,image/png,image/webp"
                    capture={
                      camera ? (o.front ? "user" : "environment") : undefined
                    }
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) choose(f);
                      e.target.value = "";
                    }}
                  />
                  {camera ? (
                    <>
                      <Camera />
                      {t("Camera", "कैमरा")}
                    </>
                  ) : (
                    <>
                      <ImagePlus />
                      {t("Gallery", "गैलरी")}
                    </>
                  )}
                </label>
              ))}
              <button
                disabled={busy}
                onClick={() =>
                  choose(screen === "scene" ? "/scene.jpg" : "/label.png")
                }
              >
                <Images />
                {t("Try sample", "नमूना आज़माएँ")}
              </button>
            </div>
            {screen === "text" && (
              <DocumentInput h={h} busy={busy} read={documents} />
            )}
            {!busy && !file && (
              <Coach
                key={version}
                h={h}
                front={o.front}
                say={say}
                stop={stop}
                take={choose}
              />
            )}
            {url && (
              <Review
                key={url}
                src={url}
                h={h}
                busy={busy}
                apply={edit}
                pending={setPending}
              />
            )}
            {pending && (
              <p role="status">
                {t(
                  "Apply your crop or reset zoom to 1× before analyzing.",
                  "जाँच से पहले काटें या ज़ूम 1× करें।",
                )}
              </p>
            )}
            <fieldset disabled={busy} className="modes">
              <legend>{t("Where to analyze", "जाँच कहाँ करें")}</legend>
              <button
                aria-pressed={device}
                onClick={() => {
                  local(true);
                  setGemini(false);
                }}
              >
                {t("On device", "डिवाइस पर")}
              </button>
              <button
                aria-pressed={!device && !gemini}
                onClick={() => {
                  local(false);
                  setGemini(false);
                }}
              >
                {t("Sanjaya server", "संजय सर्वर")}
              </button>
              {cloud && (
                <button
                  aria-pressed={gemini}
                  onClick={() => {
                    if (!user) {
                      go("account");
                      return;
                    }
                    local(false);
                    setGemini(true);
                  }}
                >
                  {user
                    ? t("Gemini cloud", "Gemini क्लाउड")
                    : t("Sign in for Gemini", "Gemini के लिए साइन इन करें")}
                </button>
              )}
            </fieldset>
            {screen === "scene" && device && (
              <button
                className="wide"
                disabled={busy}
                aria-pressed={detailed}
                onClick={() => detail(!detailed)}
              >
                {detailed
                  ? t(
                      "Detailed scan on · larger model",
                      "विस्तृत जाँच चालू · बड़ा मॉडल",
                    )
                  : t(
                      "Use detailed scan for small objects",
                      "छोटी वस्तुओं के लिए विस्तृत जाँच",
                    )}
              </button>
            )}
            <p className="privacy">
              <ShieldCheck />
              {privacy}
            </p>
            {busy ? (
              <button onClick={interrupt} className="wide">
                <RotateCw className="spin" />
                {t("Cancel analysis", "जाँच रद्द करें")}
              </button>
            ) : (
              <button
                className="wide primary"
                disabled={!file || pending}
                onClick={analyze}
              >
                {t("Analyze photo", "फ़ोटो जाँचें")}
              </button>
            )}
          </section>
        )}
        <div role="status" className="status">
          {[status, voiceError].filter(Boolean).join(" ")}
        </div>
      </main>
      <footer>
        <div className="wrap bar">
          {!home && screen !== "live" && (
            <button
              className="navhome"
              aria-label={t("Go home", "होम पर जाएँ")}
              onClick={() => go("home")}
            >
              <Home />
            </button>
          )}
          <button onClick={stop}>
            <Square />
            {t("Stop speech", "आवाज़ रोकें")}
          </button>
          <Sos
            {...{ h, interrupt, say, stop }}
            contact={contact.trim() || "Asha"}
          />
          <small>
            {t(
              "For indoor use. No navigation or emergency dispatch.",
              "केवल अंदर। रास्ता या आपात सेवाएँ उपलब्ध नहीं हैं।",
            )}
          </small>
        </div>
      </footer>
    </>
  );
}

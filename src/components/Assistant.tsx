"use client";
import { PageIntro, Learning } from "./Learning";
import Image from "next/image";
import { Workspace, Privacy } from "./Workspace";
import { useMotion } from "./useMotion";
import {
  MicButton,
  MicContext,
  VoiceControlButton,
  useMicrophone,
} from "./Microphone";
import {
  destinations,
  controlsForPage,
  contextualTool,
  normalize,
  isCommand,
  type Command,
  type Destination,
} from "../services/commands";
import { recognizeCommand, recognizeControl } from "../services/intent-model";
import VoiceSettings from "./VoiceSettings";
import { Information } from "./Information";
import { Reader, Guide } from "./Reader";
import { Offline } from "./Offline";
import Coach from "./Coach";
import { DocumentInput } from "./DocumentInput";
import {
  useCallback,
  useState,
  useEffect,
  useRef,
  useEffectEvent,
} from "react";
import {
  ArrowLeft,
  Camera,
  ChevronRight,
  Copy,
  ImagePlus,
  Languages,
  MessagesSquare,
  Settings,
  ShieldCheck,
  Square,
  Volume2,
  VolumeX,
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

import Sos from "./Sos";
import Voice from "./Voice";
type Mode = "scene" | "text";
type Screen = Page;
// Mention recognizable sharp objects first. A single image cannot establish
// safe passage, distance, or the absence of other hazards.
const priority = (name: string) =>
  /^(knife|scissors)$/.test(name) ? 2 : Number(name === "person");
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
export default function Assistant({
  cloud,
  intentAvailable,
}: {
  cloud: boolean;
  intentAvailable: "cloudflare" | "anthropic" | null;
}) {
  const consentUntil = useRef(0);
  const proposed = useRef<{
    tool: string;
    screen: Screen;
    until: number;
  } | null>(null);
  const intent = useRef<AbortController | null>(null);
  const abortRequest = useCallback(() => {
    intent.current?.abort();
    intent.current = null;
  }, []);
  const cancelIntent = useCallback(() => {
    consentUntil.current = 0;
    proposed.current = null;
    abortRequest();
  }, [abortRequest]);
  const [detailed, detail] = useState(false);
  const [pending, setPending] = useState(false);
  const [localOnly, setLocalOnly] = useState(false);
  const [user, setUser] = useState<Profile | null>(null),
    [rate, speed] = useState(1),
    [device, local] = useState(true),
    [gemini, setGemini] = useState(false),
    [first, welcome] = useState(false);
  const [h, language] = useState(false),
    [auto, audio] = useState(true),
    [ready, init] = useState(false),
    [screen, show] = useState<Screen>("home"),
    [file, setFile] = useState<Blob | null>(null),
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
  const last = useRef(""),
    lastHi = useRef(false);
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
  function update(next: Profile | null) {
    setUser(next);
    if ((next?.id || "guest") !== owner) loadOwner(next);
  }
  function loadOwner(next: Profile | null) {
    const owner = next?.id || "guest";
    const storageKey = "sj-memory-" + owner;
    try {
      const v = {
        ...defaults,
        ...next?.prefs?.options,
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
  }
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
      : t("Hear what’s in view.", "जो सामने है, उसे सुनें।"),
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
    allowAI(false);
    cancelIntent();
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
          "Start voice control once, then speak after each tone; listening resumes after responses. Say “stop listening” to end the session. For one command only, tap Talk. Try “start live”, “stop camera”, “describe”, “read text”, “go back”, “repeat”, “slower” or “Hindi”. Say “open read text” to choose a photo instead of capturing one. Tap Talk again to interrupt. Your browser may send audio to its speech service.",
          "आवाज़ से नियंत्रण एक बार शुरू करें, फिर हर संकेत के बाद बोलें। जवाब के बाद फिर सुनेंगे। बंद करने के लिए “सुनना बंद करो” कहें। एक आदेश के लिए बोलें दबाएँ। जैसे “लाइव शुरू करें”, “कैमरा रोकें”, “आसपास बताओ”, “पाठ पढ़ें”, “वापस”, “दोहराओ”, “धीरे बोलो” या “अंग्रेज़ी”। फ़ोटो चुनने के लिए “पाठ पढ़ें खोलें” कहें। बोलना रोकने के लिए फिर दबाएँ। ब्राउज़र आवाज़ अपनी सेवा को भेज सकता है।",
        )}
      </p>
      <p>
        {t(
          "SOS demo lets you practice asking for help. Location is optional and stays on this screen. No message is sent.",
          "एसओएस डेमो में सहायता माँगने का अभ्यास करें। स्थान वैकल्पिक है और यहीं रहता है। कोई संदेश नहीं भेजा जाता।",
        )}
      </p>
    </>
  );
  const hydrate = useEffectEvent(() => {
    loadOwner(null);
    try {
      language(localStorage.lang === "hi");
      audio(localStorage.auto !== "off");
      setLocalOnly(localStorage.getItem("sanjaya-local-mic") === "true");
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
  });
  useEffect(() => {
    const frame = requestAnimationFrame(() => hydrate());
    const footer = document.querySelector("footer");
    const observer = new ResizeObserver(([entry]) => {
      document.documentElement.style.setProperty(
        "--bottom",
        entry.target.getBoundingClientRect().height + 34 + "px",
      );
    });
    if (footer) observer.observe(footer);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.speechSynthesis?.cancel();
    };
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
  function select(blob: Blob | null) {
    setFile(blob);
    preview(blob ? URL.createObjectURL(blob) : "");
  }
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  const mic = useMicrophone(
    h,
    () => {
      abortRequest();
      stop();
      setFeedback("");
    },
    report,
    handleSpeech,
    localOnly,
    () => !busy && !intent.current,
    cancelIntent,
  );
  function stop() {
    pause(false);
    speech.current++;
    window.speechSynthesis?.cancel();
    warn("");
  }
  function say(text: string, hi = h, manual = false, atRate = rate) {
    if (mic.recognition.current) {
      if (!mic.session) return;
      // Pause listening during app speech so it cannot hear itself.
      mic.cancel();
    }
    lastHi.current = hi;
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
        ) ||
        (!localOnly
          ? voices.find((v) => v.lang.startsWith(hi ? "hi" : "en"))
          : undefined);
    if (localOnly && !voice) {
      warn(
        t(
          "No local speech voice available. Read the text or use a screen reader.",
          "डिवाइस पर बोलने की आवाज़ उपलब्ध नहीं है। पाठ पढ़ें या स्क्रीन रीडर चुनें।",
        ),
      );
      return;
    }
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
    u.rate = atRate;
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
    mic.cancel();
    cancelIntent();
    setLaunch(false);
    setFeedback("");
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
  function go(s: Screen, push = true, back = false, voiceNavigation = false) {
    if (s === "sos") return sosButton.current?.click();
    interrupt();
    select(null);
    notify("");
    if (s === "logout") {
      mic.endSession();
      account("logout")
        .then(() => {
          profile(null);
          go("home");
        })
        .catch(() => notify(t("Sign out failed", "साइन आउट विफल")));
      return;
    }
    if (screen !== s && !back) {
      if (!push && historyStack.current.at(-1) === s)
        historyStack.current.pop();
      else historyStack.current = [...historyStack.current.slice(-7), screen];
    }
    if (push && location.hash !== "#" + s) history.pushState(null, "", "#" + s);
    show(s);
    if (o.prompt && !voiceNavigation) say(title[s]);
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
  async function choose(source: File | string, quick = false) {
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
        if (quick) await analyze(image);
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
  async function analyze(fileOverride?: Blob) {
    const image = fileOverride ?? file;
    const useDevice = !!fileOverride || device;
    if (!image || busy || pending) return;
    if (!useDevice && image.size > 4000000) {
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
      image,
      image.type === "image/png" ? "image.png" : "image.jpg",
    );
    data.set("mode", screen);
    loading(true);
    notify(t("Analyzing photo…", "फ़ोटो की जाँच हो रही है…"));
    if (fileOverride) say(t("Analyzing photo.", "फ़ोटो की जाँच हो रही है।"));
    const timer = setTimeout(
      () => controller.abort(),
      useDevice ? 120000 : 40000,
    );
    try {
      let r: Result;
      if (useDevice) {
        const { onDevice } = await import("../services/private");
        r = await onDevice(image, screen as Mode, controller.signal, detailed);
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
        ((o.brief || fileOverride) && r.mode === "scene" && r.items.length
          ? [...r.items]
              .sort((a, b) => priority(b.name) - priority(a.name))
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
  const [useAI, allowAI] = useState(false);
  const providerName =
    intentAvailable === "cloudflare" ? "Cloudflare Workers AI" : "Anthropic";
  const onlinePrompt = t(
    `For this session, send unmatched voice command text, page name, available action names and language to Sanjaya and ${providerName}. Leave out private details. This request includes no audio or photos.`,
    `इस सत्र में अनजान आदेश का पाठ, पेज, उपलब्ध क्रियाओं के नाम और भाषा संजय और ${providerName} को भेजें। निजी जानकारी न बोलें। इस अनुरोध में रिकॉर्डिंग और फ़ोटो नहीं हैं।`,
  );
  function setOnline(enabled: boolean) {
    cancelIntent();
    allowAI(enabled);
    report(
      enabled
        ? t("Online commands enabled.", "ऑनलाइन आदेश चालू हैं।")
        : t("Online commands off.", "ऑनलाइन आदेश बंद हैं।"),
    );
  }
  function changeLocalOnly(next: boolean) {
    mic.endSession();
    cancelIntent();
    stop();
    setLocalOnly(next);
    if (next) allowAI(false);
    try {
      localStorage.setItem("sanjaya-local-mic", String(next));
    } catch {}
  }
  const [launch, setLaunch] = useState(false);
  const sosButton = useRef<HTMLButtonElement>(null);
  const historyStack = useRef<Page[]>([]);
  const [feedback, setFeedback] = useState("");
  function report(message: string, hi = h) {
    setFeedback(message);
    say(message, hi);
  }
  useEffect(() => {
    function hide() {
      if (document.hidden) cancelIntent();
    }
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", cancelIntent);
    return () => {
      cancelIntent();
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", cancelIntent);
    };
  }, [cancelIntent]);
  function navigate(page: Page, launchCamera = false, back = false) {
    go(page, true, back, true);
    setLaunch(launchCamera);
    if (page === "home") {
      main.current?.focus();
      window.scrollTo(0, 0);
      return report(
        screen === "home"
          ? t(
              "You’re already on Home. Say help for commands.",
              "आप पहले से होम पर हैं। आदेशों के लिए सहायता कहें।",
            )
          : t(
              "Home. Say read text, describe or help.",
              "होम। पाठ पढ़ें, आसपास बताओ या सहायता कहें।",
            ),
      );
    }
    const message =
      page === "text"
        ? t(
            "Read text. Point the camera at the label.",
            "पाठ पढ़ें। कैमरा लेबल की ओर रखें।",
          )
        : page === "scene"
          ? t(
              "Describe surroundings. Hold still.",
              "आसपास का वर्णन। कैमरा स्थिर रखें।",
            )
          : title[page];
    report(message);
  }
  function adjustRate(delta: number) {
    const next = Math.min(
      1.6,
      Math.max(0.6, Math.round((rate + delta) * 10) / 10),
    );
    apply({ lang: h ? "hi" : "en", auto, rate: next });
    const message = t("Speech speed ", "आवाज़ की गति ") + next + "×";
    setFeedback(message);
    say(
      last.current || message,
      last.current ? lastHi.current : h,
      false,
      next,
    );
  }
  function switchLanguage(hi: boolean) {
    interrupt();
    apply({ lang: hi ? "hi" : "en", auto, rate });
    report(hi ? "भाषा हिंदी है।" : "Language set to English.", hi);
  }
  const clarify = () =>
    report(
      t(
        "I could not identify one command. Try read text, describe, start live or help.",
        "एक आदेश समझ नहीं आया। पाठ पढ़ें, आसपास बताओ, लाइव शुरू करें या सहायता कहें।",
      ),
    );
  const actions: Record<Exclude<Command, Destination>, () => void> = {
    startLive: () => navigate("live", true),
    stopLive: () => {
      interrupt();
      report(t("Camera stopped.", "कैमरा बंद है।"));
    },
    describe: () => navigate("scene", true),
    readText: () => navigate("text", true),
    sos: () => go("sos"),
    back: () => navigate(historyStack.current.pop() || "home", false, true),
    stop: () => {
      stop();
      setFeedback(t("Speech stopped.", "आवाज़ रुकी।"));
    },
    cancel: () => {
      interrupt();
      report(t("Canceled.", "रद्द हुआ।"));
    },
    repeat: () => {
      if (last.current) report(last.current, lastHi.current);
      else if (result) report(output(result, h));
      else report(title[screen]);
    },
    slower: () => adjustRate(-0.2),
    faster: () => adjustRate(0.2),
    hindi: () => switchLanguage(true),
    english: () => switchLanguage(false),
    help: () => {
      go("guide", true, false, true);
      report(
        t(
          "Help. Say keep listening for longer pauses, enable online commands for optional AI, start live, stop camera, read text, describe, settings, repeat, slower, go back, or SOS demo. Say stop listening to end voice control.",
          "सहायता। सुनते रहो, ऑनलाइन आदेश चालू करो, लाइव शुरू करें, कैमरा रोकें, पाठ पढ़ें, आसपास बताओ, सेटिंग्स, दोहराओ, धीरे बोलो, वापस या एसओएस डेमो कहें। आवाज़ से नियंत्रण बंद करने के लिए सुनना बंद करो कहें।",
        ),
      );
    },
    clarify,
  };
  function run(command: Command) {
    if (destinations.includes(command as Destination))
      navigate(command as Destination);
    else actions[command as keyof typeof actions]();
  }
  function findControl(control: string) {
    return Array.from(
      main.current?.querySelectorAll<HTMLElement>("[data-voice]") || [],
    ).find(
      (el) =>
        el.dataset.voice === control &&
        el.getClientRects().length &&
        (!el.checkVisibility || el.checkVisibility()) &&
        !el.matches(":disabled,[aria-disabled=true]"),
    );
  }
  function activateControl(control: string) {
    const target = findControl(control);
    if (!target || document.querySelector("dialog[open]")) return false;
    report(target.innerText.trim());
    target.click();
    return true;
  }
  function cloudLabel(tool: string): string | undefined {
    if (tool.startsWith("control:")) {
      const control = controlsForPage(screen).find(
        (c) => contextualTool(c) === tool,
      );
      return control ? findControl(control)?.innerText.trim() : undefined;
    }
    if (!isCommand(tool) || tool === "clarify") return;
    if (destinations.includes(tool as Destination))
      return pages[tool as Destination][h ? 1 : 0];
    const names: Record<Exclude<Command, Destination>, string> = {
      startLive: t("start live camera", "लाइव कैमरा शुरू करें"),
      stopLive: t("stop camera", "कैमरा बंद करें"),
      describe: t("capture a scene", "आसपास की फ़ोटो लें"),
      readText: t("capture text with camera", "कैमरे से पाठ पढ़ें"),
      sos: t("open SOS demo", "एसओएस डेमो खोलें"),
      back: t("go back", "वापस जाएँ"),
      stop: t("stop speech", "आवाज़ बंद करें"),
      cancel: t("cancel analysis", "जाँच रद्द करें"),
      repeat: t("repeat", "दोहराएँ"),
      slower: t("speak slower", "धीरे बोलें"),
      faster: t("speak faster", "तेज़ बोलें"),
      hindi: t("switch to Hindi", "हिंदी चुनें"),
      english: t("switch to English", "अंग्रेज़ी चुनें"),
      help: t("open help", "सहायता खोलें"),
      clarify: "",
    };
    return names[tool as Exclude<Command, Destination>];
  }
  async function handleSpeech(input: string) {
    if (document.querySelector("dialog[open]")) return;
    abortRequest();
    const words = normalize(input);
    const suggestion = proposed.current;
    proposed.current = null;
    if (/^(confirm command|आदेश चलाओ|आदेश की पुष्टि करो)$/.test(words)) {
      if (
        !suggestion ||
        suggestion.screen !== screen ||
        suggestion.until < Date.now() ||
        !useAI ||
        localOnly ||
        !cloudLabel(suggestion.tool)
      )
        return report(
          t(
            "No AI command waiting for confirmation.",
            "पुष्टि के लिए कोई AI आदेश नहीं है।",
          ),
        );
      if (isCommand(suggestion.tool)) return run(suggestion.tool);
      const control = controlsForPage(screen).find(
        (c) => contextualTool(c) === suggestion.tool,
      );
      if (!control || !activateControl(control)) clarify();
      return;
    }
    if (suggestion && /^(cancel|रद्द करें|रद्द करो)$/.test(words))
      return report(t("AI command canceled.", "AI आदेश रद्द हुआ।"));
    const consentPending = Date.now() < consentUntil.current;
    consentUntil.current = 0;
    if (
      /^(disable online commands|online commands off|ऑनलाइन आदेश बंद करो)$/.test(
        words,
      )
    )
      return setOnline(false);
    if (
      /^(enable online commands|online commands on|ऑनलाइन आदेश चालू करो)$/.test(
        words,
      )
    ) {
      if (!intentAvailable || localOnly)
        return report(
          t(
            "Online commands unavailable. Local commands still work.",
            "ऑनलाइन आदेश उपलब्ध नहीं हैं। स्थानीय आदेश चलेंगे।",
          ),
        );
      consentUntil.current = Date.now() + 45000;
      return report(
        onlinePrompt +
          " " +
          t(
            "Say allow online commands or cancel.",
            "ऑनलाइन आदेश स्वीकार या रद्द करें बोलें।",
          ),
      );
    }
    if (/^(allow online commands|ऑनलाइन आदेश स्वीकार)$/.test(words)) {
      if (consentPending && intentAvailable && !localOnly)
        return setOnline(true);
      return report(
        t("Say enable online commands first.", "पहले ऑनलाइन आदेश चालू करो बोलें।"),
      );
    }

    const control = recognizeControl(input);
    if (control && activateControl(control)) return;
    if (/^(read (it )?again|फिर से पढ़ें)$/.test(normalize(input)) && result)
      return report(
        output(result, h),
        result.mode === "text" ? /[\u0900-\u097f]/.test(result.text) : h,
      );
    const local = recognizeCommand(input, pages);
    if (local) return run(local);
    if (control) return clarify();
    if (
      localOnly ||
      !intentAvailable ||
      !useAI ||
      !navigator.onLine ||
      input.length > 240
    )
      return clarify();
    const availableControls = controlsForPage(screen).filter(findControl);
    const job = (intent.current = new AbortController());
    setFeedback(t("Understanding…", "समझ रहे हैं…"));
    try {
      const response = await fetch("/api/intent", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-intent-consent": intentAvailable,
        },
        body: JSON.stringify({
          transcript: input,
          currentPage: screen,
          lang: h ? "hi" : "en",
          ...(availableControls.length ? { availableControls } : {}),
        }),
        signal: AbortSignal.any([job.signal, AbortSignal.timeout(6500)]),
      });
      const tool = response.ok && (await response.json()).tool;
      if (!job.signal.aborted && !document.querySelector("dialog[open]")) {
        const label =
          typeof tool === "string" &&
          (isCommand(tool) ||
            availableControls.some((c) => contextualTool(c) === tool))
            ? cloudLabel(tool)
            : undefined;
        if (!label) return clarify();
        proposed.current = { tool, screen, until: Date.now() + 45000 };
        report(
          t(
            `AI suggests: ${label}. Say confirm command or cancel.`,
            `AI का सुझाव: ${label}। आदेश चलाओ या रद्द करें बोलें।`,
          ),
        );
      }
    } catch {
      if (!job.signal.aborted) clarify();
    } finally {
      if (intent.current === job) intent.current = null;
    }
  }
  const speechToggle = (
    <button data-voice="speech" aria-pressed={auto} onClick={toggle}>
      {auto ? <Volume2 /> : <VolumeX />}
      {auto ? t("Speech on", "आवाज़ चालू") : t("Speech off", "आवाज़ बंद")}
    </button>
  );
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
  const home = screen === "home";
  useMotion(
    main,
    screen + (result ? "-result" : file ? "-preview" : "") + ready,
    o.motion || !ready,
  );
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
    <MicContext.Provider value={mic}>
      <a
        href="#workspace"
        className="skip"
        onClick={(e) => {
          e.preventDefault();
          main.current?.focus();
        }}
      >
        {t("Skip to content", "मुख्य भाग पर जाएँ")}
      </a>
      <header>
        <div className="wrap bar">
          <Nav {...nav} drawer />
          <button
            className="brand"
            aria-label={t("Sanjaya home", "Sanjaya होम")}
            onClick={() => go("home")}
          >
            <Image
              src="/sanjaya.svg"
              width={42}
              height={42}
              alt=""
              unoptimized
            />
            Sanjaya
          </button>
          <Nav {...nav} />
          <button
            className="language"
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
          <button
            aria-label={title.settings}
            className="preferences"
            onClick={() => go("settings")}
          >
            <Settings />
          </button>
        </div>
      </header>
      <main
        id="workspace"
        data-view={screen}
        className="wrap"
        tabIndex={-1}
        ref={main}
        aria-labelledby="title"
      >
        <VoiceControlButton />
        {!home && screen !== "guide" && (
          <button className="back" onClick={() => go("home")}>
            <ArrowLeft />
            {t("Home", "होम")}
          </button>
        )}
        <div className={home || screen === "guide" ? "hero" : "heading"}>
          {screen === "guide" && (
            <span className="eyebrow">
              {t("Your visual assistant", "आपका दृश्य सहायक")}
            </span>
          )}
          <div className="pageTitle">
            <h1 id="title">{title[screen]}</h1>
            <PageIntro h={h} screen={screen} />
          </div>
          {home && (
            <button
              data-voice="speech"
              className="glass"
              aria-pressed={auto}
              onClick={toggle}
            >
              {auto ? <Volume2 /> : <VolumeX />}
              {auto ? t("Speech on", "आवाज़ चालू") : t("Speech off", "आवाज़ बंद")}
            </button>
          )}
        </div>
        {home ? (
          <>
            <Workspace
              h={h}
              go={go}
              voice={o.interaction === "voice"}
              result={!!result}
            />
            <div className="row shortcuts pinned">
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
            <div className="row shortcuts">
              <button className="pocket" onClick={() => go("tools")}>
                <ScanBarcode />
                {title.tools}
              </button>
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
              <Privacy h={h} />
            </div>
            {first && (
              <div className="intro">
                <span>
                  {t(
                    "Photos stay on your device by default. Talk may send audio to your browser’s speech service.",
                    "फ़ोटो डिफ़ॉल्ट रूप से यहीं रहती हैं। ब्राउज़र आवाज़ ऑनलाइन भेज सकता है।",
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
            <Learning h={h} go={go} />
          </>
        ) : screen === "live" ? (
          <>
            <Live
              launch={launch}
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
          <Memory
            scan={() => go("text")}
            key={owner}
            {...{ notes, h, play }}
            set={remember}
          />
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
                <VoiceSettings
                  key={h ? "hi" : "en"}
                  h={h}
                  localOnly={localOnly}
                  setLocalOnly={changeLocalOnly}
                />
                {intentAvailable && !localOnly && (
                  <section className="panel">
                    <h2>{t("Voice commands", "आवाज़ से नियंत्रण")}</h2>
                    <p>{onlinePrompt}</p>
                    <button
                      aria-pressed={useAI}
                      onClick={() => {
                        setOnline(!useAI);
                      }}
                    >
                      {t("Free-form AI commands", "AI से आदेश समझें")}
                    </button>
                  </section>
                )}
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
            {!result && (
              <div className="photoStart">
                <p>
                  {t(
                    "Start with a photo to ask about objects and their positions.",
                    "वस्तुओं और उनकी जगह के बारे में पूछने के लिए फ़ोटो चुनें।",
                  )}
                </p>
                <button className="primary" onClick={() => go("scene")}>
                  <Camera />
                  {t("Choose or take a photo", "फ़ोटो चुनें या खींचें")}
                </button>
              </div>
            )}
            <Voice
              compare={compare}
              key={version}
              {...{ h, result, say, stop }}
              run={run}
              runVoiceCommand={handleSpeech}
              clearCommand={cancelIntent}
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
                <Reader
                  key={owner + ":" + result.text}
                  owner={owner}
                  text={result.text}
                  h={h}
                  play={play}
                />
              ) : (
                <Guide items={result.items} h={h} />
              )}
              <div className="row">
                <button
                  data-voice="saveResult"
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
                      data-voice="firstSentences"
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
                <button data-voice="anotherPhoto" onClick={() => go(screen)}>
                  <RotateCw />
                  {t("Another photo", "नई फ़ोटो")}
                </button>
              </div>
            </section>
            <button className="ask primary" onClick={() => go("voice")}>
              <MessagesSquare />
              {t("Ask about a photo", "फ़ोटो के बारे में पूछें")}
            </button>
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
                "Allow camera access when prompted, or choose a photo. Try the sample first if you’d rather keep your camera off.",
                "पूछे जाने पर कैमरे की अनुमति दें या फ़ोटो चुनें। कैमरा खोले बिना आज़माने के लिए नमूना चुनें।",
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
                data-voice="sample"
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
                quick={launch}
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
                data-voice="analyze"
                onClick={() => analyze()}
              >
                {t("Analyze photo", "फ़ोटो जाँचें")}
              </button>
            )}
          </section>
        )}
        <div
          className={feedback ? "announcement status" : "announcement"}
          aria-live={
            o.reader || !auto || voiceError || (!feedback && !o.prompt)
              ? "polite"
              : "off"
          }
          aria-atomic="true"
        >
          {feedback || (ready && title[screen])}
        </div>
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
          <button
            onClick={() => {
              mic.cancel();
              cancelIntent();
              stop();
              setFeedback("");
            }}
          >
            <Square />
            {t("Stop speech", "आवाज़ रोकें")}
          </button>
          <MicButton />
          <Sos
            buttonRef={sosButton}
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
    </MicContext.Provider>
  );
}

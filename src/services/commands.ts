import type { Page } from "../components/pages";

// Server and client share the same allowlist. No confirmation, sign-out,
// location permission, upload, or arbitrary button press is an AI action.
export const destinations = [
  "home",
  "discover",
  "assist",
  "activity",
  "account",
  "live",
  "scene",
  "objects",
  "text",
  "voice",
  "tools",
  "settings",
  "setup",
  "guide",
  "about",
  "contact",
  "privacy",
  "terms",
] as const satisfies readonly Page[];
export type Destination = (typeof destinations)[number];

const aliases = {
  startLive: [
    "start live",
    "लाइव चालू करो",
    "लाइव शुरू करो",
    "स्टार्ट लाइव",
    "start live detection",
    "start camera",
    "लाइव शुरू करें",
    "लाइव पहचान शुरू करें",
    "कैमरा शुरू करें",
    "live chalu karo",
  ],
  stopLive: [
    "stop camera",
    "stop live",
    "लाइव बंद करो",
    "स्टॉप कैमरा",
    "stop live detection",
    "कैमरा रोकें",
    "लाइव रोकें",
    "live band karo",
    "कैमरा बंद करो",
  ],
  describe: [
    "describe",
    "describe surroundings",
    "describe my surroundings",
    "describe this",
    "describe scene",
    "what is around me",
    "what’s around me",
    "describe the scene",
    "what is in front of me",
    "whats in front of me",
    "what's in front of me",
    "kya mere saamne kuch hai",
    "kya mere samne kuch hai",
    "mere samne kya hai",
    "मेरे आसपास क्या है",
    "मेरे सामने क्या है",
    "क्या मेरे सामने कुछ है",
    "आसपास का वर्णन",
    "आसपास बताओ",
  ],
  readText: [
    "read",
    "read text",
    "read this text",
    "read this page",
    "read a label",
    "read the text",
    "read this",
    "read this label",
    "read the label",
    "पाठ पढ़ें",
    "पाठ पढ़े",
    "पाठ पढ़ो",
    "टेक्स्ट पढ़ो",
    "रीड टेक्स्ट",
    "यह लेबल पढ़ें",
    "पढ़ो",
    "इसे पढ़ो",
    "ise padho",
    "text padho",
  ],
  repeat: [
    "repeat",
    "repeat that",
    "again",
    "play again",
    "read again",
    "read it again",
    "दोहराओ",
    "दोबारा बोलो",
    "रिपीट",
    "दोहराएँ",
    "फिर सुनें",
    "फिर से पढ़ें",
    "dobara bolo",
  ],
  slower: [
    "slower",
    "speak slower",
    "slow down",
    "धीरे",
    "धीरे बोलो",
    "धीरे बोलें",
    "dheere bolo",
  ],
  faster: ["faster", "speak faster", "तेज़ बोलें", "तेज बोलो"],
  stop: ["stop", "stop speech", "quiet", "रुको", "रुकें", "चुप", "आवाज़ रोकें", "ruko"],
  back: [
    "go back",
    "गो बैक",
    "वापस जाएं",
    "back",
    "previous screen",
    "वापस",
    "वापस जाओ",
    "पीछे",
    "wapas",
  ],
  hindi: [
    "hindi",
    "switch to hindi",
    "speak hindi",
    "change language to hindi",
    "हिंदी",
    "हिन्दी",
    "हिंदी में बोलो",
  ],
  english: [
    "english",
    "switch to english",
    "speak english",
    "change language to english",
    "अंग्रेज़ी",
    "अंग्रेजी",
    "इंग्लिश",
    "अंग्रेजी में बोलो",
  ],
  sos: [
    "sos",
    "s o s",
    "demo sos",
    "sos demo",
    "एसओएस डेमो",
    "emergency sos",
    "emergency assistance",
    "एस ओ एस",
    "डेमो sos",
    "आपात सहायता",
    "मदद",
  ],
  help: [
    "help",
    "commands",
    "voice commands",
    "what can i say",
    "हेल्प",
    "what can i do",
    "available commands",
    "मदद करें",
    "सहायता",
    "कमांड",
  ],
  cancel: ["cancel", "cancel analysis", "रद्द करें", "रद्द करो"],
  clarify: [],
} as const;
export type Command = keyof typeof aliases | Destination;
export const commands = [...destinations, ...Object.keys(aliases)] as Command[];
export function isCommand(value: unknown): value is Command {
  return typeof value === "string" && commands.includes(value as Command);
}

const names: Partial<Record<Destination, string[]>> = {
  live: ["camera", "लाइव"],
  text: ["reader", "document", "pdf", "read", "पाठ"],
  scene: ["photo", "फ़ोटो", "describe"],
  guide: ["help", "guide"],
  voice: ["ask sanjaya", "ask sanjay", "संजय से पूछें"],
  account: ["खाता", "account"],
  activity: ["saved notes", "recent", "सहेजा पाठ"],
  settings: ["सेटिंग", "सेटिंग्स", "सेटिंग खोलो", "सेटिंग्स खोलो"],
  setup: ["personalize", "सेटअप"],
  tools: ["scan code"],
  home: [
    "home page",
    "home screen",
    "homepage",
    "main menu",
    "main screen",
    "होम पेज",
    "होम स्क्रीन",
    "होमपेज",
    "मुख्य पृष्ठ",
    "घर",
  ],
};
export function normalize(input: string) {
  return input
    .toLowerCase()
    .normalize("NFC")
    .replace(/’/g, "'")
    .replace(/[.,!?।]+/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .replace(/^(?:hey sanjaya |sanjaya |please |कृपया )+/, "")
    .replace(/ please$/, "");
}
// Keep navigation variants separate from SOS confirmation parsing.
export function commandPhrase(input: string) {
  return normalize(input)
    .replace(/^(?:(?:hey |ok )?sanjay(?:a)? |(?:अरे |हे )?संजय(?:ा)? )/, "")
    .replace(/^(?:please |कृपया )/, "");
}

export function localCommand(
  input: string,
  pages: Record<Destination, readonly [string, string, unknown]>,
): Command | undefined {
  const phrase = commandPhrase(input);
  for (const [key, variants] of Object.entries(aliases))
    if (variants.some((v) => normalize(v) === phrase)) return key as Command;
  // Match the whole utterance. Never infer navigation from a word inside a question.
  if (
    /^(?:(?:go back|go|back|return|take me back|take me|bring me|navigate)(?: to)? (?:the )?)?(?:home|homepage|home page|home screen|main menu|main screen)$/.test(
      phrase,
    ) ||
    /^(?:home|होम|घर)(?: पेज| स्क्रीन| page| screen)?(?: पर| पे| pe| par)?(?: वापस| wapas)? (?:जाओ|जाना|जाएं|जाएँ|चलो|ले चलो|ले जाओ|jao|chalo|le jao|kholo)$/.test(
      phrase,
    )
  )
    return "home";
  const target = phrase
    .replace(/^(open|show|go to|take me to) /, "")
    .replace(/ (खोलें|खोलो|kholo)$/, "");
  if (aliases.sos.some((v) => normalize(v) === target)) return "sos";
  return destinations.find((page) =>
    [page, pages[page][0], pages[page][1], ...(names[page] || [])].some(
      (v) => normalize(v) === target,
    ),
  );
}

// Only controls explicitly marked by the screen are reachable by exact speech.
// Never match arbitrary button text, scan output, or model-provided selectors.
const controls = {
  saveResult: [
    "save text",
    "सेव टेक्स्ट",
    "पाठ सेव करो",
    "save result",
    "save this",
    "पाठ सहेजें",
    "परिणाम सहेजें",
  ],
  firstSentences: [
    "hear first two sentences",
    "read first two sentences",
    "पहले दो वाक्य सुनें",
  ],
  anotherPhoto: [
    "another photo",
    "new photo",
    "take another photo",
    "नई फ़ोटो",
    "फिर फ़ोटो लो",
  ],
  sample: [
    "try sample",
    "sample",
    "use the built-in example image",
    "load the sample image",
    "use the sample label",
    "नमूना आज़माएँ",
    "नमूना",
    "नमूना दिखाओ",
  ],
  analyze: ["analyze", "analyze photo", "analyse photo", "जाँचें", "फ़ोटो जाँचें"],
  guided: ["guided camera", "कैमरा मार्गदर्शन"],
  capture: ["capture", "capture now", "take photo", "फ़ोटो लें"],
  endCamera: [
    "stop camera",
    "stop live",
    "लाइव बंद करो",
    "स्टॉप कैमरा",
    "stop live detection",
    "कैमरा रोकें",
    "लाइव रोकें",
  ],
  people: ["people only", "केवल लोग"],
  flip: ["switch camera", "flip camera", "कैमरा बदलें"],
  code: ["scan code", "कोड पढ़ें"],
  color: ["center color", "centre colour", "बीच का रंग"],
  toolRead: ["read text", "पाठ पढ़ें"],
  contrast: ["high contrast", "अधिक कंट्रास्ट"],
  next: ["next", "आगे", "अगला"],
  previous: ["previous", "पिछला", "पीछे"],
  section: ["read section", "भाग सुनें"],
  sections: ["read in sections", "भागों में पढ़ें"],
  finish: ["finish setup", "पूरा करें"],
  playNote: ["read note", "play note", "नोट पढ़ें"],
  reader: ["screen reader mode", "स्क्रीन रीडर"],
  speech: ["toggle speech", "आवाज़ बदलें"],
};
export function localControl(input: string) {
  const phrase = commandPhrase(input);
  return Object.entries(controls).find(([, variants]) =>
    variants.some((v) => normalize(v) === phrase),
  )?.[0];
}

// Only low-impact, screen-specific controls may be selected by a model.
// Account, privacy, permission, SOS confirmation and destructive controls stay local.
export const contextualControls = [
  "sample",
  "analyze",
  "anotherPhoto",
  "saveResult",
  "firstSentences",
  "guided",
  "capture",
  "endCamera",
  "flip",
  "people",
  "sections",
  "section",
  "next",
  "previous",
] as const;
export type ContextualControl = (typeof contextualControls)[number];
const perPage: Partial<Record<Destination, readonly ContextualControl[]>> = {
  text: [
    "sample",
    "analyze",
    "anotherPhoto",
    "saveResult",
    "firstSentences",
    "guided",
    "capture",
    "endCamera",
    "sections",
    "section",
    "next",
    "previous",
  ],
  scene: [
    "sample",
    "analyze",
    "anotherPhoto",
    "guided",
    "capture",
    "endCamera",
  ],
  live: ["endCamera", "flip", "people"],
};
export function controlsForPage(page: string): readonly ContextualControl[] {
  return Object.hasOwn(perPage, page) ? perPage[page as Destination] || [] : [];
}
export function contextualTool(control: ContextualControl) {
  return `control:${control}` as const;
}

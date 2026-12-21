import {
  localCommand,
  localControl,
  normalize,
  type Command,
} from "./commands";

type Pages = Parameters<typeof localCommand>[1];

// Labeled training examples for a tiny nearest-neighbor intent classifier.
// The corpus and inference algorithm are shipped with the app (no remote
// model, learned personal data, API call, or additional download).
const examples: Partial<Record<Command, string[]>> = {
  describe: [
    "what can you see ahead of me",
    "tell me what is in front of me",
    "what objects are around me",
    "tell me what is around me",
    "look around me",
    "describe the things nearby",
    "check my surroundings",
    "recognize my surroundings",
    "tell me what objects are nearby",
    "what do you see in front of me",
    "scan the room around me",
    "मेरे सामने क्या दिख रहा है",
    "मेरे आसपास क्या क्या है",
    "आसपास की चीजें बताओ",
    "मेरे आगे क्या है",
    "क्या आप मेरे सामने की चीजें बता सकते हैं",
    "आस पास क्या दिख रहा है",
    "कमरे में क्या दिख रहा है",
    "सामने क्या दिखता है",
    "mere aas paas kya dikh raha hai",
    "mere saamne kya dikh raha hai",
    "mere aage kya hai",
    "aas paas ki cheeze batao",
    "room mein kya hai",
    "samne kya dikh raha hai",
  ],
  readText: [
    "read the writing on this packet",
    "read out the text on this label",
    "tell me what this sign says",
    "read this document aloud",
    "read the words on this page",
    "read what is written on this",
    "scan the text on this paper",
    "read this aloud",
    "read the label for me",
    "read the text on this bottle",
    "what is written on this medicine bottle",
    "tell me what is written on this board",
    "इस पर क्या लिखा है",
    "इस पैकेट पर क्या लिखा है",
    "इस पन्ने को पढ़कर सुनाओ",
    "इस लेबल पर लिखा हुआ पढ़ो",
    "लेबल पढ़ो",
    "यह लिखा हुआ पढ़कर सुनाओ",
    "बोर्ड पर क्या लिखा है",
    "is par kya likha hai",
    "is bottle pe kya likha hai",
    "is packet pe kya likha hai",
    "ye label padh ke sunao",
    "isme kya likha hai",
    "yeh text padhkar sunao",
    "label padho",
  ],
  startLive: [
    "turn on live detection",
    "start the live camera",
    "begin detecting objects",
    "turn on the camera",
    "start detecting things",
    "start real time detection",
    "लाइव कैमरा चालू करो",
    "कैमरा चालू कर दो",
    "कैमरा चालू कर दीजिए",
    "कैमरा चालू कर दें",
    "लाइव पहचान चालू करें",
    "camera chalu kar do",
    "live detection on karo",
    "camera start karo",
  ],
  stopLive: [
    "turn off live detection",
    "turn off the camera",
    "stop detecting objects",
    "end the live camera",
    "close the live camera",
    "stop the live camera",
    "कैमरा बंद कर दो",
    "लाइव पहचान बंद करो",
    "लाइव कैमरा बंद करें",
    "camera band kar do",
    "live detection off karo",
    "camera stop karo",
  ],
  repeat: [
    "say that one more time",
    "say it once more",
    "say that again",
    "repeat what you said",
    "repeat your last sentence",
    "read the previous result",
    "can you repeat that",
    "read the last result again",
    "एक बार और बोलो",
    "जो कहा उसे फिर से बोलो",
    "दोबारा बोलो",
    "ek baar phir bolo",
    "dobara suna do",
    "phir se batao",
  ],
  slower: [
    "speak a bit more slowly",
    "talk more slowly",
    "slow your speech down",
    "reduce the speaking speed",
    "speak more slowly",
    "धीरे धीरे बोलो",
    "थोड़ा धीरे बोलिए",
    "थोड़ा धीरे बोलें",
    "thoda dheere boliye",
    "बोलने की गति कम करें",
    "thoda dheere bolo",
    "speed kam karo",
  ],
  faster: [
    "speak a bit faster",
    "talk more quickly",
    "increase the speaking speed",
    "speed up your speech",
    "थोड़ा तेज बोलो",
    "बोलने की गति बढ़ाओ",
    "thoda tez bolo",
    "speed badhao",
  ],
  stop: [
    "stop talking",
    "turn off speech",
    "stop speaking",
    "be quiet",
    "stop reading aloud",
    "बोलना बंद करो",
    "आवाज बंद करो",
    "चुप हो जाओ",
    "bolna band karo",
    "awaz band kar do",
    "chup ho jao",
  ],
  back: [
    "take me back a screen",
    "return to the previous page",
    "go to the last screen",
    "पिछले पेज पर जाएं",
    "पिछली स्क्रीन पर वापस जाओ",
    "pichle page pe jao",
    "wapas le chalo",
  ],
  hindi: [
    "change the app language to hindi",
    "talk to me in hindi",
    "set language to hindi",
    "हिंदी भाषा में बात करो",
    "भाषा हिंदी कर दो",
    "hindi mein baat karo",
    "hindi me bolo",
  ],
  english: [
    "change the app language to english",
    "talk to me in english",
    "set language to english",
    "अंग्रेजी भाषा में बात करो",
    "भाषा अंग्रेजी कर दो",
    "english mein baat karo",
    "english me bolo",
  ],
  home: [
    "take me back to the home page",
    "return to the home screen",
    "go to main screen",
    "मुख्य पेज पर ले चलो",
    "होम पेज पर जाओ",
    "home screen pe jao",
    "ghar le chalo",
  ],
  help: [
    "tell me which voice commands are available",
    "show me how to use the app",
    "show available voice commands",
    "which commands can i use",
    "कौन से आदेश बोल सकता हूँ",
    "ऐप कैसे चलाऊं",
    "commands dikhao",
    "app kaise chalega",
  ],
  cancel: [
    "cancel the current scan",
    "cancel the photo analysis",
    "cancel this action",
    "यह जाँच रद्द करो",
    "जांच बंद कर दो",
    "scan cancel karo",
    "jaanch radd karo",
  ],
  settings: [
    "let me change my settings",
    "take me to the settings page",
    "सेटिंग्स में ले चलो",
    "सेटिंग्स में ले जाओ",
    "settings mein le chalo",
  ],
  activity: [
    "show me my saved scans",
    "open my saved notes",
    "मेरे सहेजे हुए नोट दिखाओ",
    "saved notes dikhao",
  ],
  tools: [
    "show me the pocket tools",
    "open the pocket tools",
    "मेरे उपकरण दिखाओ",
  ],
  voice: [
    "let me ask sanjaya a question",
    "open the voice assistant",
    "संजय से सवाल पूछना है",
  ],
  clarify: [
    "what is a camera",
    "what is live detection",
    "what is hindi",
    "read page two",
    "what is the price",
    "where is the bottle",
    "what is the weather",
    "tell me a story",
    "how much does this cost",
    "what did you see",
    "show me a video",
    "what does this word mean",
    "send a message",
    "yes",
    "no",
    "with location",
    "कैमरा क्या है",
    "इसकी कीमत क्या है",
    "बोतल कहाँ है",
    "आज का मौसम क्या है",
    "camera kya hai",
    "bottle kahan hai",
    "iska price kya hai",
    "haan",
    "nahi",
  ],
};

// Trim only conversational wrappers. Never remove negation or command
// conjunctions, and never allow an approximate match to simulate SOS.
function unwrap(input: string) {
  return normalize(input)
    .replace(/[“”"]/g, "")
    .replace(
      /^(?:(?:could|can|would|will) you |i want (?:you )?to |i would like (?:you )?to |please |kindly |मुझे |कृपया )+/u,
      "",
    )
    .replace(
      /(?:(?: please| for me| right now| now| धन्यवाद| please karo))+$/u,
      "",
    )
    .trim();
}
export function isAmbiguousCommand(input: string) {
  const q = normalize(input)
    .replace(/['’]/g, "")
    .replace(/एक बार और /g, "एक बार ");
  return (
    /(?:^|\s)(?:not|dont|do not|never|no|instead|and then|and|or|then|without|mat|nahi|nahin|nhi|aur|ya|नहीं|नही|मत|बिना|और|या)(?:\s|$)/u.test(
      q,
    ) ||
    /^(?:what (?:is|are) (?:a |the )?(?:camera|live detection|hindi|english|sos)|how (?:do|does|to|can i|should i)|why|कैसे|क्यों|kaise|kyun)(?:\s|$)/u.test(
      q,
    ) ||
    /(?:^|\s)(?:confirm|location|logout|delete|password|sign out|भेजो|लोकेशन|पुष्टि|हटाओ)(?:\s|$)/u.test(
      q,
    ) ||
    /[;:/]|[.!?।]\s+\S/.test(input)
  );
}

const filler = new Set([
  "a",
  "an",
  "the",
  "me",
  "my",
  "you",
  "your",
  "it",
  "this",
  "that",
  "of",
  "to",
  "on",
  "is",
  "are",
  "in",
  "में",
  "का",
  "की",
  "के",
  "को",
  "यह",
  "इस",
  "है",
  "हो",
  "कर",
  "do",
  "kar",
  "ko",
  "ke",
  "ki",
  "ka",
  "hai",
  "mein",
]);
const synonyms: Record<string, string> = {
  writing: "text",
  written: "text",
  words: "text",
  letters: "text",
  bottle: "label",
  packet: "label",
  package: "label",
  board: "label",
  notice: "label",
  sign: "label",
  पैकेट: "लेबल",
  बोतल: "लेबल",
  बोर्ड: "लेबल",
  pe: "par",
  padh: "padho",
  padhe: "padho",
  readout: "read",
  boliye: "bolo",
  saamne: "samne",
  aaspas: "aaspaas",
  rha: "raha",
  बोलिए: "बोलो",
  बोलें: "बोलो",
  चीज़ें: "चीजें",
  जाँच: "जांच",
  आवाज़: "आवाज",
  दीजिए: "दो",
  दें: "दो",
};
function tokens(text: string) {
  const words =
    unwrap(text)
      .replace(/aas paas/g, "aaspaas")
      .replace(/आस पास/g, "आसपास")
      .match(/[\p{L}\p{M}\p{N}]+/gu) || [];
  return [
    ...new Set(
      words
        .filter((w) => !filler.has(w))
        .map((w) => (Object.hasOwn(synonyms, w) ? synonyms[w] : w)),
    ),
  ];
}
function grams(words: string[]) {
  const set = new Set<string>();
  for (const word of words) {
    const letters = Array.from("^" + word + "$");
    for (let i = 0; i < letters.length - 2; i++)
      set.add(letters.slice(i, i + 3).join(""));
  }
  return set;
}
function vector(text: string) {
  const words = tokens(text);
  return { words: new Set(words), grams: grams(words) };
}
function dice(a: Set<string>, b: Set<string>) {
  if (!a.size || !b.size) return 0;
  let match = 0;
  for (const v of a) if (b.has(v)) match++;
  return (2 * match) / (a.size + b.size);
}
const model = Object.entries(examples).flatMap(([intent, phrases]) =>
  phrases.map((phrase) => ({ intent: intent as Command, ...vector(phrase) })),
);

export function recognizeControl(input: string) {
  return (
    localControl(input) ||
    (!isAmbiguousCommand(input) && input.length <= 240
      ? localControl(unwrap(input))
      : undefined)
  );
}

export function recognizeCommand(
  input: string,
  pages: Pages,
): Command | undefined {
  if (!input.trim() || input.length > 240) return;
  const exact = localCommand(input, pages);
  if (exact) return exact;
  if (isAmbiguousCommand(input)) return "clarify";
  const clean = unwrap(input);
  const navigation = clean.replace(
    /^(open|show|go to|take me to) (?:the )?(.+?)(?: page| screen)?$/,
    "$1 $2",
  );
  const wrapped = localCommand(navigation, pages);
  if (wrapped) return wrapped;
  const query = vector(clean);
  if (query.words.size < 2 || query.words.size > 12) return;
  const scores = new Map<Command, number>();
  for (const item of model) {
    const tokenScore = dice(query.words, item.words);
    const spellingScore = dice(query.grams, item.grams);
    const score = 0.7 * tokenScore + 0.3 * spellingScore;
    if (score > (scores.get(item.intent) ?? 0)) scores.set(item.intent, score);
  }
  const [best, runner] = [...scores].sort((a, b) => b[1] - a[1]);
  // Absolute confidence and margin both matter. Scores are similarities,
  // not calibrated probabilities. Unknown phrases should ask for clarification.
  if (!best || best[1] < 0.72 || best[1] - (runner?.[1] ?? 0) < 0.12) return;
  return best[0];
}

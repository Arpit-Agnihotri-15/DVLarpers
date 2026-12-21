import { ArrowRight, AudioLines, BookOpen, Camera } from "lucide-react";
import type { Page } from "./pages";

const introductions: Partial<Record<Page, [string, string]>> = {
  home: [
    "Sanjaya describes objects and reads text aloud in English or Hindi. Start with a photo, a document or a live camera view.",
    "संजय वस्तुओं का वर्णन करता है और हिंदी या अंग्रेज़ी में पाठ पढ़कर सुनाता है। फ़ोटो, दस्तावेज़ या लाइव कैमरे से शुरू करें।",
  ],
  scene: [
    "Want to know what’s on a table? Hold the camera steady and include the whole table. Left and right refer to the photo.",
    "मेज़ पर क्या है? कैमरा स्थिर रखें और पूरी मेज़ को फ़ोटो में लें। दायाँ और बायाँ फ़ोटो के अनुसार हैं।",
  ],
  text: [
    "For a label, move close enough to fill the frame. For a page, include all four corners and keep shadows off the text.",
    "लेबल को पास से खींचें। पन्ने के चारों कोने फ़ोटो में रखें और अक्षरों पर छाया न पड़ने दें।",
  ],
  voice: [
    "Ask about your last scan, do a calculation or open a tool. For a quick test, type “15% of 240”.",
    "पिछली जाँच पर सवाल पूछें, गणना करें या कोई उपकरण खोलें। आज़माने के लिए “15% of 240” लिखें।",
  ],
  discover: [
    "Choose a task below. Each tool opens with instructions, and you can return Home at any time.",
    "नीचे अपना काम चुनें। हर उपकरण में निर्देश हैं और आप कभी भी होम पर लौट सकते हैं।",
  ],
  assist: [
    "Use a still photo for questions about one scene, or the live camera for updates as the view changes.",
    "एक दृश्य पर सवाल पूछने के लिए फ़ोटो लें। बदलते दृश्य की जानकारी के लिए लाइव कैमरा चुनें।",
  ],
  activity: [
    "Find a passage you saved, hear it again or remove it from this browser.",
    "सहेजा हुआ अंश ढूँढें, दोबारा सुनें या इस ब्राउज़र से हटाएँ।",
  ],
  account: [
    "You can use the camera, reader and voice tools as a guest. A profile lets you save your preferences.",
    "कैमरा, पठन और आवाज़ की सुविधाएँ बिना खाते के भी चलती हैं। प्रोफ़ाइल में अपनी पसंद सहेज सकते हैं।",
  ],
  settings: [
    "Adjust how Sanjaya looks, speaks and listens. If you use a screen reader, enable screen reader mode to avoid overlapping speech.",
    "रूप, आवाज़ और माइक्रोफ़ोन की सेटिंग बदलें। एक साथ दो आवाज़ों से बचने के लिए स्क्रीन रीडर मोड चालू करें।",
  ],
  tools: [
    "Use a close-up photo to enlarge small print, check a color or read a code. For a QR code, leave a clear border on all sides.",
    "छोटे अक्षर बड़े करने, रंग जाँचने या कोड पढ़ने के लिए पास से फ़ोटो लें। क्यूआर कोड के चारों ओर खाली जगह रखें।",
  ],
  live: [
    "Start with a familiar room. Hold still and give the camera a moment to recognize what’s in front of it.",
    "किसी परिचित कमरे से शुरू करें। कैमरे को स्थिर रखें और वस्तुओं की पहचान के लिए थोड़ा समय दें।",
  ],
  about: [
    "Sanjaya helps people who are blind or have low vision explore a photo, read printed material and ask follow-up questions by voice.",
    "संजय दृष्टिहीन और कम दृष्टि वाले लोगों को फ़ोटो समझने, छपा पाठ सुनने और बोलकर सवाल पूछने में मदद करता है।",
  ],
  guide: [
    "Try one task at a time. You can use touch, a keyboard or voice commands, and switch between them whenever you need.",
    "एक बार में एक काम आज़माएँ। अपनी सुविधा के अनुसार स्क्रीन, कीबोर्ड या आवाज़ का उपयोग करें।",
  ],
};
export function PageIntro({ h, screen }: { h: boolean; screen: Page }) {
  const copy = introductions[screen];
  return copy ? <p>{copy[h ? 1 : 0]}</p> : null;
}

export function Learning({ h, go }: { h: boolean; go: (page: Page) => void }) {
  const t = (en: string, hi: string) => (h ? hi : en);
  const lessons = [
    [
      Camera,
      t("Explore a photo", "फ़ोटो को समझें"),
      t(
        "Open Describe surroundings and choose Try sample, then Analyze photo. Ask where the chair is. The answer describes the picture, not a safe path through the room.",
        "आसपास का वर्णन खोलें। नमूना चुनकर फ़ोटो की जाँच करें। पूछें कि कुर्सी कहाँ है। जवाब तस्वीर के बारे में है, चलने के सुरक्षित रास्ते के बारे में नहीं।",
      ),
      "scene",
      t("Try a scene", "दृश्य आज़माएँ"),
    ],
    [
      BookOpen,
      t("Read a label or a page", "लेबल या पन्ना पढ़ें"),
      t(
        "Choose Read text and try the sample label. For longer documents, open a PDF and use Read in sections. Mark a section to find it again.",
        "पाठ पढ़ें में लेबल का नमूना आज़माएँ। लंबे दस्तावेज़ के लिए पीडीएफ़ खोलकर भागों में सुनें। फिर से खोजने के लिए भाग चिह्नित करें।",
      ),
      "text",
      t("Open the reader", "पाठ पढ़ना शुरू करें"),
    ],
    [
      AudioLines,
      t("Give a voice command", "बोलकर आदेश दें"),
      t(
        "Tap Talk for one command. For several commands, start voice control and wait for each tone. Say “open read text”, then “go back”. Say “stop listening” to finish.",
        "एक आदेश के लिए बोलें दबाएँ। कई आदेशों के लिए आवाज़ से नियंत्रण शुरू करें। हर संकेत के बाद एक आदेश दें। “पाठ पढ़ें खोलें”, फिर “वापस” कहें। समाप्त करने के लिए “सुनना बंद करो” कहें।",
      ),
      "guide",
      t("Learn voice commands", "आवाज़ के आदेश जानें"),
    ],
  ] as const;
  return (
    <section className="learn" aria-labelledby="learn-title">
      <h2 id="learn-title">
        {t("New to Sanjaya?", "संजय पहली बार इस्तेमाल कर रहे हैं?")}
      </h2>
      <p>
        {t(
          "Try these examples without sharing a personal photo.",
          "अपनी फ़ोटो साझा किए बिना ये उदाहरण आज़माएँ।",
        )}
      </p>
      <div>
        {lessons.map(([Icon, name, description, page, action]) => (
          <section className="learnStep" key={page}>
            <Icon aria-hidden="true" />
            <h3>{name}</h3>
            <p>{description}</p>
            <button onClick={() => go(page)}>
              {action}
              <ArrowRight />
            </button>
          </section>
        ))}
      </div>
      <details>
        <summary>
          {t(
            "What works without an internet connection?",
            "इंटरनेट के बिना क्या चलता है?",
          )}
        </summary>
        <p>
          {t(
            "While online, save the offline backup in Settings and run a sample scan to download the models you need. Local scans use those files. Voice input also needs a supported browser and a downloaded language pack. You can always type instead.",
            "इंटरनेट उपलब्ध होने पर सेटिंग्स में ऑफ़लाइन बैकअप सहेजें और ज़रूरी मॉडल डाउनलोड करने के लिए नमूने की जाँच करें। स्थानीय जाँच इन्हीं फ़ाइलों से होती है। ऑफ़लाइन बोलने के लिए समर्थित ब्राउज़र और भाषा पैक भी चाहिए। आप लिखकर भी पूछ सकते हैं।",
          )}
        </p>
        <button onClick={() => go("settings")}>
          {t("Review offline settings", "ऑफ़लाइन सेटिंग्स देखें")}
        </button>
      </details>
      <details>
        <summary>
          {t("Where do my photos and notes go?", "मेरी फ़ोटो और नोट कहाँ रहते हैं?")}
        </summary>
        <p>
          {t(
            "On-device scans keep the photo here. Choosing server analysis sends a copy for processing. Unlocked saved notes are readable by others who use this browser. Delete them in Activity on shared devices.",
            "डिवाइस पर जाँच में फ़ोटो यहीं रहती है। सर्वर पर जाँच चुनने पर एक प्रति भेजी जाती है। इसी ब्राउज़र पर दूसरे लोग बिना ताले वाले नोट पढ़ सकते हैं। साझा डिवाइस पर उन्हें गतिविधि से मिटाएँ।",
          )}
        </p>
        <button onClick={() => go("privacy")}>
          {t("Read the privacy policy", "गोपनीयता नीति पढ़ें")}
        </button>
      </details>
    </section>
  );
}

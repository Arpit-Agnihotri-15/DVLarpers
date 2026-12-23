const content = {
  guide: [
    [
      "Start with a steady view",
      "Begin indoors with a familiar scene. In Live detection, choose a camera before pressing Start camera. Hold still for two frames. People only filters out objects. Left and right refer to the image.",
      "कैमरा स्थिर रखें",
      "अंदर किसी परिचित दृश्य से शुरू करें। लाइव पहचान में कैमरा चुनें और शुरू करें। दो फ़्रेम तक स्थिर रहें। केवल लोग चुनने से वस्तुएँ छिपती हैं। दायाँ और बायाँ तस्वीर के अनुसार हैं।",
    ],
    [
      "When detection is slow or incomplete",
      "The first scan downloads model files. Use a stable connection. For a small object, take a closer still photo and turn on Detailed scan before analysis. For camera errors, check site permissions and close other camera apps.",
      "धीमी या अधूरी पहचान",
      "पहली बार मॉडल डाउनलोड होता है। अच्छा कनेक्शन रखें। छोटी वस्तु की पास से फ़ोटो लें और विस्तृत जाँच चुनें। कैमरे की अनुमति जाँचें और दूसरे कैमरा ऐप बंद करें।",
    ],
    [
      "Read a page or scan a code",
      "In Pocket tools, choose one photo and switch between Read text, Scan code, magnification and color. For a long document use Read text from Home, crop to a single page, then open Read in sections. Keep all code edges and a clear border visible.",
      "पन्ना या कोड पढ़ें",
      "उपकरण में एक फ़ोटो से पाठ, कोड, आवर्धन और रंग जाँचें। दस्तावेज़ के लिए होम से पाठ पढ़ें चुनें, एक पन्ना काटें और भागों में पढ़ें खोलें। कोड के चारों किनारे दिखाएँ।",
    ],
    [
      "Ask without a photo",
      "Try “15% of 240”, then “+ 5”, or ask about a topic. Confirm a Wikipedia lookup only for a public topic. For photo questions, analyze first and ask where an object appears.",
      "बिना फ़ोटो सवाल पूछें",
      "“15% of 240” और फिर “+ 5” आज़माएँ। विकिपीडिया पर केवल सार्वजनिक विषय खोजें। वस्तु की जगह पूछने से पहले फ़ोटो जाँचें।",
    ],
    [
      "If you hear nothing",
      "Check device volume, Speech on and your installed language voices. Screen reader mode silences automatic speech. Repeat detection plays the latest visible result. Stop speech silences the current reading. Stop camera ends live capture.",
      "आवाज़ न आए तो",
      "वॉल्यूम, आवाज़ और फ़ोन की भाषा जाँचें। स्क्रीन रीडर मोड में अपने आप आवाज़ नहीं आती। फिर सुनें से परिणाम दोहराएँ। कैमरा रोकें से लाइव जाँच समाप्त करें।",
    ],
  ],
  about: [
    [
      "Who it serves",
      "Sanjaya was built for people with low vision, blind users and anyone who benefits from spoken descriptions and adjustable reading controls. Use it for supervised indoor practice.",
      "किसके लिए",
      "संजय कम दृष्टि वाले, दृष्टिहीन और बोलकर जानकारी चाहने वाले लोगों के लिए है। अंदर देखरेख में अभ्यास करें।",
    ],
    [
      "How recognition works",
      "YOLOX Nano compares consecutive live frames. Photo mode compares a photo with its mirror. Detailed scan runs YOLOX-S. Both cover 80 categories. Tesseract reads English and Hindi. Code scanning uses device support and ZXing.",
      "पहचान कैसे होती है",
      "YOLOX Nano लगातार फ़्रेम जाँचता है। फ़ोटो की तुलना उसके उलटे दृश्य से होती है। विस्तृत जाँच में YOLOX-S है। दोनों 80 श्रेणियाँ पहचानते हैं। Tesseract अंग्रेज़ी और हिंदी पढ़ता है। कोड के लिए डिवाइस और ZXing हैं।",
    ],
    [
      "Understand a result",
      "Spoken positions describe the frame. An object may be absent from the report because of glare, motion or an unsupported category. People are counted without naming them. Ask Sanjaya uses local tools and optional article excerpts.",
      "परिणाम समझें",
      "स्थिति फ़्रेम की है। चमक, गति या श्रेणी के कारण वस्तु छूट सकती है। लोगों के नाम नहीं पहचाने जाते। सवालों के लिए स्थानीय उपकरण और वैकल्पिक लेख अंश हैं।",
    ],
  ],
  privacy: [
    [
      "Camera and photos",
      "Live frames and Pocket tools stay on the device. A camera stream ends on Stop camera, leaving Live, hiding the page or opening Demo SOS. Model files may remain in the browser cache. Sanjaya server mode uploads a processed photo only when you select that mode and analyze.",
      "कैमरा और फ़ोटो",
      "लाइव फ़्रेम और उपकरण की फ़ोटो यहीं रहती हैं। कैमरा रोकने, पेज छोड़ने या छिपाने और डेमो SOS पर स्ट्रीम रुकती है। मॉडल कैश में रह सकते हैं। सर्वर मोड चुनकर जाँच करने पर तैयार फ़ोटो भेजी जाती है।",
    ],
    [
      "Accounts and saved text",
      "Supabase handles account sign-in and preferences you choose to sync. Save text keeps up to 30 entries in this tab or browser, unencrypted by default. Lock individual notes with a separate passphrase. On shared devices clear Activity before signing out. A section mark stores a document fingerprint and position locally. Remembered item names and code fingerprints stay on this browser. Use Remove section mark or Forget, or clear site data to erase all local entries and preferences.",
      "खाता और सहेजा पाठ",
      "Supabase खाता और चुनी हुई पसंद संभालता है। 30 तक पाठ इसी टैब या ब्राउज़र में डिफ़ॉल्ट रूप से बिना एन्क्रिप्शन हैं। अलग पासफ़्रेज़ से नोट लॉक करें। साझा डिवाइस पर साइन आउट से पहले गतिविधि साफ़ करें। साइट डेटा मिटाने से स्थानीय पसंद भी हटती है।",
    ],
    [
      "Questions and speech",
      "Chat history stays in memory until you leave or clear it. Search Wikipedia sends the displayed topic directly to Wikipedia, which also receives connection information such as your IP address. Your browser’s voice services may process speech online. The local command model keeps transcripts on the device. The optional online provider is disabled by default; if enabled by a deployment and consented to in this session, unmatched command text, language, page name and available action names go to Sanjaya and the provider named in Settings (Cloudflare or Anthropic). Sanjaya does not save them. Type and turn speech off for sensitive details.",
      "सवाल और आवाज़",
      "बातचीत बाहर जाने या मिटाने तक रहती है। विकिपीडिया खोजने पर दिखाया विषय और कनेक्शन की जानकारी जैसे आईपी पता विकिपीडिया को मिलते हैं। ब्राउज़र बोलने की सेवा ऑनलाइन चला सकता है। स्थानीय आदेश पहचान डिवाइस पर होती है। वैकल्पिक ऑनलाइन AI डिफ़ॉल्ट रूप से बंद है। सर्वर और सत्र में चालू होने पर अनजान आदेश का पाठ, भाषा, पेज और उपलब्ध क्रियाओं के नाम संजय और सेटिंग्स में दिखाए गए प्रदाता (Cloudflare या Anthropic) को जाते हैं। संजय इन्हें सहेजता नहीं है। निजी जानकारी टाइप करें और आवाज़ बंद रखें।",
    ],
    [
      "Location and controls",
      "Only the confirmed Demo SOS flow requests location. Coordinates disappear when the dialog closes. Revoke camera, microphone or location access in your browser’s site settings.",
      "स्थान और अनुमति",
      "केवल डेमो SOS की पुष्टि पर स्थान माँगा जाता है। बंद करते ही निर्देशांक हटते हैं। अनुमति ब्राउज़र की साइट सेटिंग से हटाएँ।",
    ],
  ],
  contact: [
    [
      "Report a bug",
      "Include the device model, browser, language, tool name, steps, expected result and actual behavior. For speed issues include the first and second scan times. Use the sample photo to reproduce the issue.",
      "समस्या बताएँ",
      "डिवाइस, ब्राउज़र, भाषा, उपकरण, चरण, अपेक्षा और असली नतीजा लिखें। धीमी जाँच के लिए पहले और दूसरे प्रयास का समय दें। नमूना फ़ोटो आज़माएँ।",
    ],
    [
      "Accessibility feedback",
      "Tell us which screen reader, text size or input method you used and exactly which control was difficult to reach, hear or understand. GitHub issues are public and may require sign-in.",
      "सुलभता सुझाव",
      "स्क्रीन रीडर, पाठ आकार या इनपुट और कठिन नियंत्रण का नाम दें। GitHub मुद्दे सार्वजनिक हैं और साइन इन माँग सकते हैं।",
    ],
    [
      "Keep reports safe",
      "Never post passwords, keys, private scans or security details. This tracker is for product feedback. It is not monitored for emergencies.",
      "रिपोर्ट में सावधानी",
      "पासवर्ड, कुंजी, निजी फ़ोटो या सुरक्षा विवरण न डालें। यहाँ केवल ऐप के सुझाव दें। आपात मदद नहीं मिलती।",
    ],
  ],
  terms: [
    [
      "Permission and privacy",
      "Only scan material you are allowed to process. Ask people before including them in a frame. Avoid sensitive documents and private conversations in shared spaces.",
      "अनुमति और गोपनीयता",
      "केवल अनुमति वाली चीज़ें जाँचें। फ़्रेम में आने वालों से पूछें। साझा स्थान पर निजी दस्तावेज़ और बातचीत से बचें।",
    ],
    [
      "Limits on reliance",
      "A missed detection does not mean the area is clear. Confirm important text, amounts and instructions with a trusted person. This tool cannot provide navigation, medical decisions or emergency delivery.",
      "भरोसे की सीमा",
      "वस्तु न दिखने से जगह खाली सिद्ध नहीं होती। महत्वपूर्ण पाठ, रकम और निर्देश किसी भरोसेमंद व्यक्ति से जाँचें। यह रास्ता, चिकित्सा निर्णय या आपात संदेश नहीं देता।",
    ],
    [
      "External content and availability",
      "A scanned link can be misleading. Check the destination before opening it yourself. Wikipedia excerpts can be incomplete. Follow the source link for context and attribution. Downloads, languages and device features depend on connectivity and browser support.",
      "बाहरी सामग्री और उपलब्धता",
      "स्कैन किए लिंक का पता खोलने से पहले जाँचें। विकिपीडिया अंश अधूरे हो सकते हैं। संदर्भ के लिए स्रोत देखें। डाउनलोड, भाषा और उपकरण कनेक्शन और ब्राउज़र पर निर्भर हैं।",
    ],
  ],
};
export function Information({ screen, h }: { screen: string; h: boolean }) {
  if (!Object.hasOwn(content, screen)) return null;
  return (
    <div className="infoList">
      {content[screen as keyof typeof content].map(
        ([title, body, hi, text], i) => (
          <section key={title}>
            <h2>
              <span aria-hidden="true">0{i + 1}</span>
              {h ? hi : title}
            </h2>
            <p>{h ? text : body}</p>
          </section>
        ),
      )}
    </div>
  );
}

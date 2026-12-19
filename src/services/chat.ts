import { answer, position, type Result } from "./lens";
export type Turn = {
  question: string;
  text: string;
  link?: string;
  title?: string;
  more?: string;
};
const round = (v: number) => String(Number(v.toPrecision(10)));
export function chat(
  input: string,
  result: Result | null,
  h: boolean,
  history: Turn[],
): Turn | null {
  const t = (a: string, b: string) => (h ? b : a);
  const q = input
    .toLowerCase()
    .trim()
    .replace(/[?।!]+$/u, "")
    .trim();
  const reply = (text: string) => ({ question: input, text });
  const last = history.at(-1);
  if (/^(tell me more|more|continue|और बताओ|आगे)$/.test(q) && last?.more) {
    const { text, more } = chunk(last.more);
    return { ...last, question: input, text, more };
  }
  if (/^(hi|hello|hey|नमस्ते|हेलो)( sanjaya)?$/.test(q))
    return reply(
      t(
        "Hello! Ask me about a scan, convert units, do a calculation or look up a topic.",
        "नमस्ते! जाँच पर सवाल पूछें, इकाई बदलें, गणना करें या कोई विषय खोजें।",
      ),
    );
  if (/^(thank(s| you)|धन्यवाद|शुक्रिया)/.test(q))
    return reply(t("You’re welcome.", "आपका स्वागत है।"));
  if (/^(help|who are you|what can you do|आप कौन हैं|क्या कर सकते हो)/.test(q))
    return reply(
      t(
        "Try “15% of 240”, “3 kg to g”, “What time is it?” or “What is photosynthesis?”. For photo questions, scan a picture first.",
        "“15% of 240”, “3 kg to g”, “समय क्या है” या “प्रकाश संश्लेषण क्या है” पूछें। फ़ोटो पर सवाल के लिए पहले जाँच करें।",
      ),
    );
  if (/^(what('s| is) (the )?time|time( now)?|कितने बजे|समय क्या)/.test(q))
    return reply(
      new Date().toLocaleTimeString(h ? "hi-IN" : "en-IN", {
        hour: "numeric",
        minute: "2-digit",
      }),
    );
  if (
    /^(what('s| is) (the |today.s )?(day|date)|today.s date|date|आज (का दिन|की तारीख))/.test(
      q,
    )
  )
    return reply(
      new Date().toLocaleDateString(h ? "hi-IN" : "en-IN", {
        dateStyle: "full",
      }),
    );
  let math = q
    .replace(/^(what is|what's|calculate|convert|कितना है)\s+/, "")
    .replace(/\s*(?:plus|जोड़)\s*/, "+")
    .replace(/\s*minus\s*/, "-")
    .replace(/times|multiplied by/, "*")
    .replace(/divided by/, "/");
  if (last && /^-?\d+(\.\d+)?$/.test(last.text) && /^[+*/×÷-]/.test(math))
    math = last.text + math;
  const m = math.match(
    /^(-?\d+(?:\.\d+)?)\s*(\+|-|\*|x|×|\/|÷|%\s*of)\s*(-?\d+(?:\.\d+)?)$/,
  );
  if (m) {
    const a = +m[1],
      b = +m[3],
      op = m[2];
    const n =
      op === "+"
        ? a + b
        : op === "-"
          ? a - b
          : op.startsWith("%")
            ? (a * b) / 100
            : op === "/" || op === "÷"
              ? a / b
              : a * b;
    return reply(
      Number.isFinite(n)
        ? round(n)
        : t("That calculation is undefined.", "यह गणना संभव नहीं है।"),
    );
  }
  const unit = math.match(
    /^(\d+(?:\.\d+)?)\s*([a-z]+)\s+(?:to|in)\s+([a-z]+)$/,
  );
  if (unit) {
    const units: Record<string, number>[] = [
      { mm: 1, cm: 10, m: 1000, km: 1e6, in: 25.4, ft: 304.8, mi: 1609344 },
      { mg: 1, g: 1000, kg: 1e6, lb: 453592.37 },
      { ml: 1, l: 1000 },
      { s: 1, min: 60, h: 3600 },
    ];
    const group = units.find((g) => g[unit[2]] && g[unit[3]]);
    if (group)
      return reply(
        round((+unit[1] * group[unit[2]]) / group[unit[3]]) + " " + unit[3],
      );
  }
  if (/(how (do i|to)|कैसे)/.test(q)) {
    if (/scan|barcode|qr|कोड/.test(q))
      return reply(
        t(
          "Open Pocket tools, choose Camera or Gallery, then Scan code. Keep all edges in view.",
          "उपकरण में कैमरा या गैलरी चुनें और कोड पढ़ें दबाएँ। सभी किनारे दिखने चाहिए।",
        ),
      );
    if (/read|ocr|पढ़/.test(q))
      return reply(
        t(
          "Choose Read text, select a clear photo, crop the page and press Analyze photo.",
          "पाठ पढ़ें चुनें, साफ़ फ़ोटो लें, पन्ना काटें और फ़ोटो जाँचें दबाएँ।",
        ),
      );
    if (/live|detect|कैमर/.test(q))
      return reply(
        t(
          "Open Live detection, select the camera and tap Start camera. Hold still indoors for two readings.",
          "लाइव पहचान में कैमरा चुनें और कैमरा शुरू करें दबाएँ। दो जाँचों तक स्थिर रखें।",
        ),
      );
  }
  if (
    /^(can i (cross|walk|drive)|is (it|this) safe|how (far|close)|navigate|distance|क्या यह सुरक्षित|कितनी दूर)/.test(
      q,
    )
  )
    return reply(
      t(
        "I can only describe the picture. I cannot judge distance or a safe path.",
        "मैं तस्वीर बता सकता हूँ। दूरी या सुरक्षित रास्ता नहीं बता सकता।",
      ),
    );
  if (
    result?.mode === "scene" &&
    !/danger|safe|walk|navigate|distance|सुरक्षित|दूरी/.test(q)
  ) {
    const names = [...new Set(result.items.map((i) => i.name))];
    const find = (s: string) =>
      names.filter((name) => {
        const labels = [
          name,
          name + "s",
          ...(name === "person"
            ? ["people", "persons"]
            : name === "dining table"
              ? ["table", "tables"]
              : name === "cell phone"
                ? ["phone", "phones"]
                : []),
        ];
        return (
          labels.some((x) =>
            (" " + s.toLowerCase().replace(/[^a-z ]+/g, " ") + " ").includes(
              " " + x + " ",
            ),
          ) || s.includes(result.items.find((i) => i.name === name)!.hindi)
        );
      });
    let selected = find(q);
    if (
      !selected.length &&
      last &&
      /\b(it|them|they|those)\b|^(how many|where|कितने|कहाँ)$/.test(q)
    )
      selected =
        history
          .slice(-6)
          .reverse()
          .map((turn) => find(turn.question))
          .find((v) => v.length > 0) ?? [];
    const matches = result.items.filter((i) => selected.includes(i.name));
    if (
      selected.length === 2 &&
      /left of|right of|relative to|compared (?:to|with)|के बाएँ|के दाएँ/.test(q)
    ) {
      const first = find(
        q.split(
          /left of|right of|relative to|compared (?:to|with)|के बाएँ|के दाएँ/,
        )[0],
      )[0];
      const [a, b] = selected
        .sort((a, b) => Number(b === first) - Number(a === first))
        .map((n) => matches.filter((i) => i.name === n));
      if (a.length !== 1 || b.length !== 1)
        return reply(
          t(
            "There are multiple matches. Try a closer photo.",
            "एक से अधिक वस्तुएँ हैं। पास से फ़ोटो लें।",
          ),
        );
      const d = a[0].x - b[0].x;
      const side = Math.abs(d) < 0.07 ? 0 : d < 0 ? 1 : 2;
      return reply(
        h
          ? a[0].hindi +
              " " +
              b[0].hindi +
              [" के लगभग सीध में है।", " के बाईं ओर है।", " के दाईं ओर है।"][side]
          : "In this image, the " +
              a[0].name +
              [" is roughly aligned with ", " is left of ", " is right of "][
                side
              ] +
              "the " +
              b[0].name +
              ".",
      );
    }
    if (/^(how many|count|कितन)/.test(q) && matches.length)
      return reply(
        t("Visible in this photo: ", "फ़ोटो में दिखे: ") + matches.length,
      );
    if (
      matches.length &&
      /^(and |what about|is there|can you see|do you see|where|और )/.test(q)
    )
      return reply(matches.map((i) => position(i, h)).join(", "));
    const side = q.match(
      /(?:on (?:the )?|in (?:the )?)(left|right|center|middle)\b/,
    )?.[1];
    if (side && /^(what|which)/.test(q)) {
      const list = result.items.filter((i) =>
        side === "left"
          ? i.x < 0.38
          : side === "right"
            ? i.x > 0.62
            : i.x >= 0.38 && i.x <= 0.62,
      );
      return reply(
        list.map((i) => position(i, h)).join(", ") ||
          t(
            "I could not verify an object there.",
            "वहाँ कोई वस्तु स्पष्ट नहीं मिली।",
          ),
      );
    }
  }
  if (result?.mode === "text") {
    const lines = result.text.split("\n").filter((l) => l.trim());
    const pages = result.text
      .split(/(?:^|\n)(?:Page|पृष्ठ) \d+\n/)
      .filter((v) => v.trim());
    if (/^(how many pages|page count|कितने पृष्ठ)/.test(q))
      return reply(t("Pages read: ", "पढ़े गए पृष्ठ: ") + pages.length);
    const where = q.match(
      /^(?:which page (?:contains|mentions|has)|किस पृष्ठ पर)\s+(.+)/,
    );
    if (where)
      return reply(
        pages
          .map((v, i) =>
            v.toLowerCase().includes(where[1])
              ? t("Page ", "पृष्ठ ") + (i + 1)
              : "",
          )
          .filter(Boolean)
          .join(", ") || t("No matching page.", "पृष्ठ नहीं मिला।"),
      );
    const page = q.match(/^(?:read )?(?:page|पृष्ठ)\s*(\d+)/);
    if (page) {
      const part = result.text.split(/(?:^|\n)(?:Page|पृष्ठ) \d+\n/).slice(1)[
        Number(page[1]) - 1
      ];
      return reply(part?.trim() || t("Page unavailable.", "पृष्ठ नहीं मिला।"));
    }
    const find = q.match(/^(?:find|search for|खोजें)\s+(.+)/);
    if (find)
      return reply(
        lines
          .filter((l) => l.toLowerCase().includes(find[1]))
          .slice(0, 5)
          .join("\n") || t("No matching text.", "पाठ नहीं मिला।"),
      );
    if (/^(summarize|summary|key points|सार)/.test(q)) {
      const ranked = lines.filter((l) => !/^(Page|पृष्ठ) \d+$/.test(l));
      const picks = ranked.filter(
        (l, i) =>
          i === 0 || /\d|date|warning|important|total|चेतावनी|कुल/i.test(l),
      );
      return reply(
        t("Selected lines from the document. ", "दस्तावेज़ से चुनी हुई पंक्तियाँ। ") +
          (picks.length > 1 ? picks : ranked)
            .slice(0, 4)
            .join("\n")
            .slice(0, 850),
      );
    }
  }
  if (result) {
    if (result.mode === "text" && /price|cost|expiry|कीमत|मूल्य|समाप्ति/.test(q)) {
      const exp = /expiry|समाप्ति/.test(q);
      return reply(
        result.text
          .split("\n")
          .filter((l) =>
            (exp
              ? /expiry|exp\b|best before|use by|समाप्ति/i
              : /₹|price|mrp|rs\.|मूल्य|कीमत/i
            ).test(l),
          )
          .join("\n") || t("No matching line found.", "संबंधित पंक्ति नहीं मिली।"),
      );
    }
    if (
      !/photo|image|picture|this|read|again|repeat|visible|where is the|table|objects|around me|text|number|quantity|digit|फ़ोटो|तस्वीर|कहाँ|पढ़|अंक|दिख|दोहरा|मेज़|कौन सी|फिर से/.test(
        q,
      )
    )
      return null;
    const a = answer(input, result, h);
    if (!a.includes("I can’t tell from") && !a.includes("इस फ़ोटो से पता नहीं"))
      return reply(a);
    if (/photo|visible|image|where is the|फ़ोटो|तस्वीर|दिख|कहाँ/.test(q))
      return reply(a);
  }
  return null;
}
function chunk(raw: string) {
  const parts = raw.match(/[^.!?।]+[.!?।]+|[^.!?।]+$/gu) || [raw];
  return {
    text: parts.slice(0, 2).join("").trim(),
    more: parts.slice(2).join("").trim(),
  };
}
export function topic(question: string) {
  return question
    .trim()
    .replace(
      /^(?:what(?:'s| is| are)|who (?:is|was)|where is|tell me about|explain|define|look up)\s+(?:(?:an?|the)\s+)?/i,
      "",
    )
    .replace(/[?।!]+$/, "")
    .replace(/\s+(क्या है|कौन है|के बारे में बताओ)$/, "")
    .trim()
    .slice(0, 120);
}
export async function lookup(
  question: string,
  signal: AbortSignal,
): Promise<Turn> {
  const term = topic(question);
  const origin = /[\u0900-\u097f]/.test(term)
    ? "https://hi.wikipedia.org"
    : "https://en.wikipedia.org";
  const params = new URLSearchParams({
    origin: "*",
    action: "query",
    format: "json",
    formatversion: "2",
    prop: "extracts|pageprops",
    exintro: "1",
    explaintext: "1",
    exchars: "1750",
    redirects: "1",
    titles: term,
  });
  async function query() {
    const res = await fetch(origin + "/w/api.php?" + params, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal,
    });
    if (!res.ok) throw Error();
    return (await res.json()).query?.pages?.[0];
  }
  let page = await query();
  if (!page?.extract || page.pageprops?.disambiguation !== undefined) {
    params.delete("titles");
    params.set("generator", "search");
    params.set("gsrsearch", term);
    params.set("gsrlimit", "1");
    page = await query();
  }
  if (
    !page?.extract ||
    page.ns !== 0 ||
    page.pageprops?.disambiguation !== undefined
  )
    throw Error();
  return {
    question,
    ...chunk(page.extract),
    title: page.title,
    link:
      origin + "/wiki/" + encodeURIComponent(page.title.replaceAll(" ", "_")),
  };
}

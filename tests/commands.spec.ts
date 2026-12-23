import { test, expect, type Page } from "@playwright/test";
import {
  destinations,
  localCommand,
  isCommand,
} from "../src/services/commands";
import {
  recognizeCommand,
  recognizeControl,
} from "../src/services/intent-model";
import { pages } from "../src/components/pages";
import { POST } from "../src/app/api/intent/route";

test("All page names navigate locally. Camera requests are distinct from navigation", () => {
  for (const page of destinations) {
    expect(localCommand("open " + pages[page][0], pages)).toBe(page);
    expect(localCommand(pages[page][1] + " खोलें", pages)).toBe(page);
  }
  for (const phrase of [
    "Kya mere saamne kuch hai?",
    "What's in front of me?",
    "मेरे सामने क्या है?",
  ])
    expect(localCommand(phrase, pages)).toBe("describe");
  expect(localCommand("पाठ पढ़ें", pages)).toBe("readText");
  for (const word of [
    "logout",
    "yes",
    "confirm",
    "location",
    "constructor",
    "__proto__",
  ]) {
    expect(isCommand(word)).toBe(false);
    expect(localCommand(word, pages)).toBeUndefined();
  }
});

test("Intent route requires consent, bounds input and rejects invented tools", async () => {
  const original = global.fetch,
    key = process.env.ANTHROPIC_API_KEY,
    provider = process.env.SANJAYA_INTENT_PROVIDER,
    enabled = process.env.SANJAYA_ENABLE_CLOUD_INTENT;
  const send = (transcript: string, consent = true) => {
    const body = JSON.stringify({
      transcript,
      currentPage: "home",
      lang: "en",
    });
    return POST(
      new Request("http://localhost/api/intent", {
        method: "POST",
        body,
        headers: {
          "content-length": String(Buffer.byteLength(body)),
          "content-type": "application/json",
          "x-intent-consent": consent ? "anthropic" : "",
        },
      }),
    );
  };
  let calls = 0,
    action = "startLive";
  try {
    process.env.SANJAYA_INTENT_PROVIDER = "anthropic";
    process.env.ANTHROPIC_API_KEY = "mock";
    global.fetch = async () => {
      calls++;
      return Response.json({
        stop_reason: "tool_use",
        content: [
          { type: "tool_use", name: "choose_action", input: { action } },
        ],
      });
    };
    expect((await send("x".repeat(241))).status).toBe(400);
    expect((await send("x".repeat(2200))).status).toBe(413);
    expect(await (await send("help")).json()).toEqual({ tool: "help" });
    expect(
      await (await send("could you start watching?", false)).json(),
    ).toEqual({ tool: "clarify" });
    delete process.env.SANJAYA_ENABLE_CLOUD_INTENT;
    expect(await (await send("could you start watching?")).json()).toEqual({
      tool: "clarify",
    });
    expect(calls).toBe(0);
    process.env.SANJAYA_ENABLE_CLOUD_INTENT = "true";
    expect(await (await send("could you start watching?")).json()).toEqual({
      tool: "startLive",
    });
    action = "confirm";
    expect(await (await send("please interpret my utterance")).json()).toEqual({
      tool: "clarify",
    });
    expect(calls).toBe(2);
    global.fetch = async () => {
      throw Error("offline");
    };
    expect(await (await send("unknown")).json()).toEqual({ tool: "clarify" });
  } finally {
    global.fetch = original;
    if (provider === undefined) delete process.env.SANJAYA_INTENT_PROVIDER;
    else process.env.SANJAYA_INTENT_PROVIDER = provider;
    if (key === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = key;
    if (enabled === undefined) delete process.env.SANJAYA_ENABLE_CLOUD_INTENT;
    else process.env.SANJAYA_ENABLE_CLOUD_INTENT = enabled;
  }
});

async function open(page: Page, offlineSupport = false) {
  await page.addInitScript((offlineSupport) => {
    Object.defineProperty(speechSynthesis, "speaking", {
      get: () => document.body?.dataset.speechBusy === "true",
    });
    speechSynthesis.getVoices = () => [];
    speechSynthesis.speak = (u) => {
      document.body.dataset.spoken =
        u.lang + "|" + u.rate.toFixed(1) + "|" + u.text;
    };
    speechSynthesis.cancel = () => {
      delete document.body.dataset.spoken;
    };
    Reflect.set(
      window,
      "SpeechRecognition",
      class {
        lang = "";
        onstart!: () => void;
        start() {
          document.body.dataset.starts = String(
            Number(document.body.dataset.starts || 0) + 1,
          );
          document.body.dataset.language = this.lang;
          document.body.dataset.localMic = String(
            Reflect.get(this, "processLocally") === true,
          );
          Reflect.set(window, "recognizer", this);
          this.onstart();
        }
        abort() {}
      },
    );
    if (offlineSupport) {
      const engine = Reflect.get(window, "SpeechRecognition");
      const packs = new Set<string>();
      Object.defineProperty(engine.prototype, "processLocally", {
        writable: true,
        value: false,
      });
      engine.available = async ({
        langs,
        processLocally,
      }: {
        langs: string[];
        processLocally: boolean;
      }) =>
        processLocally && packs.has(langs[0]) ? "available" : "downloadable";
      engine.install = async ({
        langs,
        processLocally,
      }: {
        langs: string[];
        processLocally: boolean;
      }) => {
        if (!processLocally) return false;
        packs.add(langs[0]);
        return true;
      };
    }
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition() {
          document.body.dataset.location = "requested";
        },
      },
    });
    navigator.mediaDevices.getUserMedia = async () => {
      const image = new Image();
      image.src = location.hash === "#text" ? "/label.png" : "/scene.jpg";
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const stream = canvas.captureStream(8);
      Reflect.set(window, "track", stream.getVideoTracks()[0]);
      const timer = setInterval(() => {
        if (!stream.active) clearInterval(timer);
        else canvas.getContext("2d")!.drawImage(image, 0, 0);
      }, 100);
      return stream;
    };
  }, offlineSupport);
  await page.goto("/");
  await page.getByText("Get started").click();
}
const dispatch = (p: Page, transcript: string) =>
  p.evaluate((text) => {
    Reflect.get(window, "recognizer").onresult({
      results: [[{ transcript: text }]],
    });
  }, transcript);
async function speak(p: Page, text: string) {
  const root = (await p.locator("dialog[open]").count())
    ? p.locator("dialog[open]")
    : p;
  await root.getByRole("button", { name: /^(Talk|बोलें)$/ }).click();
  await dispatch(p, text);
}

test("Talk handles Hindi, repeat, speed, interruption, history and stale recognizers", async ({
  page: p,
}) => {
  await open(p);
  await speak(p, "open settings");
  await expect(p).toHaveURL(/#settings$/);
  await speak(p, "slower");
  await expect(p.locator("body")).toHaveAttribute(
    "data-spoken",
    "en-IN|0.8|Settings",
  );
  await speak(p, "repeat");
  await expect(p.locator("body")).toHaveAttribute(
    "data-spoken",
    "en-IN|0.8|Settings",
  );
  await speak(p, "stop");
  await expect(p.locator("body")).not.toHaveAttribute("data-spoken", /.+/);
  await speak(p, "switch to hindi");
  await speak(p, "वापस");
  await expect(p).toHaveURL(/#home$/);
  await expect(p.locator("body")).toHaveAttribute("data-language", "hi-IN");
  await speak(p, "अंग्रेजी");
  await p.getByRole("button", { name: "Talk", exact: true }).click();
  await p.getByRole("button", { name: "Menu", exact: true }).click();
  await dispatch(p, "start live");
  await expect(p).toHaveURL(/#home$/);
  await speak(p, "open settings");
  await speak(p, "screen reader mode");
  await speak(p, "open privacy");
  await expect(p.locator(".announcement")).toContainText("Privacy policy");
  await expect(p.locator("body")).not.toHaveAttribute("data-spoken", /.+/);
});

test("SOS requires a separate turn, never infers location and clears late replies", async ({
  page: p,
}) => {
  await open(p);
  await speak(p, "SOS");
  const dialog = p.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await speak(p, "maybe yes");
  await expect(dialog.getByText("Confirm with location")).toBeVisible();
  await speak(p, "cancel");
  await dispatch(p, "with location");
  await expect(dialog).toBeHidden();
  await speak(p, "demo SOS");
  await speak(p, "yes");
  await expect(dialog.getByText(/simulated without location/)).toBeVisible();
  await expect(p.locator("body")).not.toHaveAttribute(
    "data-location",
    "requested",
  );
  await speak(p, "close");
  await speak(p, "SOS");
  await speak(p, "with location");
  await expect(p.locator("body")).toHaveAttribute("data-location", "requested");
  await speak(p, "cancel");
  await expect(dialog).toBeHidden();
});

test("Live starts and stops on command, a spoken scene request runs local inference", async ({
  page: p,
}) => {
  const posts: string[] = [];
  p.on("request", (r) => {
    if (r.method() === "POST" && !r.url().endsWith("/api/account"))
      posts.push(r.url());
  });
  await open(p);
  const state = () =>
    p.evaluate(() => Reflect.get(window, "track")?.readyState);
  await speak(p, "Could you turn on the live camera now?");
  await expect.poll(state).toBe("live");
  await speak(p, "Turn off the live camera please");
  await expect.poll(state).toBe("ended");
  await speak(p, "Mere saamne kya dikh rha hai?");
  await expect(p.locator(".result").first()).toContainText("chair", {
    timeout: 40000,
  });
  await expect.poll(state).toBe("ended");
  expect(posts).toEqual([]);
});

test("Spoken OCR reads a camera label without an upload and can replay it", async ({
  page: p,
}) => {
  const requests: string[] = [];
  p.on("request", (r) => {
    if (/\/api\/(intent|analyze)/.test(r.url())) requests.push(r.url());
  });
  await open(p);
  await speak(p, "Could you read the words on this packet for me?");
  await expect(p.locator(".result").first()).toContainText("MANGO", {
    timeout: 30000,
  });
  await speak(p, "open settings");
  await speak(p, "read it again");
  await expect(p.locator("body")).toHaveAttribute("data-spoken", /MANGO/);
  expect(requests).toEqual([]);
});

test("Recognition failure releases the mic and typed navigation still works offline", async ({
  page: p,
  context,
}) => {
  await open(p);
  await p.getByRole("button", { name: "Talk", exact: true }).click();
  await p.evaluate(() => Reflect.get(window, "recognizer").onerror());
  await expect(p.getByText(/No voice input/)).toBeVisible();
  await expect(
    p.getByRole("button", { name: "Talk", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
  await context.setOffline(true);
  await speak(p, "open Ask Sanjaya");
  await p.getByLabel("Your question").fill("open settings");
  await p.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(p).toHaveURL(/#settings$/);
});

test("Local model generalizes multilingual phrases and rejects unclear requests", () => {
  const predict = (input: string) => recognizeCommand(input, pages);
  const cases = [
    ["Could you tell me what is in front of me right now?", "describe"],
    ["Please read the text on this bottle", "readText"],
    ["Could you tell me what is written on this sign?", "readText"],
    ["can you open the settings page please", "settings"],
    ["turn the live camera on", "startLive"],
    ["would you turn off the camera now", "stopLive"],
    ["talk a bit more slowly", "slower"],
    ["क्या मेरे सामने कुछ दिख रहा है", "describe"],
    ["कृपया इस बोतल का लेबल पढ़ो", "readText"],
    ["मुझे सेटिंग्स में ले जाओ", "settings"],
    ["कैमरा चालू कर दीजिए", "startLive"],
    ["थोड़ा धीरे बोलिए", "slower"],
    ["mere saamne kya dikh rha hai", "describe"],
    ["is bottle pe kya likha hai", "readText"],
    ["camera band kar dijiye", "stopLive"],
    ["thoda dheere bol", "slower"],
    ["could you open the read text screen", "text"],
  ];
  for (const [text, expected] of cases)
    expect(predict(text), text).toBe(expected);
  for (const text of [
    "don't turn on the camera",
    "read text and start live",
    "read text or describe",
    "start camera. stop camera",
    "कैमरा बंद मत करो",
    "camera chalu mat karo",
    "what is a camera",
    "where is the bottle",
    "what is the weather",
    "what is the price on this label",
    "yes with location",
    "send SOS now",
    "sign out",
    "delete all notes",
    "turn off the television",
    "write me a story",
    "how do i turn on the camera",
    "is it safe to cross the road",
    "read the price and delete it",
  ])
    expect([undefined, "clarify"], text).toContain(predict(text));
  expect(predict("SOS")).toBe("sos");
});

test("Offline microphone pack is explicit, private and works without a server", async ({
  page: p,
  context,
}) => {
  const intents: string[] = [];
  p.on("request", (r) => {
    if (r.url().includes("/api/intent")) intents.push(r.url());
  });
  await open(p, true);
  await speak(p, "could you open the settings page please");
  await p
    .getByRole("button", { name: "Check offline speech support", exact: true })
    .click();
  await expect(p.getByText("Language pack can be downloaded.")).toBeVisible();
  await p
    .getByRole("button", {
      name: "Download offline language pack",
      exact: true,
    })
    .click();
  await expect(p.getByText("Language pack ready.")).toBeVisible();
  await p
    .getByRole("button", { name: "Local-only microphone", exact: true })
    .click();
  await context.setOffline(true);
  await speak(p, "could you return to the home screen please");
  await expect(p).toHaveURL(/#home$/);
  await expect(p.locator("body")).toHaveAttribute("data-local-mic", "true");
  await speak(p, "do not turn on the camera");
  await expect(p).toHaveURL(/#home$/);
  expect(await p.evaluate(() => Reflect.get(window, "track"))).toBeUndefined();
  expect(intents).toEqual([]);
});

test("Unsupported local-only microphone never starts an online recognizer", async ({
  page: p,
}) => {
  await open(p);
  await speak(p, "open settings");
  await p
    .getByRole("button", { name: "Check offline speech support", exact: true })
    .click();
  await expect(
    p.getByText(/This browser does not provide offline recognition/),
  ).toBeVisible();
  await p
    .getByRole("button", { name: "Local-only microphone", exact: true })
    .click();
  await p.evaluate(() => Reflect.deleteProperty(window, "recognizer"));
  await p.getByRole("button", { name: "Talk", exact: true }).click();
  await expect(p.getByText(/Offline voice input unavailable/)).toBeVisible();
  expect(
    await p.evaluate(() => Reflect.get(window, "recognizer")),
  ).toBeUndefined();
});

test("Voice control reopens only after speech, navigates, changes language and stops itself", async ({
  page: p,
}) => {
  await open(p);
  const starts = () => p.locator("body").getAttribute("data-starts");
  await p
    .getByRole("button", { name: "Start voice control", exact: true })
    .click();
  await expect.poll(starts).toBe("1");
  await p.evaluate(() => {
    document.body.dataset.speechBusy = "true";
  });
  await dispatch(p, "open settings");
  await expect(p).toHaveURL(/#settings$/);
  await p.waitForTimeout(1300);
  expect(await starts()).toBe("1");
  await p.evaluate(() => {
    delete document.body.dataset.speechBusy;
  });
  await expect.poll(starts).toBe("2");
  await dispatch(p, "switch to hindi");
  await expect.poll(starts).toBe("3");
  await expect(p.locator("body")).toHaveAttribute("data-language", "hi-IN");
  await dispatch(p, "वापस");
  await expect(p).toHaveURL(/#home$/);
  await expect.poll(starts).toBe("4");
  await dispatch(p, "सुनना बंद करो");
  await expect(
    p.getByRole("button", { name: "आवाज़ से नियंत्रण शुरू करें" }),
  ).toHaveAttribute("aria-pressed", "false");
  await p.waitForTimeout(1300);
  expect(await starts()).toBe("4");
});

test("Voice session routes separate SOS confirmation safely and stops on timeout or hiding", async ({
  page: p,
}) => {
  await open(p);
  const starts = () => p.locator("body").getAttribute("data-starts");
  await p
    .getByRole("button", { name: "Start voice control", exact: true })
    .click();
  await dispatch(p, "SOS");
  const dialog = p.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect.poll(starts).toBe("2");
  await dispatch(p, "open settings");
  await expect(dialog).toBeVisible();
  await expect(p).not.toHaveURL(/#settings$/);
  await expect.poll(starts).toBe("3");
  await dispatch(p, "yes");
  await expect(dialog.getByText(/simulated without location/)).toBeVisible();
  await expect(p.locator("body")).not.toHaveAttribute(
    "data-location",
    "requested",
  );
  await expect.poll(starts).toBe("4");
  await dispatch(p, "close");
  await expect(dialog).toBeHidden();
  await expect.poll(starts).toBe("5");
  await p.evaluate(() =>
    Reflect.get(window, "recognizer").onerror({ error: "no-speech" }),
  );
  await expect(
    p.getByRole("button", { name: "Start voice control", exact: true }),
  ).toBeVisible();
  await p.waitForTimeout(1300);
  expect(await starts()).toBe("5");
  await p
    .getByRole("button", { name: "Start voice control", exact: true })
    .click();
  await expect.poll(starts).toBe("6");
  await p.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(
    p.getByRole("button", { name: "Start voice control", exact: true }),
  ).toBeVisible();
  await p.waitForTimeout(1300);
  expect(await starts()).toBe("6");
});

test("Voice control reads a label, answers a follow-up and saves the result without tapping again", async ({
  page: p,
}) => {
  await open(p);
  const starts = () => p.locator("body").getAttribute("data-starts");
  await p
    .getByRole("button", { name: "Start voice control", exact: true })
    .click();
  await dispatch(p, "read text");
  await expect(p.locator(".result").first()).toContainText("MANGO", {
    timeout: 30000,
  });
  // Wait for the response and automatic mic rearm, rather than assuming the exact number of camera guidance turns.
  await expect(
    p.getByRole("button", { name: "Stop listening", exact: true }),
  ).toBeVisible();
  const n = Number(await starts());
  await dispatch(p, "open Ask Sanjaya");
  await expect(p).toHaveURL(/#voice$/);
  await expect.poll(async () => Number(await starts())).toBeGreaterThan(n);
  await dispatch(p, "read again");
  await expect(p.locator("body")).toHaveAttribute("data-spoken", /MANGO/);
  await expect.poll(async () => Number(await starts())).toBeGreaterThan(n + 1);
  await dispatch(p, "go back");
  await expect(p).toHaveURL(/#text$/);
  // Revisiting a scan page clears its preview; read again via the camera.
  await expect.poll(async () => Number(await starts())).toBeGreaterThan(n + 2);
  await dispatch(p, "read text");
  await expect(p.locator(".result").first()).toContainText("MANGO", {
    timeout: 30000,
  });
  await expect(
    p.getByRole("button", { name: "Stop listening", exact: true }),
  ).toBeVisible();
  await dispatch(p, "save text");
  await expect(p).toHaveURL(/#activity$/);
  await expect(p.locator("main")).toContainText("MANGO");
});

test("Home returns from every workspace and announces an already active Home", async ({
  page: p,
}) => {
  await open(p);
  for (const page of destinations.filter((k) => k !== "home")) {
    await speak(p, "open " + pages[page][0]);
    await expect(p.locator("main")).toHaveAttribute("data-view", page, {
      timeout: 2500,
    });
    await speak(p, "Home");
    await expect(p.locator("main")).toHaveAttribute("data-view", "home", {
      timeout: 2500,
    });
    await expect(p.locator("body")).toHaveAttribute("data-spoken", /Home/, {
      timeout: 1500,
    });
  }
  await speak(p, "go home");
  await expect(p.locator(".announcement")).toContainText("already on Home");
  await speak(p, "open settings");
  await p.getByRole("button", { name: "Menu", exact: true }).click();
  await speak(p, "go back home");
  await expect(p).toHaveURL(/#home$/);
  await speak(p, "open settings");
  await speak(p, "Hindi");
  await speak(p, "संजय होम");
  await expect(p).toHaveURL(/#home$/);
  await expect(p.locator("body")).toHaveAttribute("data-spoken", /होम/);
});

test("Common voice transcripts route correctly and preserve intent boundaries", () => {
  for (const q of [
    "Home",
    "Go home",
    "home page",
    "homepage",
    "Go to the home screen",
    "go back home",
    "अरे संजय होम",
    "संजय होम",
    "होम पे जाओ",
    "होम पर वापस जाएं",
    "Home jao",
    "Sanjay, home!",
    "होम स्क्रीन",
    "घर वापस जाओ",
    "return home",
    "Take me home",
    "होम पर जाएँ",
  ])
    expect(recognizeCommand(q, pages), q).toBe("home");
  for (const q of [
    "don't go home",
    "home and start camera",
    "home or settings",
    "होम मत जाओ",
    "call home",
    "home address",
    "go home and send sos",
  ])
    expect([undefined, "clarify"], q).toContain(recognizeCommand(q, pages));
});

test("Hands-free sample demo reads, repeats, saves and returns home", async ({
  page: p,
}) => {
  await open(p);
  await p
    .getByRole("button", { name: "Start voice control", exact: true })
    .click();
  async function say(text: string) {
    await expect(
      p.getByRole("button", { name: "Stop listening", exact: true }),
    ).toBeVisible();
    await dispatch(p, text);
  }
  await say("Open read text");
  await expect(p).toHaveURL(/#text$/);
  await say("Try sample");
  await expect(p.locator('[data-voice="analyze"]')).toBeEnabled();
  await say("Analyze photo");
  await expect(p.locator(".result").first()).toContainText("MANGO", {
    timeout: 30000,
  });
  await say("Repeat");
  await expect(p.locator("body")).toHaveAttribute("data-spoken", /MANGO/);
  await say("Save text");
  await expect(p).toHaveURL(/#activity$/);
  await expect(p.locator("main")).toContainText("MANGO");
  await say("Go home");
  await expect(p).toHaveURL(/#home$/);
  await say("Stop listening");
  await expect(
    p.getByRole("button", { name: "Start voice control", exact: true }),
  ).toBeVisible();
});

test("Documented English and Hindi commands match their actions and contextual controls", () => {
  const actions = {
    text: ["Open Read text", "पाठ पढ़ें खोलें"],
    settings: ["Open settings", "सेटिंग्स खोलें", "सेटिंग खोलो"],
    readText: ["Read text", "पाठ पढ़ें", "रीड टेक्स्ट"],
    describe: ["What's in front of me?", "मेरे सामने क्या है?"],
    startLive: ["Start live", "लाइव शुरू करें", "लाइव चालू करो"],
    stopLive: ["Stop camera", "कैमरा रोकें", "लाइव बंद करो"],
    repeat: ["Repeat", "दोहराओ", "रिपीट"],
    slower: ["Slower", "धीरे बोलो"],
    faster: ["Faster", "तेज बोलो"],
    stop: ["Stop", "रुको"],
    hindi: ["Hindi", "हिंदी"],
    english: ["English", "अंग्रेज़ी"],
    back: ["Go back", "वापस", "गो बैक"],
    help: ["Help", "सहायता", "हेल्प"],
    sos: ["SOS", "एस ओ एस"],
  };
  const controls = {
    people: ["People only", "केवल लोग"],
    saveResult: ["Save text", "पाठ सहेजें", "सेव टेक्स्ट"],
    sections: ["Read in sections", "भागों में पढ़ें"],
    section: ["Read section", "भाग सुनें"],
    next: ["Next", "आगे"],
    sample: ["Try sample", "नमूना"],
    analyze: ["Analyze photo", "Analyse photo", "फ़ोटो जाँचें"],
    guided: ["Guided camera", "कैमरा मार्गदर्शन"],
    capture: ["Capture now", "फ़ोटो लें"],
  };
  for (const [action, phrases] of Object.entries(actions))
    for (const phrase of phrases)
      expect(recognizeCommand(phrase, pages), phrase).toBe(action);
  for (const [control, phrases] of Object.entries(controls))
    for (const phrase of phrases)
      expect(recognizeControl(phrase), phrase).toBe(control);
});
test("The latest recognition result wins and a speech network failure offers recovery", async ({
  page: p,
}) => {
  await open(p);
  await speak(p, "open settings");
  const talk = p.getByRole("button", { name: "Talk", exact: true });
  await talk.click();
  await p.evaluate(() =>
    Reflect.get(window, "recognizer").onresult({
      resultIndex: 1,
      results: [[{ transcript: "settings" }], [{ transcript: "home" }]],
    }),
  );
  await expect(p).toHaveURL(/#home$/);
  await talk.click();
  await p.evaluate(() =>
    Reflect.get(window, "recognizer").onerror({ error: "network" }),
  );
  await expect(p.locator(".announcement")).toContainText(
    "Speech service unavailable",
  );
  await expect(talk).toHaveAttribute("aria-pressed", "false");
});

test("Extended listening recovers from silence, ignores paused commands and stops on request", async ({
  page: p,
}) => {
  await open(p);
  const start = p.getByRole("button", {
    name: "Start voice control",
    exact: true,
  });
  const listening = p.getByRole("button", {
    name: "Stop listening",
    exact: true,
  });
  await start.click();
  async function say(text: string) {
    await expect(listening).toBeVisible();
    await dispatch(p, text);
  }
  await say("Keep listening");
  await expect(listening).toBeVisible();
  await p.evaluate(() =>
    Reflect.get(window, "recognizer").onerror({ error: "no-speech" }),
  );
  await say("Pause commands");
  await say("open settings");
  await expect(listening).toBeVisible();
  await expect(p).not.toHaveURL(/#settings$/);
  await say("Hey Sanjaya");
  await say("open settings");
  await expect(p).toHaveURL(/#settings$/);
  await say("सुनते रहो");
  await say("सुनना बंद करो");
  await expect(start).toBeVisible();
});
test("Cloudflare intent needs matching consent and validates one allowed action", async () => {
  const originalFetch = global.fetch;
  const vars = {
    SANJAYA_ENABLE_CLOUD_INTENT: "true",
    SANJAYA_INTENT_PROVIDER: "cloudflare",
    CLOUDFLARE_ACCOUNT_ID: "a".repeat(32),
    CLOUDFLARE_AI_TOKEN: "test-only",
  };
  const old = { ...process.env };
  let calls = 0,
    output: unknown = { action: "settings" },
    payload,
    auth,
    url;
  async function request(
    transcript: string,
    provider = "cloudflare",
    currentPage = "home",
    availableControls?: string[],
  ) {
    const body = JSON.stringify({
      transcript,
      currentPage,
      lang: "hi",
      availableControls,
    });
    const response = await POST(
      new Request("https://example.org/api/intent", {
        method: "POST",
        headers: {
          "x-intent-consent": provider,
          "content-length": String(Buffer.byteLength(body)),
          "content-type": "application/json",
        },
        body,
      }),
    );
    return (await response.json()).tool;
  }
  try {
    Object.assign(process.env, vars);
    global.fetch = async (input, init) => {
      calls++;
      auth = new Headers(init?.headers).get("authorization");
      url = String(input);
      payload = JSON.parse(String(init?.body)).messages[1].content;
      return Response.json({ success: true, result: { response: output } });
    };
    const phrase = "could you start watching?";
    expect(await request("go home")).toBe("home");
    expect(await request(phrase, "anthropic")).toBe("clarify");
    expect(await request(phrase, "")).toBe("clarify");
    expect(calls).toBe(0);
    expect(await request(phrase)).toBe("settings");
    expect(calls).toBe(1);
    expect(auth).toBe("Bearer test-only");
    expect(url).toContain(
      "api.cloudflare.com/client/v4/accounts/" +
        vars.CLOUDFLARE_ACCOUNT_ID +
        "/ai/run/",
    );
    expect(JSON.parse(String(payload))).toEqual({
      transcript: phrase,
      currentPage: "home",
      lang: "hi",
    });
    output = JSON.stringify({ action: "readText" });
    expect(await request(phrase)).toBe("readText");
    for (output of [
      { action: "confirm" },
      { action: "settings", second: "sos" },
      "bad JSON",
      null,
    ])
      expect(await request(phrase)).toBe("clarify");
    output = { action: "control:analyze" };
    expect(await request(phrase, "cloudflare", "text", ["analyze"])).toBe(
      "control:analyze",
    );
    expect(await request(phrase, "cloudflare", "text", ["sample"])).toBe(
      "clarify",
    );
    expect(await request(phrase, "cloudflare", "home", ["analyze"])).toBe(
      "clarify",
    );
    expect(await request("Analyze photo", "", "text", ["analyze"])).toBe(
      "control:analyze",
    );
    expect(await request(phrase, "cloudflare", "text", ["speech"])).toBe(
      "clarify",
    );
    global.fetch = async () => new Response("", { status: 429 });
    expect(await request(phrase)).toBe("clarify");
  } finally {
    global.fetch = originalFetch;
    for (const k of Object.keys(vars))
      if (old[k] === undefined) delete process.env[k];
      else process.env[k] = old[k];
  }
});

test("Online commands require a second turn and allow spoken opt-out", async ({
  page: p,
}) => {
  test.skip(
    process.env.SANJAYA_TEST_CLOUDFLARE !== "true",
    "Requires the Cloudflare fixture server",
  );
  let calls = 0,
    consent = "";
  await p.route("**/api/intent", async (route) => {
    calls++;
    consent = route.request().headers()["x-intent-consent"];
    await route.fulfill({ json: { tool: "settings" } });
  });
  await open(p);
  await p
    .getByRole("button", { name: "Start voice control", exact: true })
    .click();
  const listening = p.getByRole("button", {
    name: "Stop listening",
    exact: true,
  });
  async function say(text: string) {
    await expect(listening).toBeVisible();
    await dispatch(p, text);
  }
  await say("allow online commands");
  await say("could you start watching?");
  await say("enable online commands");
  await expect(p.locator(".announcement")).toContainText(
    "Cloudflare Workers AI",
  );
  await say("cancel");
  await say("could you start watching?");
  await say("enable online commands");
  expect(calls).toBe(0);
  await say("allow online commands");
  await say("go home");
  expect(calls).toBe(0);
  await say("could you start watching?");
  await expect(p.locator(".announcement")).toContainText(
    "AI suggests: Settings",
  );
  await expect(p).not.toHaveURL(/#settings$/);
  await say("confirm command");
  await expect(p).toHaveURL(/#settings$/);
  expect(consent).toBe("cloudflare");
  await say("disable online commands");
  await say("could you start watching?");
  await say("stop listening");
  expect(calls).toBe(1);
});

test("Contextual AI controls act on the visible photo and typed commands work without the mic", async ({
  page: p,
}) => {
  test.skip(
    process.env.SANJAYA_TEST_CLOUDFLARE !== "true",
    "Requires Cloudflare fixture",
  );
  let calls = 0;
  const requests: Array<{ transcript: string; availableControls?: string[] }> =
    [];
  await p.route("**/api/intent", async (route) => {
    calls++;
    const data = route.request().postDataJSON();
    requests.push(data);
    let tool = "clarify";
    if (data.transcript === "load the demonstration asset")
      tool = "control:sample";
    else if (data.transcript === "process the selected photograph")
      tool = "control:analyze";
    else if (data.transcript === "keep this result for later")
      tool = "control:saveResult";
    else if (data.transcript === "change this please") tool = "control:flip";
    else {
      await route.fulfill({ status: 429, body: "" });
      return;
    }
    await route.fulfill({ json: { tool } });
  });
  await open(p);
  const form = p.locator(".voice-control details");
  await form.getByText("Type a command", { exact: true }).click();
  const input = form.getByRole("textbox", { name: "Command" });
  async function type(text: string) {
    await input.fill(text);
    await form.getByRole("button", { name: "Run command" }).click();
  }
  await type("Open read text");
  await expect(p).toHaveURL(/#text$/);
  await type("enable online commands");
  await type("allow online commands");
  // Regression for the production model erroneously opening Live detection.
  await type("use the built-in example image");
  await expect(p.locator('[data-voice="analyze"]')).toBeEnabled();
  expect(calls).toBe(0);
  await type("Go home");
  await type("Open read text");
  await type("load the demonstration asset");
  await expect(p.locator(".announcement")).toContainText(
    "AI suggests: Try sample",
  );
  await expect(p.locator('[data-voice="analyze"]')).toBeDisabled();
  await type("confirm command");
  await expect(p.locator('[data-voice="analyze"]')).toBeEnabled();
  expect(requests.at(-1)?.availableControls).toContain("sample");
  expect(requests.at(-1)?.availableControls).not.toContain("saveResult");
  await type("change this please");
  await expect(p.locator(".announcement")).toContainText("could not identify");
  await type("process the selected photograph");
  await expect(p.locator(".announcement")).toContainText(
    "AI suggests: Analyze photo",
  );
  await type("cancel");
  await expect(p.locator(".announcement")).toContainText("AI command canceled");
  await type("confirm command");
  await expect(p.locator(".announcement")).toContainText(
    "No AI command waiting",
  );
  await type("process the selected photograph");
  await expect(p.locator(".announcement")).toContainText(
    "AI suggests: Analyze photo",
  );
  await type("confirm command");
  await expect(p.locator(".result").first()).toContainText("MANGO", {
    timeout: 30000,
  });
  await type("something unfamiliar xyz");
  await expect(p.locator(".announcement")).toContainText("could not identify");
  await type("keep this result for later");
  await expect(p.locator(".announcement")).toContainText(
    "AI suggests: Save text",
  );
  await type("confirm command");
  await expect(p).toHaveURL(/#activity$/);
  await expect(p.locator("main")).toContainText("MANGO");
  await type("Go home");
  await expect(p).toHaveURL(/#home$/);
  expect(calls).toBe(6);
});

test("Ask Sanjaya keeps ordinary questions local and routes explicit command requests", async ({
  page: p,
}) => {
  test.skip(
    process.env.SANJAYA_TEST_CLOUDFLARE !== "true",
    "Requires Cloudflare fixture",
  );
  let calls = 0;
  await p.route("**/api/intent", async (route) => {
    calls++;
    expect(route.request().postDataJSON().transcript).toBe(
      "could you start watching?",
    );
    await route.fulfill({ json: { tool: "settings" } });
  });
  await open(p);
  await speak(p, "enable online commands");
  await speak(p, "allow online commands");
  await speak(p, "open Ask Sanjaya");
  await expect(p).toHaveURL(/#voice$/);
  const input = p.getByLabel("Your question");
  const ask = p.getByRole("button", { name: "Ask", exact: true });
  await input.fill("could you start watching?");
  await ask.click();
  await expect(p).toHaveURL(/#voice$/);
  expect(calls).toBe(0);
  await input.fill("Command could you start watching?");
  await ask.click();
  await expect(p.locator(".announcement")).toContainText(
    "AI suggests: Settings",
  );
  await input.fill("confirm command");
  await ask.click();
  await expect(p).toHaveURL(/#settings$/);
  expect(calls).toBe(1);
});

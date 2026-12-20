import { test, expect, type Page } from "@playwright/test";
import {
  destinations,
  localCommand,
  isCommand,
} from "../src/services/commands";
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
    key = process.env.ANTHROPIC_API_KEY;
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
    expect(calls).toBe(0);
    expect(await (await send("could you start watching?")).json()).toEqual({
      tool: "startLive",
    });
    action = "confirm";
    expect(await (await send("please confirm this")).json()).toEqual({
      tool: "clarify",
    });
    global.fetch = async () => {
      throw Error("offline");
    };
    expect(await (await send("unknown")).json()).toEqual({ tool: "clarify" });
  } finally {
    global.fetch = original;
    if (key === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = key;
  }
});

async function open(page: Page) {
  await page.addInitScript(() => {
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
          document.body.dataset.language = this.lang;
          Reflect.set(window, "recognizer", this);
          this.onstart();
        }
        abort() {}
      },
    );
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
  });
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
  await speak(p, "start live");
  await expect.poll(state).toBe("live");
  await speak(p, "stop live");
  await expect.poll(state).toBe("ended");
  await speak(p, "kya mere saamne kuch hai");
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
  await speak(p, "read text");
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

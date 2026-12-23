import { test, expect, Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";
import { answer, reading } from "../src/services/lens";
const open = async (p: Page) => {
  await p.goto("/");
  await p.getByText("Get started").click();
};
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const sample = async (p: Page) => {
  await button(p, "Try sample").click();
  await button(p, "Analyze photo").click();
};

test("real inference, changed scene, exact OCR, blank images and bad uploads", async ({
  request,
}) => {
  const scene = readFileSync("public/scene.jpg");
  const send = (buffer: Buffer, mode = "scene", mimeType = "image/jpeg") =>
    request.post("/api/analyze", {
      multipart: { mode, image: { buffer, name: "sample", mimeType } },
    });
  const a = await (await send(scene)).json();
  expect(a.objects).toEqual(
    expect.arrayContaining(["bottle", "cup", "chair", "dining table"]),
  );
  expect(answer("where is the bottle?", a, false)).toContain("right");
  expect(answer("what is on the table?", a, false)).toContain("bottle");
  expect(answer("where is the bus?", a, false)).toContain("new one");
  const b = await (await send(await sharp(scene).flop().toBuffer())).json();
  expect(b.speech).not.toBe(a.speech);
  expect(answer("where is the bottle?", b, false)).toContain("left");
  const blank = await sharp({
    create: { width: 400, height: 400, channels: 3, background: "white" },
  })
    .jpeg()
    .toBuffer();
  expect((await (await send(blank)).json()).unclear).toBe(true);
  expect(await (await send(blank, "text")).json()).toMatchObject({
    text: "",
    unclear: true,
  });
  expect(
    (
      await (
        await send(readFileSync("public/label.png"), "text", "image/png")
      ).json()
    ).text,
  ).toBe("MANGO JUICE\n250 ml");
  expect((await send(Buffer.from("oops"))).status()).toBe(400);
  expect((await send(scene, "unknown")).status()).toBe(400);
  expect((await send(scene, "scene", "image/png")).status()).toBe(415);
  expect((await send(Buffer.alloc(4000001))).status()).toBe(413);
  expect(reading.safeParse({ text: 12, unclear: false }).success).toBe(false);
});
test("gallery, contextual questions, English and Hindi speech control", async ({
  page: p,
}) => {
  const speech: string[] = [];
  await p.exposeFunction("logSpeech", (s: string) => speech.push(s));
  await p.addInitScript(() => {
    const log = (window as unknown as { logSpeech: (s: string) => void })
      .logSpeech;
    speechSynthesis.speak = (u) => log(u.lang + u.text);
    speechSynthesis.cancel = () => log("STOP");
    speechSynthesis.getVoices = () => [];
  });
  await open(p);
  await p.locator(".scene").click();
  await p.getByLabel("Gallery").setInputFiles("public/scene.jpg");
  await button(p, "Analyze photo").click();
  await expect(p.locator(".result")).toContainText("chair");
  await button(p, "Play again").click();
  await button(p, "Stop speech").click();
  await expect
    .poll(() => speech.filter((s) => s.startsWith("en-IN")).length)
    .toBe(2);
  expect(speech.at(-1)).toBe("STOP");
  await p.locator(".ask").click();
  await button(p, "Where is the bottle?").click();
  await expect(p.locator(".answer")).toContainText("right");
  await button(p, "Repeat in Hindi").click();
  await expect(p.locator(".answer")).toContainText("कुर्सी");
  await expect
    .poll(() => speech.some((s) => s.startsWith("hi-IN")))
    .toBeTruthy();
  await button(p, "हिन्दी").click();
  await expect(p.locator("html")).toHaveAttribute("lang", "hi");
  await button(p, "होम").click();
  await p.locator(".text").click();
  await button(p, "नमूना आज़माएँ").click();
  await button(p, "फ़ोटो जाँचें").click();
  await expect(p.locator(".result")).toHaveText("MANGO JUICE 250 ml");
});
test("network error, retry and SOS interrupts pending analysis", async ({
  page: p,
}) => {
  await open(p);
  await p.locator(".text").click();
  await p.route("**/api/analyze", (r) => r.abort(), { times: 1 });
  await button(p, "Sanjaya server").click();
  await sample(p);
  await expect(p.getByText(/Couldn’t analyze/)).toBeVisible();
  await p.route(
    "**/api/analyze",
    async (r) => {
      await new Promise((resolve) => setTimeout(resolve, 800));
      await r.continue();
    },
    { times: 1 },
  );
  await button(p, "Analyze photo").click();
  await button(p, "SOS demo").click();
  await button(p, "Cancel").click();
  await expect(p.getByText("Analysis canceled.")).toBeVisible();
  await button(p, "Analyze photo").click();
  await expect(p.locator(".result")).toContainText("250 ml");
});
test("keyboard, focus, consent, timeout, retry, denial, cancellation and coordinate isolation", async ({
  page: p,
}) => {
  const requests: string[] = [];
  p.on("request", (r) => requests.push(r.url() + (r.postData() || "")));
  await p.addInitScript(() => {
    let n = 0;
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: (ok: Function, no: Function) => {
          document.body.dataset.calls = String(++n);
          if (n === 1) return no({ code: 3 });
          if (n === 3) return no({ code: 1 });
          setTimeout(
            () => ok({ coords: { latitude: 12.3456, longitude: 78.9123 } }),
            300,
          );
        },
      },
    });
  });
  await open(p);
  const sos = button(p, "SOS demo"),
    confirm = button(p, "Confirm with location");
  await sos.focus();
  await p.keyboard.press("Enter");
  await expect(button(p, "Cancel")).toBeFocused();
  await p.keyboard.press("Escape");
  await expect(sos).toBeFocused();
  expect(await p.locator("body").getAttribute("data-calls")).toBeNull();
  await sos.click();
  await confirm.click();
  await expect(p.getByText(/timed out/)).toBeVisible();
  await button(p, "Retry location").click();
  await expect(confirm).toHaveCount(0);
  await expect(p.getByText("12.3456, 78.9123")).toBeVisible();
  await button(p, "Close").click();
  await expect(p.getByText("12.3456, 78.9123")).toHaveCount(0);
  await sos.click();
  await confirm.click();
  await expect(p.getByText("Location denied. No alert sent.")).toBeVisible();
  await button(p, "Simulate without location").click();
  await expect(
    p.getByText("Demo alert simulated without location. No message was sent."),
  ).toBeVisible();
  await button(p, "Close").click();
  await sos.click();
  await confirm.click();
  await button(p, "Cancel").click();
  await p.waitForTimeout(450);
  await sos.click();
  await expect(confirm).toBeVisible();
  await expect(p.locator("body")).toHaveAttribute("data-calls", "4");
  expect(requests.join("")).not.toMatch(/12\.3456|78\.9123/);
});
test("axe, mobile, keyboard and 200 percent reflow", async ({ page: p }) => {
  await open(p);
  for (const width of [320, 390, 640, 1280]) {
    await p.setViewportSize({ width, height: 800 });
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  await p.evaluate(() => (document.body.style.zoom = "200%"));
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(1280);
  await p.locator(".scene").focus();
  await p.keyboard.press("Enter");
  await expect(p.getByLabel("Camera")).toBeAttached();
  for (const screen of ["capture", "sos"]) {
    if (screen === "sos") await button(p, "SOS demo").click();
    const audit = await new AxeBuilder({ page: p }).analyze();
    expect(
      audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    ).toEqual([]);
  }
});

test("camera file control, consent boundary, unavailable Hindi voice and persisted preferences", async ({
  page: p,
}) => {
  const requests: string[] = [];
  p.on("request", (r) => {
    if (r.url().includes("/api/analyze")) requests.push(r.url());
  });
  await p.addInitScript(() => {
    speechSynthesis.getVoices = () => [
      { lang: "en-US" } as SpeechSynthesisVoice,
    ];
  });
  await open(p);
  await p.locator(".scene").click();
  const camera = p.getByLabel("Camera");
  await expect(camera).toHaveAttribute("capture", "environment");
  await camera.setInputFiles("public/scene.jpg");
  await expect(button(p, "Analyze photo")).toBeEnabled();
  expect(requests).toHaveLength(0);
  await button(p, "हिन्दी").click();
  await button(p, "फ़ोटो जाँचें").click();
  await expect(p.getByText(/हिंदी आवाज़ उपलब्ध नहीं/)).toBeVisible();
  expect(requests).toHaveLength(0);
  await button(p, "होम").click();
  await button(p, "आवाज़ चालू").click();
  await p.reload();
  await expect(button(p, "आवाज़ बंद")).toBeVisible();
});
test("unclear transcription and missing speech API expose text and recovery", async ({
  page: p,
}) => {
  await p.addInitScript(() =>
    Object.defineProperty(window, "speechSynthesis", { value: undefined }),
  );
  await open(p);
  await p.route("**/api/analyze", (r) =>
    r.fulfill({
      json: {
        unclear: true,
        mode: "text",
        text: "[unclear] ml",
        provider: "Test fixture",
      },
    }),
  );
  await p.locator(".text").click();
  await button(p, "Sanjaya server").click();
  await sample(p);
  await expect(p.locator(".result")).toHaveText("[unclear] ml");
  await expect(p.getByText(/Some details are uncertain/)).toBeVisible();
  await button(p, "Play again").click();
  await expect(p.getByText(/Speech unavailable/)).toBeVisible();
  await button(p, "Another photo").click();
  await expect(button(p, "Analyze photo")).toBeDisabled();
});

test("tiny light and dark screenshots and compact receipt stay private", async ({
  page: p,
}) => {
  const uploads: string[] = [];
  p.on("request", (r) => {
    if (r.method() === "POST" && !r.url().endsWith("/api/account"))
      uploads.push(r.url());
  });
  await open(p);
  await p.locator(".text").click();
  for (const [size, fg, bg, lines] of [
    [9, "black", "white", ["hello"]],
    [10, "white", "#101018", ["hello"]],
    [14, "#191919", "white", ["Invoice 0248", "Tea bags 25 g", "Total 145.50"]],
  ] as const) {
    const buffer = await sharp(
      Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="750"><rect width="1200" height="750" fill="' +
          bg +
          '"/><g font-family="Arial" font-size="' +
          size +
          '" fill="' +
          fg +
          '">' +
          lines
            .map(
              (w, i) =>
                '<text x="80" y="' + (120 + i * 22) + '">' + w + "</text>",
            )
            .join("") +
          "</g></svg>",
      ),
    )
      .png()
      .toBuffer();
    await p
      .getByLabel("Gallery")
      .setInputFiles({ name: "text.png", mimeType: "image/png", buffer });
    await button(p, "Analyze photo").click();
    await expect(p.locator(".result")).toBeVisible();
    if (process.env.CI)
      writeFileSync(
        test.info().outputPath("generated-" + size + ".png"),
        buffer,
      );
    expect((await p.locator(".result").innerText()).replace(/\s/g, "")).toEqual(
      lines.join("").replace(/\s/g, ""),
    );
    await button(p, "Another photo").click();
  }
  expect(uploads).toEqual([]);
});
test("private color, magnifier and QR reader do not navigate", async ({
  page: p,
}) => {
  await open(p);
  await p.locator(".pocket").click();
  const input = p.getByLabel("Gallery");
  await input.setInputFiles({
    name: "red.png",
    mimeType: "image/png",
    buffer: await sharp({
      create: { width: 320, height: 320, channels: 3, background: "red" },
    })
      .png()
      .toBuffer(),
  });
  await button(p, "Center color").click();
  await expect(p.getByText(/Approximate center color: red/)).toBeVisible();
  await p.getByRole("slider").fill("2");
  await expect(p.locator(".inspection img")).toHaveCSS("width", /\d+px/);
  await input.setInputFiles("docs/phone.png");
  await button(p, "Scan code").click();
  await expect(
    p.getByText(/Code contents: https:\/\/sanjaya-dvlarpers/),
  ).toBeVisible();
  expect(new URL(p.url()).pathname).toBe("/");
});
test("cloud authorization and origin checks", async ({ request }) => {
  const image = {
    buffer: readFileSync("public/scene.jpg"),
    name: "a.jpg",
    mimeType: "image/jpeg",
  };
  expect(
    (
      await request.post("/api/analyze", {
        headers: { "x-cloud-consent": "gemini" },
        multipart: { image, mode: "scene" },
      })
    ).status(),
  ).toBe(401);
  expect(
    (
      await request.post("/api/analyze", {
        headers: { Origin: "https://unrelated.invalid" },
        multipart: { image, mode: "scene" },
      })
    ).status(),
  ).toBe(403);
});

test("crop gates upload and submits only the selected pixels", async ({
  page: p,
}) => {
  await open(p);
  await p.locator(".text").click();
  await button(p, "Try sample").click();
  await p.getByText("Crop or rotate before analysis", { exact: true }).click();
  await p.getByRole("slider").fill("2");
  await expect(button(p, "Analyze photo")).toBeDisabled();
  await button(p, "Apply crop").click();
  await expect(p.getByText("Preview updated.")).toBeVisible();
  await expect(button(p, "Analyze photo")).toBeEnabled();
  await button(p, "Sanjaya server").click();
  const sent = p.waitForRequest((r) => r.url().endsWith("/api/analyze"));
  let bytes: Buffer | undefined;
  await p.exposeFunction("checkPixels", (data: string) => {
    bytes = Buffer.from(data, "base64");
  });
  await p.evaluate(() => {
    const submit = window.fetch.bind(window);
    window.fetch = async (url, init) => {
      if (String(url) === "/api/analyze" && init?.body instanceof FormData) {
        const file = init.body.get("image") as File;
        const reader = new FileReader();
        const encoded = new Promise<string>(
          (resolve) =>
            (reader.onload = () =>
              resolve(String(reader.result).split(",")[1])),
        );
        reader.readAsDataURL(file);
        await (
          window as unknown as { checkPixels: (data: string) => Promise<void> }
        ).checkPixels(await encoded);
      }
      return submit(url, init);
    };
  });
  await button(p, "Analyze photo").click();
  const request = await sent;
  const info = await sharp(bytes!).metadata();
  expect([info.width, info.height]).toEqual([450, 255]);
  expect(info.exif).toBeUndefined();
  expect(request.headers()["x-cloud-consent"]).toBeUndefined();
});

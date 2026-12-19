import { test, expect } from "@playwright/test";
test("Live camera uses real local inference, speaks once, stops on SOS and handles refusal", async ({
  page: p,
}) => {
  test.setTimeout(120000);
  const uploads: string[] = [];
  p.on("request", (r) => {
    if (r.method() === "POST" && !r.url().includes("/api/account"))
      uploads.push(r.url());
  });
  await p.addInitScript(() => {
    const w = window as typeof window & {
      track?: MediaStreamTrack;
      spoken: string[];
    };
    w.spoken = [];
    speechSynthesis.speak = (u) => w.spoken.push(u.text);
    navigator.mediaDevices.getUserMedia = async (c) => {
      if (w.track || c?.audio)
        throw new DOMException("Denied", "NotAllowedError");
      const img = new Image();
      img.src = "/scene.jpg";
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 800;
      canvas.height = 540;
      const ctx = canvas.getContext("2d")!;
      const stream = canvas.captureStream(8);
      w.track = stream.getVideoTracks()[0];
      const timer = setInterval(() => {
        if (!stream.active) clearInterval(timer);
        else {
          if (Reflect.get(window, "mirror"))
            ctx.setTransform(-1, 0, 0, 1, 800, 0);
          ctx.drawImage(img, 0, 0, 800, 540);
        }
      }, 120);
      return stream;
    };
  });
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).click();
  if (process.env.PEOPLE)
    await p.route("**/scene.jpg", (r) =>
      r.fulfill({ path: "tmp/people.jpg", contentType: "image/jpeg" }),
    );
  await p.goto(process.env.SITE || "/");
  await click("Get started");
  await p.locator(".liveLink").click();
  expect(await p.evaluate(() => "track" in window)).toBe(false);
  if (process.env.PEOPLE) await click("People only");
  await click("Start camera");
  await expect(p.locator(".live .answer")).toContainText(
    process.env.PEOPLE ? /person/ : /chair|bottle|cup/,
    { timeout: 75000 },
  );
  await expect(p.locator(".feed span").first()).toBeVisible();
  await p.waitForTimeout(6000);
  expect(
    await p.evaluate(
      () =>
        Reflect.get(window, "spoken").filter((s: string) =>
          /chair|bottle|cup|person/.test(s),
        ).length,
    ),
  ).toBe(1);
  if (!process.env.PEOPLE) {
    await expect(p.locator(".live .answer")).toContainText("chair on the left");
    await p.evaluate(() => Reflect.set(window, "mirror", true));
    await expect(p.locator(".live .answer")).toContainText(
      "chair on the right",
    );
    await expect
      .poll(() =>
        p.evaluate(() =>
          Reflect.get(window, "spoken").some((s: string) =>
            s.includes("chair on the right"),
          ),
        ),
      )
      .toBeTruthy();
  }
  await click("Demo SOS");
  expect(await p.evaluate(() => Reflect.get(window, "track").readyState)).toBe(
    "ended",
  );
  await click("Cancel");
  await click("Start camera");
  await expect(p.locator(".live .answer")).toContainText("denied");
  expect(uploads).toEqual([]);
});

test("Closing or hiding Live releases tracks even with a late permission grant", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const stream = document.createElement("canvas").captureStream();
      Reflect.set(window, "track", stream.getVideoTracks()[0]);
      await new Promise((resolve) => setTimeout(resolve, 450));
      return stream;
    };
  });
  await p.goto(process.env.SITE || "/");
  await p.locator(".liveLink").click();
  const start = p.getByRole("button", { name: "Start camera" });
  const ended = () =>
    p.evaluate(() => Reflect.get(window, "track")?.readyState);
  await start.click();
  await p.getByRole("button", { name: "Stop camera" }).click();
  await expect.poll(ended).toBe("ended");
  await start.click();
  await expect.poll(ended).toBe("live");
  await p.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(ended).toBe("ended");
  await expect(start).toBeVisible();
});

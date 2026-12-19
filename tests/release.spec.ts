import { test, expect, type Page } from "@playwright/test";
const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).click();
const base = process.env.SITE || "/";
test("PDF pages, text search, bookmarks, export and voice navigation", async ({
  page: p,
  context,
}) => {
  const pdf = await context.newPage();
  await pdf.setContent(
    '<p style="break-after:page">Garden notes</p><p>Water at noon</p>',
  );
  const buffer = await pdf.pdf();
  await pdf.close();
  const posts: string[] = [];
  p.on("request", (r) => {
    if (r.method() === "POST" && !r.url().endsWith("/api/account"))
      posts.push(r.url());
  });
  await p.goto(base + "#text");
  await p
    .getByLabel("PDF or multiple pages")
    .setInputFiles({ name: "two.pdf", mimeType: "application/pdf", buffer });
  await expect(p.locator(".result").first()).toContainText("Garden notes");
  await expect(p.locator(".result").first()).toContainText("Water at noon");
  await p.getByText("Read in sections", { exact: true }).click();
  await p.getByLabel("Find in document").fill("water");
  await p.getByRole("button", { name: /Water at noon/ }).click();
  await click(p, "Mark this section");
  const download = p.waitForEvent("download");
  await click(p, "Download text");
  expect((await download).suggestedFilename()).toBe("sanjaya.txt");
  await click(p, "Save text");
  await click(p, "Bookmark");
  await p.getByLabel("Tag", { exact: true }).fill("plants");
  await p.getByLabel("Search saved text, titles and tags").fill("plants");
  await expect(p.locator("article")).toHaveCount(1);
  await click(p, "Home tab");
  await p.locator(".ask:not(.pocket)").click();
  await p.getByLabel("Your question").fill("which page mentions water?");
  await click(p, "Ask");
  await expect(p.locator(".answer").last()).toContainText("Page 2");
  await p.getByLabel("Your question").fill("read page 2");
  await click(p, "Ask");
  await expect(p.locator(".answer").last()).toContainText("Water at noon");
  await p.getByLabel("Your question").fill("open pocket tools");
  await click(p, "Ask");
  await expect(p).toHaveURL(/#tools$/);
  await p.goBack();
  await expect(p.getByLabel("Your question")).toBeVisible();
  expect(posts).toEqual([]);
});
test("Guided camera gives feedback and stops before review", async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    speechSynthesis.speak = () => {};
    navigator.mediaDevices.getUserMedia = async () => {
      const c = document.createElement("canvas");
      c.width = 640;
      c.height = 480;
      const ctx = c.getContext("2d")!;
      const s = c.captureStream(12);
      Reflect.set(window, "coachTrack", s.getVideoTracks()[0]);
      const id = setInterval(() => {
        if (!s.active) clearInterval(id);
        ctx.fillStyle = "black";
        ctx.fillRect(0, 0, 640, 480);
      }, 75);
      return s;
    };
  });
  await p.goto(base + "#scene");
  await click(p, "Guided camera");
  await expect(p.locator(".coach")).toContainText("Too dark");
  await click(p, "Capture now");
  await expect(p.getByRole("button", { name: "Analyze photo" })).toBeEnabled();
  expect(
    await p.evaluate(() => Reflect.get(window, "coachTrack").readyState),
  ).toBe("ended");
  await click(p, "Home tab");
  await p.locator(".scene").click();
  await click(p, "Guided camera");
  await expect(p.locator(".coach")).toContainText("Too dark");
  await click(p, "Demo SOS");
  expect(
    await p.evaluate(() => Reflect.get(window, "coachTrack").readyState),
  ).toBe("ended");
});
test("Two image pages stay in order", async ({ page: p }) => {
  test.setTimeout(90000);
  await p.goto(base + "#text");
  await p
    .getByLabel("PDF or multiple pages")
    .setInputFiles(["public/label.png", "public/label.png"]);
  await expect(p.locator(".result").first()).toContainText(
    /Page 1.*MANGO.*Page 2.*MANGO/s,
    { timeout: 60000 },
  );
});

test("Locked notes hide saved contents and require the passphrase", async ({
  page: p,
}) => {
  await p.goto(base + "#text");
  await click(p, "Try sample");
  await click(p, "Analyze photo");
  await click(p, "Save text");
  await p.getByText("Protect this note").click();
  await p.getByLabel("Note passphrase").fill("sample-test-only-512");
  await click(p, "Lock note");
  await expect(p.getByText("Locked note", { exact: true })).toBeVisible();
  expect(
    await p.evaluate(() => sessionStorage.getItem("sj-memory-guest")),
  ).not.toContain("MANGO");
  await p.reload();
  await p.getByLabel("Note passphrase").fill("sample-test-only-512");
  await p.getByLabel("Note passphrase").fill("wrong-test-key-987");
  await click(p, "Unlock");
  await expect(p.getByText(/Could not open or protect/)).toBeVisible();
  await p.getByLabel("Note passphrase").fill("sample-test-only-512");
  await click(p, "Unlock");
  await expect(p.locator(".result")).toContainText("MANGO");
  await click(p, "Lock again");
  await expect(p.locator(".result")).toHaveCount(0);
});

test("Opt-in offline shell after reload", async ({ page: p, context }) => {
  await p.goto(base + "#settings");
  await click(p, "Save offline backup");
  await expect(p.getByText("App screen saved.")).toBeVisible();
  await context.setOffline(true);
  try {
    await p.reload();
    await expect(p.getByText("App screen saved.")).toBeVisible();
    await click(p, "Home tab");
    await expect(p.locator(".liveLink")).toBeVisible();
  } finally {
    await context.setOffline(false);
  }
});
test("Compare two scenes and clear baseline", async ({ page: p }) => {
  await p.goto(base + "#scene");
  for (let n = 0; n < 2; n++) {
    await click(p, "Try sample");
    await click(p, "Analyze photo");
    await expect(p.locator(".result")).toContainText("chair");
    if (!n) {
      await click(p, "Use for comparison");
      await click(p, "Another photo");
    }
  }
  await p.locator(".ask").click();
  await click(p, "Compare photos");
  await expect(p.locator(".answer")).toContainText("counts match");
});

test("Document marks reopen on the same text and can be removed", async ({
  page: p,
}) => {
  for (let i = 0; i < 3; i++) {
    await p.goto(base + "#text");
    if (i) await p.reload();
    await click(p, "Try sample");
    await click(p, "Analyze photo");
    await p.getByText("Read in sections", { exact: true }).click();
    if (i === 0) {
      await click(p, "Next");
      await click(p, "Mark this section");
      await expect(
        p.getByText("Position saved on this browser."),
      ).toBeVisible();
    } else if (i === 1) {
      await expect(
        p.getByRole("button", { name: "Return to section 2" }),
      ).toBeVisible();
      await click(p, "Remove section mark");
    } else {
      await expect(p.getByRole("button", { name: "Next" })).toBeVisible();
      await expect(
        p.getByRole("button", { name: /Return to section/ }),
      ).toHaveCount(0);
    }
  }
});

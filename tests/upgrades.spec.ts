import { test, expect, type Page } from "@playwright/test";
import sharp from "sharp";
const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).click();
const open = async (p: Page) => {
  await p.goto(process.env.SITE || "/");
  await click(p, "Get started");
};
test("Pocket OCR and inverted rotated QR on the same screen", async ({
  page: p,
}) => {
  await open(p);
  await p.locator(".pocket").click();
  const input = p.getByLabel("Gallery");
  await input.setInputFiles("public/label.png");
  await click(p, "Read text");
  await expect(p.locator(".pocketPanel [role=status]")).toContainText(
    /MANGO JUICE\s+250 ml/i,
    { timeout: 40000 },
  );
  await input.setInputFiles({
    name: "inverted.png",
    mimeType: "image/png",
    buffer: await sharp("docs/phone.png")
      .flatten({ background: "white" })
      .rotate(90)
      .negate()
      .resize(145)
      .png()
      .toBuffer(),
  });
  await click(p, "Scan code");
  await expect(p.locator(".pocketPanel [role=status]")).toContainText(
    "sanjaya-dvlarpers",
  );
  await p.getByLabel("Item name").fill("Blue folder");
  await p.getByLabel("Remember on this browser").check();
  await click(p, "Name this code");
  await p.reload();
  expect(
    await p.evaluate(() => localStorage.getItem("sj-labels-guest")),
  ).not.toContain("sanjaya-dvlarpers");
  await input.setInputFiles("docs/phone.png");
  await click(p, "Scan code");
  await expect(p.locator(".pocketPanel [role=status]")).toContainText(
    "Your label for this code is Blue folder",
  );
  await p.locator(".pocketPanel summary").first().click();
  await click(p, "Forget Blue folder");
  await click(p, "Scan code");
  await expect(p.locator(".pocketPanel [role=status]")).toContainText(
    "sanjaya-dvlarpers",
  );
});
test("Ask without an image, follow up and confirm online lookup", async ({
  page: p,
}) => {
  const visits: string[] = [];
  await p.route("https://en.wikipedia.org/**", (r) => {
    visits.push(r.request().url());
    return r.fulfill({
      json: {
        query: {
          pages: [
            {
              ns: 0,
              title: "Photosynthesis",
              extract:
                "Plants capture sunlight. It supplies energy. They use carbon dioxide.",
            },
          ],
        },
      },
    });
  });
  await open(p);
  await p.locator(".ask:not(.pocket)").click();
  const send = async (s: string) => {
    await p.getByLabel("Your question").fill(s);
    await click(p, "Ask");
  };
  await send("15% of 240");
  await expect(p.locator(".answer")).toHaveText("36");
  await send("+ 5");
  await expect(p.locator(".answer")).toHaveText("41");
  await send("3 kg to g");
  await expect(p.locator(".answer")).toHaveText("3000 g");
  await send("What is photosynthesis?");
  expect(visits).toHaveLength(0);
  await click(p, "Search Wikipedia");
  await expect(p.locator(".answer")).toContainText("sunlight");
  expect(visits).toHaveLength(1);
  expect(new URL(visits[0]).searchParams.get("titles")).toBe("photosynthesis");
  await click(p, "Tell me more");
  await expect(p.locator(".answer")).toContainText("carbon dioxide");
  await click(p, "Clear chat");
  await expect(p.locator(".thread")).toHaveCount(0);
});
test("Menu screens and alignment at phone width", async ({ page: p }) => {
  await p.setViewportSize({ width: 320, height: 720 });
  await open(p);
  for (const name of [
    "Help and support",
    "About Sanjaya",
    "Privacy policy",
    "Terms and conditions",
    "Contact us",
    "Settings",
    "Voice assistant",
    "Live detection",
    "Pocket tools",
    "Personal setup",
    "Profile",
    "Read text",
    "Describe surroundings",
    "Discover",
  ]) {
    await click(p, "Menu");
    await p
      .getByRole("dialog")
      .getByRole("button", { name, exact: true })
      .click();
    if (process.env.SHOTS) await p.screenshot({ path: "tmp/" + name + ".png" });
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      name,
    ).toBeLessThanOrEqual(0);
  }
});
test("Blank device scan does not invent objects", async ({ page: p }) => {
  test.setTimeout(100000);
  await open(p);
  await p.locator(".scene").click();
  await p.getByLabel("Gallery").setInputFiles({
    name: "empty.png",
    mimeType: "image/png",
    buffer: await sharp({
      create: { width: 500, height: 320, channels: 3, background: "white" },
    })
      .png()
      .toBuffer(),
  });
  await click(p, "Analyze photo");
  await expect(p.getByText(/detector covers 80/)).toBeVisible({
    timeout: 85000,
  });
  await expect(p.locator(".map")).toHaveCount(0);
});

test("Detailed device scan still verifies mirrored results and conversational references", async ({
  page: p,
}) => {
  test.setTimeout(110000);
  await open(p);
  await p.locator(".scene").click();
  await click(p, "Try sample");
  await click(p, "Use detailed scan for small objects");
  await click(p, "Analyze photo");
  await expect(p.locator(".result")).toContainText("chair", { timeout: 90000 });
  await expect(p.getByText(/YOLOX S/)).toBeVisible();
  await p.locator(".ask").click();
  await click(p, "Where is the bottle?");
  await p.getByLabel("Your question").fill("How many of them?");
  await click(p, "Ask");
  await expect(p.locator(".answer")).toContainText("Visible in this photo: 1");
});

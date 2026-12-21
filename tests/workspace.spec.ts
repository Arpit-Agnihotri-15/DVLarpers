import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";

test("guest tasks, back navigation and keyboard access work offline", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const main = page.getByRole("main");
  await expect(main).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Start voice control" }),
  ).toBeFocused();
  await expect(page.locator(".task")).toHaveCount(3);
  const audit = await new AxeBuilder({ page }).analyze();
  expect(
    audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  ).toEqual([]);
  await context.setOffline(true);
  await page.locator(".task.ask").click();
  await page.getByRole("button", { name: "Choose or take a photo" }).click();
  await expect(page).toHaveURL(/#scene$/);
  await page.goBack();
  await expect(main).toHaveAttribute("data-view", "voice");
  await page.goBack();
  await expect(main).toHaveAttribute("data-view", "home");
  await page.locator(".language").click();
  await expect(page.locator(".task.text")).toContainText("पाठ पढ़ें");
  await page.getByRole("button", { name: "एसओएस डेमो", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "कोई वास्तविक संदेश नहीं भेजा जाएगा",
  );
  await page.keyboard.press("Escape");
  await expect(page.locator("footer .danger")).toBeFocused();
});

test("camera denial offers a recovery path", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Denied", "NotAllowedError");
    };
  });
  await page.goto("/");
  await page.locator(".liveLink").click();
  await page.getByRole("button", { name: "Start camera" }).click();
  await expect(page.getByText(/Camera access denied/).first()).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Start camera" }),
  ).toBeEnabled();
});

test("drawer keeps every link readable and reachable in both languages", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator("main")).toBeFocused();
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 800 });
    for (const language of ["en", "hi"]) {
      if ((await page.locator("html").getAttribute("lang")) !== language)
        await page.locator(".language").click();
      const menu = page.getByRole("button", {
        name: language === "hi" ? "मेनू" : "Menu",
        exact: true,
      });
      await menu.click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      const buttons = dialog.locator("nav button");
      await expect(buttons).toHaveCount(19);
      expect(
        await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
      expect(
        await buttons.evaluateAll((items) =>
          items.every(
            (el, i) =>
              getComputedStyle(el).flexDirection === "row" &&
              el.clientWidth >= 200 &&
              el.scrollWidth <= el.clientWidth &&
              (!i ||
                el.getBoundingClientRect().top >=
                  items[i - 1].getBoundingClientRect().bottom - 1),
          ),
        ),
      ).toBe(true);
      await buttons.last().scrollIntoViewIfNeeded();
      await expect(buttons.last()).toBeInViewport();
      await page.keyboard.press("Escape");
      await expect(menu).toBeFocused();
    }
  }
});

import { test, expect } from "@playwright/test";
test("Personal setup, saved text, menu and account navigation", async ({
  page: p,
}) => {
  test.setTimeout(90000);
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).click();
  await p.goto(process.env.SITE || "/");
  await click("Personalize");
  await click("Next");
  await click("Next");
  await p.getByLabel("Appearance").selectOption("dark");
  for (let i = 0; i < 4; i++) await click("Next");
  await click("Finish setup");
  await p.reload();
  await expect(p.locator("html")).toHaveAttribute("data-theme", "dark");
  await click("Menu");
  await p.getByRole("dialog").getByText("Read text", { exact: true }).click();
  await click("Try sample");
  await click("Analyze photo");
  await expect(p.locator(".result")).toContainText("MANGO", { timeout: 35000 });
  await p.getByText("Label details").click();
  await expect(
    p.locator("article").filter({ hasText: "Quantity" }),
  ).toContainText("250");
  await click("Save text");
  await expect(p.locator("article")).toContainText("MANGO");
  await p.reload();
  await click("Activity tab");
  await click("Delete");
  await expect(p.locator("article")).toHaveCount(0);
  for (const tab of ["Discover", "Assist", "Profile", "Home"]) {
    await click(tab + " tab");
    expect(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
  }
});

const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    p.on("pageerror", console.error);
    await p.addInitScript(() => {
      speechSynthesis.speak = () => {};
      navigator.mediaDevices.getUserMedia = async () => {
        const i = new Image();
        i.src = "/scene.jpg";
        await i.decode();
        const c = document.createElement("canvas");
        c.width = 800;
        c.height = 540;
        const s = c.captureStream(12);
        const id = setInterval(() => {
          if (!s.active) clearInterval(id);
          else c.getContext("2d").drawImage(i, 0, 0, 800, 540);
        }, 80);
        return s;
      };
    });
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    await p.goto(process.env.SITE || "http://localhost:3180");
    await click("Get started");
    for (let i = 0; i < 2; i++) {
      await p.locator(".liveLink").click();
      let start = Date.now();
      await click("Start camera");
      await p.locator(".feed span").first().waitFor({ timeout: 90000 });
      console.log(
        "live",
        Date.now() - start,
        await p.locator(".live .answer").innerText(),
      );
      await click("Stop camera");
      await click("Home tab");
    }
    for (const mode of ["scene", "text", "text"]) {
      await p.locator("." + mode).click();
      await click("Try sample");
      await p.getByRole("button", { name: "Analyze photo" }).waitFor();
      let start = Date.now();
      await click("Analyze photo");
      await p.locator(".result").first().waitFor({ timeout: 60000 });
      console.log(
        mode,
        Date.now() - start,
        await p.locator(".result").first().innerText(),
      );
      await click("Home tab");
    }
  } finally {
    await b.close();
  }
})();

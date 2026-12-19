import { useState, useEffect } from "react";
const cacheName = "sanjaya-public-v1";
export function Offline({ h }: { h: boolean }) {
  const t = (a: string, b: string) => (h ? b : a);
  const [ready, mark] = useState(false),
    [busy, set] = useState(false),
    [error, fail] = useState(false);
  useEffect(() => {
    if ("caches" in window)
      void caches
        .match("/", { cacheName, ignoreVary: true })
        .then((r) => mark(!!r))
        .catch(() => {});
  }, []);
  async function change(remove: boolean) {
    set(true);
    fail(false);
    try {
      if (remove) {
        const reg = await navigator.serviceWorker.getRegistration("/");
        if (reg?.active?.scriptURL.endsWith("/offline.js"))
          await reg.unregister();
        await caches.delete(cacheName);
        mark(false);
        return;
      }
      await navigator.serviceWorker.register("/offline.js");
      await navigator.serviceWorker.ready;
      await Promise.all([
        import("../services/private"),
        import("../services/barcode"),
        import("tesseract.js"),
      ]);
      const files = new Set(
        [
          ...performance.getEntriesByType("resource").map((r) => r.name),
          ...Array.from(document.scripts, (s) => s.src),
          ...Array.from(
            document.querySelectorAll<HTMLLinkElement>(
              'link[rel="stylesheet"]',
            ),
            (l) => l.href,
          ),
        ].filter((s) => s.startsWith(location.origin + "/_next/static/")),
      );
      const cache = await caches.open(cacheName);
      await cache.addAll([
        ...files,
        "/mark.svg",
        "/lens.webp",
        "/label.png",
        "/scene.jpg",
      ]);
      const response = await fetch("/", {
        credentials: "omit",
        cache: "reload",
      });
      if (!response.ok || response.redirected) throw Error();
      await cache.put("/", response);
      mark(true);
    } catch {
      fail(true);
    } finally {
      set(false);
    }
  }
  return (
    <section className="panel">
      <h2>{t("Offline backup", "ऑफ़लाइन सुविधा")}</h2>
      <p>
        {t(
          "Save the app screen and samples, then run each on-device tool online once to cache its model. Refresh this backup after updates. Browser storage may be cleared. Accounts, server scans and Wikipedia require internet.",
          "ऐप और नमूने सहेजें। हर उपकरण एक बार ऑनलाइन चलाएँ। अपडेट के बाद फिर सहेजें। ब्राउज़र फ़ाइलें हटा सकता है। खाता, सर्वर और विकिपीडिया के लिए इंटरनेट चाहिए।",
        )}
      </p>
      <div className="row">
        <button disabled={busy} onClick={() => change(false)}>
          {busy
            ? t("Working…", "प्रतीक्षा करें…")
            : ready
              ? t("Refresh offline backup", "फिर सहेजें")
              : t("Save offline backup", "ऑफ़लाइन सहेजें")}
        </button>
        {ready && (
          <button disabled={busy} onClick={() => change(true)}>
            {t("Remove backup", "बैकअप हटाएँ")}
          </button>
        )}
      </div>
      <p role="status">
        {error
          ? t(
              "Backup unavailable. Check connection and storage.",
              "कनेक्शन और संग्रह जाँचें।",
            )
          : ready
            ? t("App screen saved.", "ऐप सहेजा है।")
            : ""}
      </p>
    </section>
  );
}

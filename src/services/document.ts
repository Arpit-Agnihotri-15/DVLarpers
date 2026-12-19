export async function extract(
  files: File[],
  signal: AbortSignal,
  progress: (n: number) => void,
) {
  if (
    !files.length ||
    files.length > 10 ||
    files.reduce((n, f) => n + f.size, 0) > 25000000
  )
    throw Error();
  const pages: string[] = [];
  let unclear = false;
  async function read(image: Blob) {
    const { onDevice } = await import("./private");
    const r = await onDevice(image, "text", signal);
    if (r.mode !== "text") throw Error();
    unclear ||= r.unclear || !r.text;
    return r.text;
  }
  for (const file of files) {
    signal.throwIfAborted();
    if (file.type !== "application/pdf") {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw Error();
      progress(pages.length + 1);
      pages.push(await read(file));
      continue;
    }
    const path = "/engines/pdf.min.mjs";
    const pdf: typeof import("pdfjs-dist") = await import(
      /* webpackIgnore: true */ path
    );
    pdf.GlobalWorkerOptions.workerSrc = "/engines/pdf.worker.min.mjs";
    const task = pdf.getDocument({
      data: await file.arrayBuffer(),
      maxImageSize: 16000000,
      disableFontFace: true,
    });
    const abort = () => {
      void task.destroy();
    };
    signal.addEventListener("abort", abort, { once: true });
    try {
      const doc = await task.promise;
      if (doc.numPages + pages.length > 10) throw Error();
      for (let n = 1; n <= doc.numPages; n++) {
        signal.throwIfAborted();
        progress(pages.length + 1);
        const page = await doc.getPage(n);
        const content = await page.getTextContent();
        let text = content.items
          .map((i) => ("str" in i ? i.str + (i.hasEOL ? "\n" : " ") : ""))
          .join("")
          .trim();
        if (!text) {
          const canvas = document.createElement("canvas");
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({
            scale: 1800 / Math.max(base.width, base.height),
          });
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          await page.render({ canvas, viewport }).promise;
          text = await read(
            await new Promise<Blob>((ok, no) =>
              canvas.toBlob((b) => (b ? ok(b) : no())),
            ),
          );
        }
        pages.push(text);
        page.cleanup();
      }
    } finally {
      signal.removeEventListener("abort", abort);
      await task.destroy();
    }
  }
  signal.throwIfAborted();
  if (
    pages.length > 10 ||
    pages.join("").length > 60000 ||
    !pages.some(Boolean)
  )
    throw Error();
  return { pages, unclear };
}

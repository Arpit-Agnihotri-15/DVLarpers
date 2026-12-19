import { z } from "zod";
export const item = z.object({
  name: z.string().min(1).max(50),
  hindi: z.string().min(1).max(80),
  x: z.number().min(-0.1).max(1.1),
  y: z.number().min(-0.1).max(1.1),
  width: z.number().positive().max(1.2),
  height: z.number().positive().max(1.2),
  score: z.number().min(0).max(1).optional(),
});
export type Item = z.infer<typeof item>;
export const scene = z.object({
  items: z.array(item).max(10),
  speech: z.string().max(650),
  hi: z.string().max(700),
  unclear: z.boolean(),
});
export const reading = z.object({
  text: z.string().max(12000),
  unclear: z.boolean(),
});
export type Result = (
  | (z.infer<typeof scene> & { mode: "scene" })
  | (z.infer<typeof reading> & { mode: "text" })
) & { provider: string };
export function position(i: Item, h: boolean) {
  const side = i.x < 0.38 ? 0 : i.x > 0.62 ? 2 : 1;
  return h
    ? i.hindi + [" बाईं ओर", " बीच में", " दाईं ओर"][side]
    : i.name + [" on the left", " in the center", " on the right"][side];
}
export function aboveTable(items: Item[]) {
  const table = items.find((i) => /table/.test(i.name));
  return table
    ? items.filter(
        (i) =>
          i.y < table.y &&
          Math.abs(i.x - table.x) < table.width * 0.5 &&
          Math.abs(i.y + i.height / 2 - (table.y - table.height / 2)) <
            table.height * 0.36,
      )
    : [];
}
export function describe(items: Item[], h: boolean) {
  if (!items.length)
    return h
      ? "फ़ोटो स्पष्ट नहीं है। फिर से कोशिश करें।"
      : "I can’t identify any objects clearly. Try another photo.";
  const topItems = aboveTable(items);
  const list = items
    .filter((i) => !topItems.includes(i))
    .slice()
    .sort((a, b) => a.x - b.x)
    .map((i) => position(i, h));
  const join = (values: string[]) =>
    new Intl.ListFormat(h ? "hi" : "en").format(values);
  const top = join(topItems.map((i) => (h ? i.hindi : i.name)));
  const first = h
    ? "फ़ोटो में " + join(list) + "।"
    : "In this photo: " + join(list) + ".";
  if (top)
    return (
      first +
      (h
        ? " मेज़ के ऊपर शायद " + top + " है।"
        : " Possibly above the table: " + top + ".")
    );
  const left = items.find((i) => i.x < items[0].x - 0.2) || items[0];
  const right = items.find((i) => i.x > left.x + 0.2);
  return (
    first +
    (!right
      ? ""
      : h
        ? " " + left.hindi + " के दाईं ओर " + right.hindi + " है।"
        : " The " + right.name + " is to the right of the " + left.name + ".")
  );
}
export function output(r: Result, h: boolean) {
  return r.mode === "text"
    ? r.text || (h ? "कोई स्पष्ट पाठ नहीं मिला।" : "No readable text found.")
    : h
      ? r.hi
      : r.speech;
}
export function answer(q: string, r: Result | null, h: boolean) {
  q = q.trim().toLowerCase();
  const unknown = h
    ? "इस फ़ोटो से पता नहीं चलता। नई फ़ोटो लें।"
    : "I can’t tell from this photo. Please take a new one.";
  if (!r) return unknown;
  if (/safe|walk|navigate|danger|distance|सुरक्षित|दूरी/.test(q)) return unknown;
  if (/repeat|again|दोहरा|फिर से/.test(q))
    return output(r, h || /hindi|हिंदी/.test(q));
  if (r.mode === "text") {
    if (/number|digit|quantity|अंक|संख्या/.test(q))
      return (
        r.text
          .split("\n")
          .filter((l) => /\p{N}/u.test(l))
          .join("\n") || unknown
      );
    return /read|पढ़/.test(q) ? output(r, h) : unknown;
  }
  if (/^(how many|count|कितन)/.test(q)) {
    const found = r.items.filter(
      (i) =>
        q
          .split(/[^a-z]+/)
          .some((word) => word === i.name || word === i.name + "s") ||
        q.includes(i.hindi),
    );
    return found.length
      ? (h ? "फ़ोटो में दिखे: " : "Visible in this photo: ") + found.length
      : unknown;
  }
  if (/^(what|which).+on (the )?table|मेज़? पर क्या/.test(q)) {
    const names = aboveTable(r.items)
      .map((i) => (h ? i.hindi : i.name))
      .join(", ");
    return names
      ? h
        ? "मेज़ के ऊपर शायद " + names + " है।"
        : "I see " + names + " above the table, but can’t confirm contact."
      : unknown;
  }
  if (/where|कहाँ|कहां/.test(q)) {
    const matches = r.items.filter(
      (i) =>
        (" " + q.replace(/[^a-z0-9]+/g, " ") + " ").includes(
          " " + i.name.toLowerCase() + " ",
        ) ||
        q.includes(i.hindi) ||
        (i.name === "dining table" && /\btable\b/.test(q)),
    );
    return matches.map((i) => position(i, h)).join(", ") || unknown;
  }
  if (/which objects|what objects|कौन सी|कौन-कौन/.test(q))
    return r.items.map((i) => (h ? i.hindi : i.name)).join(", ") || unknown;
  return /explain|around|front|describe|सामने|आसपास|समझा/.test(q)
    ? output(r, h)
    : unknown;
}

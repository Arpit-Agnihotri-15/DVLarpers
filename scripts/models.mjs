import { readFile, writeFile, mkdir, copyFile } from "node:fs/promises";
import { createHash } from "node:crypto";
await mkdir("models", { recursive: true });
const hashes = [
  "0e7af0f713e98521252321f7f84892c31cefccccec3ac64c84e5065b75ed5646",
  "74cc6cfc2c4510c9cd81b8ad4cebf6f6a8f305119bb365ce0eb96276da38519a",
  "50383033f893eae136392a403e8f70ade5efd90867df5695c4ca5ac640e14f38",
  "d856dc534c780068bbf6c666ce1516df2c8433d87578aa31fcdf197de7058cc2",
  "3d356f1fb6dfca6af78c56db34d9326706d0196e303f9de6b04f236ca79ed309",
  "3770b2528339b1e3340cb74360e1e40401816b009779aeb8d0cce3a4353ea3a9",
];
for (const [index, hash] of hashes.entries()) {
  const name =
    index === 5 ? "model.json" : "group1-shard" + (index + 1) + "of5";
  const path = "models/" + name;
  const valid = (buf) =>
    createHash("sha256").update(buf).digest("hex") === hash;
  if (valid(await readFile(path).catch(() => ""))) continue;
  const res = await fetch(
    "https://storage.googleapis.com/tfjs-models/savedmodel/ssdlite_mobilenet_v2/" +
      name,
    { signal: AbortSignal.timeout(60000) },
  );
  const data = Buffer.from(await res.arrayBuffer());
  if (!res.ok || !valid(data))
    throw Error("Failed integrity check for " + name);
  await writeFile(path, data);
}
for (const lang of ["eng", "hin"]) {
  const file = lang + ".traineddata.gz";
  await copyFile(
    "node_modules/@tesseract.js-data/" + lang + "/4.0.0_best_int/" + file,
    "models/" + file,
  );
}

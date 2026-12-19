import sharp from "sharp";
for (const size of [192, 512])
  await sharp("public/mark.svg", { density: 512 })
    .resize(size)
    .png()
    .toFile("public/icon-" + size + ".png");
await sharp(
  Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="510"><rect width="900" height="510" fill="#fff9e8"/><rect x="30" y="30" width="840" height="450" rx="24" fill="none" stroke="#10483b" stroke-width="6"/><g font-family="Arial" fill="#10483b" text-anchor="middle"><text x="450" y="238" font-weight="bold" font-size="100">MANGO JUICE</text><text x="450" y="354" font-size="82">250 ml</text></g></svg>',
  ),
)
  .png()
  .toFile("public/label.png");

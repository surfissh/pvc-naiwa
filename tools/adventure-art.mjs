import sharp from "sharp";
const [sheet, map, lawn, sunset, night] = process.argv.slice(2);
const save = (s, k) =>
  s.webp({ quality: 91, alphaQuality: 95 }).toFile("public/art/" + k + ".webp");
for (const [i, k] of [
  "idle",
  "hold",
  "crack",
  "melon",
  "lotus",
  "durian",
  "twin",
  "dj",
  "corn",
].entries()) {
  const top = Math.floor(i / 3) * 410,
    left = [0, 434, 840][i % 3];
  const part = await sharp(sheet)
    .extract({ left, top, width: [434, 406, 414][i % 3], height: i >= 6 ? 434 : 410 })
    .png()
    .toBuffer();
  await save(sharp(part).trim({ threshold: 32 }), k);
}
await save(sharp(map), "island");
await save(sharp(lawn), "meadow");
await save(sharp(sunset), "sunset");
await save(sharp(night), "night");

// Pack the generated sheets into small independent WebP assets.
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const [characters, scene, logo, items] = process.argv.slice(2);
const folder = "public/art/";
await mkdir(folder, { recursive: true });
const save = (art, name) =>
  art.webp({ quality: 93, alphaQuality: 97 }).toFile(folder + name + ".webp");
async function row(path, top, bottom, x, names) {
  for (const [i, name] of names.entries()) {
    const part = await sharp(path)
      .extract({ left: x[i], top, width: x[i + 1] - x[i], height: bottom - top })
      .png()
      .toBuffer();
    await save(sharp(part).trim({ threshold: 28 }), name);
  }
}
await row(characters, 0, 334, [0, 350, 798, 1110, 1536], ["laugh", "pea", "wall", "ice"]);
await row(characters, 335, 674, [0, 365, 705, 1105, 1536], ["green", "pot", "run", "king"]);
await row(characters, 675, 1024, [0, 390, 756, 1110, 1536], ["courier", "ball", "bomb", "tea"]);
await save(sharp(scene), "pond");
await save(
  sharp(logo).extract({ left: 0, top: 26, width: 2079, height: 670 }).resize(1100),
  "title",
);
if (items) {
  const { width, height } = await sharp(items).metadata();
  const edges = [0, Math.round(width / 3), Math.round((width * 2) / 3), width];
  const mid = Math.round(height / 2);
  await row(items, 0, mid, edges, ["spade", "book", "flag"]);
  await row(items, mid, height, edges, ["grass", "bolt", "star"]);
}

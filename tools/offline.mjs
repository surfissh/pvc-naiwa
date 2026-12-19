import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";

const read = (path) => readFileSync("dist/" + path, "utf8");
const images = {};
for (const file of readdirSync("dist/art")) {
  if (!file.endsWith(".webp")) continue;
  images[file.slice(0, -5)] =
    "data:image/webp;base64," + readFileSync("dist/art/" + file).toString("base64");
}
const audio = {};
for (const file of readdirSync("dist/audio")) {
  if (!file.endsWith(".mp3")) continue;
  audio[file] = "data:audio/mpeg;base64," + readFileSync("dist/audio/" + file).toString("base64");
}
const document = read("index.html")
  .replace(
    /<link rel="stylesheet"[^>]+href="([^"]+)">/,
    (_, href) => "<style>" + read(href) + "</style>",
  )
  .replace(/\.\.?\/art\/(\w+)\.webp/g, (_, name) => images[name])
  .replace(/<script type="module"[^>]+src="([^"]+)"><\/script>/, (_, src) => {
    const js = read(src).replace(/<\/script/gi, "<\\/script");
    const { pond: _pond, title: _title, ...sprites } = images;
    return (
      '<script type="module">window.embeddedAudio=' +
      JSON.stringify(audio) +
      ";window.embeddedArt=" +
      JSON.stringify(sprites) +
      ";\n" +
      js +
      "</script>"
    );
  });
if (document.includes('src="./') || document.includes('href="./'))
  throw new Error("Unpacked dependency");
mkdirSync("release", { recursive: true });
writeFileSync("release/奶蛙大作战.html", document);

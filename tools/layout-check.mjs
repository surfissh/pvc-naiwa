import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir(".local", { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHANNEL || "msedge", headless: true });
const errors = [];
try {
  const p = await browser.newPage({ offline: true, hasTouch: true });
  p.setDefaultTimeout(3500);
  p.on("pageerror", (e) => errors.push(e.message));
  const url = new URL("../release/奶蛙大作战.html", import.meta.url).href;
  await p.goto(url);
  await p.waitForSelector(".stop.active");
  await p.evaluate(() => (localStorage.naiwaStages = "[3,3,3]"));
  await p.reload();
  await p.waitForSelector(".stop.active");
  const sizes = [
    [1366, 768],
    [1920, 820],
    [1024, 768],
    [950, 720],
    [900, 800],
    [820, 990],
    [768, 1024],
    [390, 844],
    [360, 800],
    [844, 390],
    [667, 375],
    [540, 700],
    [520, 660],
    [320, 568],
    [720, 550],
    [720, 765],
    [720, 970],
    [720, 1090],
    [1280, 800],
    [3440, 1440],
  ];
  async function inspect(page) {
    await p.waitForTimeout(180);
    const ms = await p.evaluate(() => {
      const visible = [
        ...document.querySelectorAll(
          "button:not([inert] *),.card,#waveTitle,#stars,#destination,#money,#logo,#prize,#detail",
        ),
      ].filter((b) => b.offsetWidth > 0 && !b.closest("[inert]"));
      const problems = [];
      for (const [i, a] of visible.entries()) {
        const name = a.id || a.dataset.id || a.className,
          r = a.getBoundingClientRect();
        if (r.x < -0.5 || r.y < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5)
          problems.push("clip " + name);
        if (a.classList.contains("round") && Math.abs(r.width - r.height) > 0.1)
          problems.push("not circular");
        for (const b of visible.slice(i + 1)) {
          const t = b.getBoundingClientRect();
          if (
            Math.min(r.right, t.right) - Math.max(r.left, t.left) > 2 &&
            Math.min(r.bottom, t.bottom) - Math.max(r.top, t.top) > 2
          )
            problems.push(name + " over " + (b.id || b.className));
        }
      }
      const field = document.querySelector("#field").getBoundingClientRect();
      if (field.width && Math.abs(field.width / field.height - 5 / 3) > 0.001)
        problems.push("distorted battlefield");
      return problems;
    });
    if (ms.length) errors.push([page, p.viewportSize(), ms]);
    if ([1366, 1920, 1024, 900, 768, 390, 844, 520].includes(p.viewportSize().width))
      await p.screenshot({ path: ".local/" + page + p.viewportSize().width + ".png" });
  }
  const resize = async ([width, height]) => {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(80);
  };
  for (const sz of sizes) {
    await resize(sz);
    await inspect("home");
  }
  await p.tap("#enter");
  for (const sz of [sizes[0], sizes[5], sizes[6], sizes[7], sizes[12]]) {
    await resize(sz);
    await inspect("pick");
  }
  await p.tap("#deploy");
  for (const sz of sizes) {
    await resize(sz);
    await inspect("play");
    const field = await p.locator("#field").boundingBox();
    const tap = () =>
      p.touchscreen.tap(field.x + (field.width * 556) / 1440, field.y + (field.height * 328) / 864);
    await p.tap('[data-id="pea"]');
    await tap();
    assert.equal(await p.textContent("#money strong"), "350");
    await p.tap("#spade");
    await tap();
    assert.equal(await p.textContent("#money strong"), "450");
  }
  console.log(JSON.stringify(errors));
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
}

import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir(".local", { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHANNEL || "msedge", headless: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 864 },
    hasTouch: true,
    offline: true,
  });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  await page.addInitScript(() => {
    window.played = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.played.push(this.buffer.duration);
      return start.apply(this, args);
    };
  });
  await page.goto(new URL("../release/奶蛙大作战.html", import.meta.url).href);
  await page.waitForSelector(".stop.active");
  const shot = (name) => page.screenshot({ path: ".local/" + name + ".png" });
  await shot("map");
  assert.equal(await page.locator(".stop.locked").count(), 8);
  await page.click("#host");
  await page.waitForFunction(() => window.played.some((n) => n > 3.9));
  await page.click("#mapBook");
  await page.click('.tile[data-key="twin"]');
  assert.equal(await page.locator("#tip,#brief,.card em").count(), 0);
  assert.deepEqual(await page.evaluate(() => Object.keys(window.embeddedAudio).sort()), [
    "chorus.mp3",
    "giggle.mp3",
  ]);
  assert.equal(await page.evaluate(() => window.played.length), 1);
  await shot("guide");
  await page.click(".close");
  await page.click("#enter");
  await shot("ready");
  assert.equal(await page.locator(".card").count(), 3);
  for (let row of [1, 2]) {
    await page.click('[data-id="pea"]');
    await page.mouse.click(556, 210 + 115 * row);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  await page.tap('[data-id="pea"]');
  const rect = await page.locator("#field").boundingBox();
  await page.touchscreen.tap(
    rect.x + (rect.width * 556) / 1440,
    rect.y + (rect.height * 557) / 864,
  );
  await shot("portrait");
  await page.setViewportSize({ width: 1440, height: 864 });
  await page.waitForTimeout(200);
  await page.tap("#spade");
  await page.tap("#spade");
  assert.equal(await page.locator(".selected").count(), 0);
  await page.tap('[data-id="laugh"]');
  await page.tap('[data-id="laugh"]');
  assert.equal(await page.locator(".selected").count(), 0);
  await page.click('[data-id="laugh"]');
  await page.mouse.click(429, 330);
  assert.equal(await page.textContent("#money strong"), "0");
  await page.click("#speed");
  await page.click("#start");
  await page.waitForTimeout(800);
  await page.tap("#pause");
  await page.click("#continue");
  await page.waitForFunction(() => window.played.some((n) => n > 3.5 && n < 3.9), null, {
    timeout: 9000,
  });
  await shot("battle");
  await page.waitForSelector(".choice", { timeout: 32000 });
  await page.click(".choice");
  await page.click("#start");
  await page.waitForSelector("#next", { timeout: 50000 });
  await shot("won");
  assert.ok((await page.evaluate(() => JSON.parse(localStorage.naiwaStages)[0])) > 0);
  await page.reload();
  await page.waitForSelector(".stop.active");
  assert.equal(await page.locator(".stop.locked").count(), 7);
  await page.click("#enter");
  assert.equal(await page.locator(".card").count(), 4);
  await page.click("#pause");
  await page.click("#restart");
  await page.click("#reset");
  assert.equal(await page.textContent("#money strong"), "400");
  for (const n of [3, 8]) {
    await page.evaluate((i) => (localStorage.naiwaStages = JSON.stringify(Array(i).fill(3))), n);
    await page.reload();
    await page.waitForSelector(".stop.active");
    await page.click("#enter");
    await page.click('.tile[data-key="pea"]');
    await page.click('.tile[data-key="pea"]');
    await page.click("#deploy");
    await page.waitForTimeout(250);
    await shot("ready" + (n + 1));
  }
  assert.deepEqual(errors, []);
  console.log(
    "Offline map, audio, touch, pause, intermission, stage unlock, persistence, reset and team selection passed",
  );
} finally {
  await browser.close();
}

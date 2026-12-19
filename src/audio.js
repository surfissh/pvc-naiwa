const clips = new Map();
const files = ["giggle", "chorus"];
let active,
  lastLaugh = -10;
function prepare() {
  for (const key of files) {
    const file = key + ".mp3";
    const path = window.embeddedAudio?.[file] ?? "./audio/" + file;
    clips.set(
      key,
      fetch(path)
        .then((r) => r.arrayBuffer())
        .then((buf) => ctx.decodeAudioData(buf))
        .catch(() => null),
    );
  }
}
export function silence() {
  if (active?.source) active.source.stop();
  active = null;
}
async function laugh(key, force = false) {
  if (!enabled || !ctx || !clips.has(key)) return;
  if (!force && (ctx.currentTime - lastLaugh < 3.4 || active)) return;
  silence();
  const channel = (active = {});
  const data = await clips.get(key);
  if (channel !== active) return;
  if (!data) {
    active = null;
    return;
  }
  const src = (channel.source = ctx.createBufferSource());
  const gain = ctx.createGain();
  src.buffer = data;
  const now = ctx.currentTime,
    seconds = Math.min(data.duration, key === "giggle" ? 1.7 : Infinity);
  lastLaugh = now;
  const volume = 0.39;
  gain.gain.setValueAtTime(volume, now);
  gain.gain.setValueAtTime(volume, now + Math.max(0, seconds - 0.16));
  gain.gain.linearRampToValueAtTime(0, now + seconds);
  src.connect(gain).connect(ctx.destination);
  src.onended = () => {
    if (channel === active) active = null;
  };
  src.start(now);
  src.stop(now + seconds);
}
let ctx,
  enabled = true,
  lastShot = 0;
export function initAudio() {
  if (!window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext();
    prepare();
  }
  if (ctx.state === "suspended") ctx.resume();
}
export function mute() {
  enabled = !enabled;
  silence();
  return !enabled;
}
function note(from, to, duration, delay = 0, volume = 0.06, type = "sine") {
  const osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    start = ctx.currentTime + delay;
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + duration);
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.016);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}
export function sound(k) {
  if (!ctx || !enabled) return;
  switch (k) {
    case "click":
      note(480, 630, 0.085);
      break;
    case "plant":
    case "dig":
      note(360, 65, 0.17, 0, 0.12, "triangle");
      break;
    case "collect":
      note(790, 920, 0.11);
      note(1160, 1400, 0.18, 0.07);
      break;
    case "shoot":
      if (ctx.currentTime - lastShot > 0.11) {
        note(490, 155, 0.095, 0, 0.033);
        lastShot = ctx.currentTime;
      }
      break;
    case "defeat":
      note(190, 64, 0.22, 0, 0.05, "triangle");
      break;
    case "ride":
      note(380, 390, 0.25, 0, 0.09, "square");
      note(470, 474, 0.32, 0.14, 0.055, "square");
      break;
    case "boom":
      note(166, 29, 0.75, 0, 0.19, "triangle");
      note(90, 30, 0.4, 0, 0.05, "sawtooth");
      break;
    case "special":
      laugh("chorus", true);
      break;
    case "laugh":
      laugh("giggle");
      break;
    case "zap":
      note(1200, 80, 0.17, 0, 0.028, "sawtooth");
      break;
    case "dance":
      for (let i = 0; i < 4; i++) note(i % 2 ? 130 : 190, 48, 0.21, i * 0.18, 0.16, "triangle");
      break;
    case "reward":
    case "won":
    case "start":
    case "lost":
      (k === "lost" ? [392, 370, 330, 260, 130] : [392, 523, 659, 784, 1047]).forEach((f, i) =>
        note(f, f, 0.36, i * 0.105, 0.082, "triangle"),
      );
  }
}

import { defenders, invaders } from "./game.js";

const art = {};
// CSS variables can be consumed by stylesheets in a different directory.
export const imagePath = (k) =>
  window.embeddedArt?.[k] ?? new URL("./art/" + k + ".webp", document.baseURI).href;
export function loadArt() {
  return Promise.all(
    [
      ...Object.keys(defenders),
      ...Object.keys(invaders),
      "courier",
      "ball",
      "grass",
      "idle",
      "hold",
      "crack",
      "meadow",
      "sunset",
      "night",
      "island",
    ].map((k) => {
      const img = (art[k] = new Image());
      img.src = imagePath(k);
      return img.decode();
    }),
  );
}

const X = 366,
  Y = 155,
  W = 127,
  H = 115;
const cx = (x) => X + x * W,
  cy = (y) => Y + y * H;
export const cell = (x, y) => ({ col: Math.floor((x - X) / W), row: Math.floor((y - Y) / H) });
export function ballPos(b, t) {
  const a = Math.min(1, b.age / (b.sky ? 1.65 : 0.75));
  const x = cx(b.x),
    y = cy(b.y) + Math.sin(3 * t + b.x) * 5;
  if (a >= 1) return { x, y };
  if (b.sky) return { x, y: 100 + (y - 100) * a };
  return {
    x: x * a + cx(b.fromX) * (1 - a),
    y: y * a + cy(b.fromY) * (1 - a) - Math.sin(a * Math.PI) * 72,
  };
}
function box(c, x, y, w, h, r, color, line, sw = 2) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
  if (line) {
    c.lineWidth = sw;
    c.strokeStyle = line;
    c.stroke();
  }
}
function dot(c, x, y, w, h, col) {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
  c.fill();
}
function grad(c, y, h, colors) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
function pic(c, k, x, y, h, angle = 0, sx = 1) {
  const img = art[k],
    w = (h * img.width) / img.height;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(sx, 1);
  c.drawImage(img, -w / 2, -h, w, h);
  c.restore();
}
function label(c, text, x, y, size, color = "#fffcdc", angle = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.lineWidth = size * 0.19;
  c.lineJoin = "round";
  c.strokeStyle = "#52230e";
  c.font = "1000 " + size + 'px "Microsoft YaHei", sans-serif';
  c.textAlign = "center";
  c.strokeText(text, 0, 1);
  c.fillStyle = color;
  c.fillText(text, 0, 0);
  c.restore();
}
function turf() {
  const canvas = document.createElement("canvas");
  canvas.width = 2160;
  canvas.height = 1296;
  const c = canvas.getContext("2d");
  c.scale(1.5, 1.5);
  // The grass continues outside the playing area; tint each patch without covering the brushwork.
  for (let row = 0; row < 5; row++) {
    const y = cy(row);
    dot(c, X - 60, y + H * 0.77, 43, 16, "#81662d42");
    for (let col = 0; col < 8; col++) {
      const x = cx(col);
      const dark = (col + row) % 2;
      box(c, x + 0.5, y + 0.5, W - 1, H - 1, 7, dark ? "#17693636" : "#faff8b2e", "#416e2226", 1.6);
    }
  }
  for (let j = 0; j < 6; j++) {
    for (let i = 0; i < 9; i++) {
      const x = cx(i),
        y = cy(j);
      if ((i + j) % 5 === 1) pic(c, "grass", x, y + 6, 15);
      else dot(c, x, y, 2.5, 2.1, "#faffbd98");
    }
  }
  return canvas;
}

export class Renderer {
  constructor(canvas) {
    this.c = canvas.getContext("2d");
    this.c.scale(1.5, 1.5);
    this.fx = [];
    this.board = turf();
    this.wallet = { x: 82, y: 196 };
  }
  event(k, p) {
    const push = (type, life, extra) => this.fx.push({ type, life, age: 0, ...extra });
    if (k === "collect") {
      push("fly", 0.47, p);
      return;
    }
    if (k === "special") {
      push("flash", 1.15, {});
      return;
    }
    if (!p) return;
    const x = cx(p.x),
      y = cy(p.row + 0.55);
    if (k === "label" || p.crit || k === "laugh" || k === "ride")
      push("text", 1, {
        x: Math.max(x, 392),
        y: y - 37,
        text: p.text || (p.crit ? "暴击！" : k === "ride" ? "您的外卖到了！" : "哈哈哈！"),
      });
    if (k === "heal") push("text", 0.86, { x, y: y - 12, text: "+ 治愈" });
    if (k === "punch") push("text", 0.38, { x: x + 44, y: y + 10, text: "拳！" });
    if (k === "zap") push("arc", 0.27, { x, y, tx: cx(p.to.x), ty: cy(p.to.row + 0.5) });
    if (k === "dance" || k === "splash") push(k, 0.59, { x, y });
    if (k === "boom") push("boom", 0.58, { x, y, r: p.radius * W });
    if (["plant", "defeat", "hit", "dig", "boom"].includes(k)) {
      for (let i = 0; i < (k === "hit" ? 5 : 14); i++) {
        const a = Math.random() * 6.28,
          s = 25 + Math.random() * 115;
        push("dust", 0.3 + Math.random() * 0.32, {
          x,
          y: k === "plant" ? y + 38 : y,
          dx: Math.sin(a) * s,
          dy: Math.cos(a) * s - 67,
          col: (p.ice
            ? ["#e4ffff", "#5bf3ff"]
            : k === "hit" || k === "defeat"
              ? ["#fffe9e", "#f4fff4"]
              : ["#ffe447", "#fffbab"]
          )[i % 2],
        });
      }
    }
  }
  draw(g, t, dt, hover, selected) {
    const c = this.c;

    c.clearRect(0, 0, 1440, 864);
    c.drawImage(this.board, 0, 0, 1440, 864);
    if (hover && selected && hover.row >= 0 && hover.row < 5 && hover.col >= 0 && hover.col < 8) {
      const { row, col } = hover,
        x = cx(col),
        y = cy(row),
        dig = selected === "spade";
      const ok = !!g.plantAt(row, col) === dig;
      box(
        c,
        x + 2,
        y + 2,
        W - 4,
        H - 4,
        12,
        ok ? "#fffebc75" : "#ff4c323d",
        ok ? "#fffdd7" : "#ff6420",
        4,
      );
      if (!dig && ok) {
        c.globalAlpha = 0.58;
        pic(c, selected === "laugh" ? "idle" : selected, x + W / 2, y + 102, 90);
        c.globalAlpha = 1;
      }
    }
    if (g.mode === "ready") {
      const rows = new Set(g.queue.slice(0, 5).map((n) => n.row));
      for (const row of rows) {
        const x = cx(8.14) + Math.sin(t * 4) * 4,
          y = cy(row + 0.5);
        c.fillStyle = "#ff6c27";
        c.strokeStyle = "#873303";
        c.lineWidth = 3;
        c.lineJoin = "round";
        c.beginPath();
        c.moveTo(x - 16, y);
        c.lineTo(x + 6, y - 15);
        c.lineTo(x + 6, y - 7);
        c.lineTo(x + 17, y - 7);
        c.lineTo(x + 17, y + 7);
        c.lineTo(x + 6, y + 7);
        c.lineTo(x + 6, y + 15);
        c.closePath();
        c.stroke();
        c.fill();
      }
    }
    for (let row = 0; row < 5; row++) {
      const floor = cy(row + 0.88);
      const shadow = (x, w = 36) => dot(c, x, floor - 3, w, 10, "#2749054a");
      for (const p of g.plants)
        if (p.row === row) {
          const x = cx(p.x),
            bob = Math.sin(t * 3 + row + p.x);
          const laugh = p.kind === "laugh" && p.act;
          const skin =
            p.kind !== "laugh"
              ? p.kind
              : laugh
                ? Math.sin(p.act * 12) > 0
                  ? "laugh"
                  : "crack"
                : p.timer < 1.25 || p.tickle > 3.5
                  ? "hold"
                  : "idle";
          const punch = p.kind === "durian" && p.act ? Math.max(0, Math.sin(t * 13)) * 23 : 0;
          const dancing = p.kind === "dj" && p.act;
          const recoil = p.act && ["pea", "ice", "twin", "melon"].includes(p.kind) ? p.act * 40 : 0;
          const h = ({ laugh: 96, pea: 93, wall: 88, ice: 96, bomb: 94 }[p.kind] ?? 97) + bob * 2;
          shadow(x);
          const jump = laugh
            ? Math.abs(Math.sin(t * 23)) * 12
            : p.kind === "bomb"
              ? Math.abs(Math.sin(t * 23)) * 8
              : 0;
          if (p.boost > 0) dot(c, x, floor - 12, 43, 14, "#fff54a8f");
          pic(
            c,
            skin,
            x + punch - recoil - (p.kind === "pea" ? 3 : 0) - (p.hit ? Math.sin(t * 32) * 3 : 0),
            floor - jump - (dancing ? Math.abs(Math.sin(t * 14)) * 15 : 0),
            h,
            dancing
              ? Math.sin(t * 16) * 0.23
              : punch
                ? 0.16
                : laugh
                  ? Math.sin(t * 28) * 0.11
                  : p.act
                    ? -0.09
                    : bob * 0.016,
          );
          if (p.hp < p.max) health(c, x, floor + 6, p, "#70e348");
        }
      for (const e of g.foes)
        if (e.row === row) {
          const boss = e.kind === "king",
            x = cx(e.x),
            s = Math.sin(t * (e.eating ? 19 : e.kind === "run" ? 13 : 7) + e.row * 3 + e.x);
          const jump = e.stun
            ? Math.abs(s) * 13
            : Math.abs(s) * (e.kind === "run" ? 15 : boss ? 9 : e.eating ? 2 : 6);
          if (e.kind === "run" && !e.eating)
            for (let j = 1; j <= 3; j++)
              dot(c, x + 26 + j * 12, floor - 10 - j * 7, 9 - j, 5 - j, "#fff9ce8a");
          if (e.kind === "tea" && !e.slow && e.hp < e.max)
            label(c, "+12", x + 20, floor - 90 + s * 8, 18, "#ffa9ff");
          shadow(x, boss ? 53 : 39);
          const h = boss ? 131 : e.kind === "run" ? 91 : 101;
          c.save();
          if (e.hit) c.filter = "brightness(1.65)";
          else if (e.slow) c.filter = "hue-rotate(85deg)";
          pic(
            c,
            e.kind === "pot" && e.rage ? "green" : e.kind,
            x + (e.eating ? s * 5 : 0),
            floor - jump,
            h,
            s * (e.stun ? 0.26 : e.eating ? 0.12 : e.kind === "tea" ? 0.085 : 0.045),
          );
          c.restore();
          if (e.stun) label(c, "哈哈哈", x, floor - h - 6, 20, "#fff72e");
          if (e.hp < e.max) health(c, x, floor + 6, e, "#ff623a");
        }
      const bike = g.bikes[row];
      if (bike.state !== "gone") {
        const x = cx(bike.x);
        shadow(x, 39);
        pic(c, "courier", x, floor - 1, 93, bike.state === "ride" ? -0.12 : 0);
      }
    }
    for (const s of g.shots) {
      const x = cx(s.x),
        y =
          cy(s.row + 0.47) -
          s.offset -
          (s.melon ? Math.abs(Math.sin((s.x - s.origin) * 0.65)) * 50 : 0),
        r = s.crit ? 18 : 11;
      if (s.melon) {
        dot(c, x, y, 20, 19, "#9bd937");
        c.lineWidth = 3;
        c.strokeStyle = "#1f650f";
        c.stroke();
        for (let j = -1; j <= 1; j++) {
          c.beginPath();
          c.moveTo(x + j * 5, y - 17);
          c.quadraticCurveTo(x + j * 19, y, x + j * 5, y + 17);
          c.stroke();
        }
        continue;
      }
      dot(c, x - 11, y, 22, 6, s.ice ? "#b1faff88" : "#ecff6596");
      dot(
        c,
        x,
        y,
        r,
        r,
        grad(
          c,
          y - r,
          r * 2,
          s.ice ? ["#e4ffff", "#25d8ff", "#126ec8"] : ["#efff73", "#bffb07", "#50a611"],
        ),
      );
      c.strokeStyle = s.ice ? "#14588d" : "#386616";
      c.lineWidth = 2;
      c.stroke();
      dot(c, x + 2, y - 4, 4, 3, "white");
    }
    for (const b of g.balls) {
      const { x, y } = ballPos(b, t);
      c.save();
      if (b.life - b.age < 2) c.globalAlpha = 0.65 + Math.sin(t * 14) * 0.3;
      const glow = c.createRadialGradient(x, y, 18, x, y, 53);
      glow.addColorStop(0, "#fff989");
      glow.addColorStop(1, "#ffec2500");
      dot(c, x, y, 54, 54, glow);
      dot(c, x, y, 28, 28, "#ffffbc");
      pic(c, "ball", x, y + 26, 52, Math.sin(t * 3) * 0.11);
      for (let j = 0; j < 4; j++)
        star(
          c,
          x + Math.cos(t + j * 1.57) * 35,
          y + Math.sin(t + j * 1.57) * 33,
          6 + 3 * Math.sin(4 * t + j),
        );
      c.restore();
    }
    this.fx = this.fx.filter((f) => (f.age += dt) < f.life);
    for (const f of this.fx) {
      const a = f.age / f.life;
      c.save();
      c.globalAlpha = Math.min(1, (1 - a) * 2);
      switch (f.type) {
        case "arc":
          c.lineJoin = "round";
          c.beginPath();
          c.moveTo(f.x, f.y);
          for (let i = 1; i < 12; i++)
            c.lineTo(
              f.x + ((f.tx - f.x) * i) / 12 + Math.sin(i * 4) * 8,
              f.y + ((f.ty - f.y) * i) / 12 + Math.cos(i * 4) * 12,
            );
          c.lineTo(f.tx, f.ty);
          c.lineWidth = 10;
          c.strokeStyle = "#fdb300";
          c.stroke();
          c.lineWidth = 5;
          c.strokeStyle = "#fff7ac";
          c.stroke();
          break;
        case "dance":
          for (let j = 1; j <= 4; j++)
            label(
              c,
              j % 2 ? "♫" : "♪",
              f.x + 210 * a * j,
              f.y + 90 * Math.sin(j * 4 + a * 7),
              45,
              "#f7a7ff",
            );
          break;
        case "splash":
          dot(c, f.x, f.y, 148 * a, 119 * a, "#ff634c60");
          c.strokeStyle = "#d8ff68";
          c.lineWidth = 6;
          c.stroke();
          break;
        case "text":
          label(c, f.text, f.x, f.y - a * 42, 23, "#fff956", -0.12);
          break;
        case "dust":
          dot(
            c,
            f.x + f.dx * f.age,
            f.y + f.dy * f.age + 135 * f.age ** 2,
            5 - 3 * a,
            5 - 3 * a,
            f.col,
          );
          break;
        case "fly":
          pic(
            c,
            "ball",
            cx(f.x) * (1 - a) + this.wallet.x * a,
            cy(f.y) * (1 - a) + this.wallet.y * a - 110 * Math.sin(a * Math.PI),
            48 - 13 * a,
          );
          break;
        case "boom":
          dot(c, f.x, f.y, f.r * Math.sqrt(a), 166 * Math.sqrt(a), "#ffb2049c");
          c.strokeStyle = "#fff584";
          c.lineWidth = 10;
          c.stroke();
          label(c, "笑炸了！", f.x, f.y, 38, "#fff665", -0.1);
          break;
        case "flash":
          box(c, X, Y - 3, 8 * W, 5 * H, 10, "#ffec5477");
          label(c, "全 场 爆 笑 ！", 850, 452 - a * 80, 64, "#fff657", -0.1);
      }
      c.restore();
    }
  }
}
function health(c, x, y, p, col) {
  box(c, x - 28, y, 56, 8, 4, "#432609");
  box(c, x - 26, y + 2, 52 * Math.max(0, p.hp / p.max), 4, 2, col);
}
function star(c, x, y, r) {
  c.beginPath();
  c.fillStyle = "#fffed6";
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * i) / 4,
      s = i % 2 ? r * 0.29 : r;
    c.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s * 1.3);
  }
  c.fill();
}

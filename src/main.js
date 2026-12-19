import "./adventure.css";
import { levels, unlocked } from "./levels.js";
import "./layout.css";
import { Game, defenders, invaders, perks } from "./game.js";
import { Renderer, loadArt, imagePath, ballPos, cell } from "./render.js";
import { initAudio, mute, sound, silence } from "./audio.js";
const $ = (s) => document.querySelector(s);
const board = $("#game"),
  overlay = $("#overlay"),
  dialog = $("#dialog");
let keys = [],
  cards = [],
  stage = 0,
  home = true,
  hostTimer;
const record = Array(levels.length).fill(0);
try {
  const saved = JSON.parse(localStorage.naiwaStages || "[]");
  for (let i = 0; i < record.length && saved[i] > 0; i++)
    record[i] = Math.min(3, Math.floor(saved[i]));
} catch {}
const cleared = () => record.filter(Boolean).length;
const available = () => unlocked(cleared());
const stars = (n) => img("star").repeat(n);
// Path landmarks on the 941 × 1672 portrait illustration, from cottage to castle.
const route = [
  [145, 1106],
  [282, 882],
  [580, 878],
  [824, 736],
  [627, 616],
  [331, 637],
  [113, 503],
  [335, 383],
  [656, 341],
];
function showMap(index = Math.min(cleared(), levels.length - 1)) {
  home = true;
  stage = index;
  selected = "";
  hover = null;
  game = null;
  document.body.style.setProperty("--landscape", 'url("' + imagePath("island") + '")');
  board.classList.add("home");
  board.style.cursor = "default";
  resume();
  hint("");
  silence();
  $("#stars").innerHTML = img("star") + record.reduce((a, b) => a + b, 0) + " / 27";
  const lock =
    '<svg viewBox="0 0 40 44"><path d="M10 22V14a10 10 0 1 1 20 0v8" fill="none" stroke="#784318" stroke-width="6"/><rect x="3" y="18" width="34" height="24" rx="6" fill="#784318"/><circle cx="20" cy="28" r="4" fill="#ffe6ab"/><path d="M20 30V36" stroke="#ffe6ab" stroke-width="4"/></svg>';
  $("#nodes").innerHTML = levels
    .map((l, i) => {
      const locked = i > cleared();
      return (
        '<button class="stop ' +
        (locked ? "locked" : record[i] ? "done" : "") +
        (i === stage ? " active" : "") +
        '" style="--mx:' +
        l.xy[0] +
        "px;--my:" +
        l.xy[1] +
        "px;--px:" +
        (100 * route[i][0]) / 941 +
        "%;--py:" +
        (100 * route[i][1]) / 1672 +
        '%" aria-label="第 ' +
        (i + 1) +
        " 关 " +
        l.name +
        (locked ? " 未解锁" : "") +
        '">' +
        (locked ? lock : "") +
        (i + 1) +
        "<small>" +
        stars(record[i]) +
        "</small></button>"
      );
    })
    .join("");
  document.querySelectorAll(".stop").forEach(
    (btn, i) =>
      (btn.onclick = () => {
        if (i > cleared()) return hint("先通关第 " + i + " 关「" + levels[i - 1].name + "」");
        if (stage === i) return enter();
        showMap(i);
        sound("click");
      }),
  );
  const l = levels[stage];
  $("#destination").innerHTML =
    "<b>第 " + (stage + 1) + " 关　" + l.name + "</b><span>" + l.intro + "</span>";
  $("#prize").innerHTML =
    img(l.award || "king") +
    "<div><small>" +
    (record[stage] ? "已解锁" : "通关解锁") +
    "</small>" +
    (l.award ? defenders[l.award].name : "无尽模式") +
    "</div>";
}
async function enter() {
  await artReady;
  if (!home || modal || !view) return;
  keys = [...levels[stage].deck];
  if (available().length > 5) choose();
  else reset();
}
$("#enter").onclick = enter;
$("#host").onclick = () => {
  const face = $("#host img");
  clearTimeout(hostTimer);
  face.src = imagePath("hold");
  hostTimer = setTimeout(() => {
    face.src = imagePath("crack");
    sound("special");
    hostTimer = setTimeout(() => (face.src = imagePath("idle")), 3700);
  }, 340);
};
$("#mapBook").onclick = () => book();
$("#back").onclick = () => (game.wave === 1 ? showMap(stage) : exitPrompt());
$("#change").onclick = () => choose();
function exitPrompt() {
  popup(
    "leave",
    "返回地图？",
    '<p>这一局的阵容不会保留，已解锁的关卡和奶蛙不受影响。</p><button class="big" id="leave">返回地图</button><button class="bevel" id="stay">继续游戏</button>',
    true,
  );
  $("#leave").onclick = () => showMap(stage);
  $("#stay").onclick = resume;
}

const img = (k) => '<img alt="" src="' + imagePath(k) + '">';
let game,
  view,
  anim = 0,
  last = 0,
  selected = "",
  hover = null,
  speed = 1,
  modal = "",
  timer,
  refreshIn = 0;
const artReady = loadArt();
board.style.setProperty("--route", 'url("' + imagePath("route") + '")');
board.style.setProperty("--lake", 'url("' + imagePath("lake") + '")');
const viewport = $("#viewport");
const field = $("#field");
function resize() {
  // Scale all world units together. Reflow the HUD as more vertical space becomes available.
  const w = viewport.clientWidth,
    h = viewport.clientHeight;
  if (!w || !h) return;
  const scale = Math.min(w / 1440, h / 800);
  const height = h / scale;
  board.style.height = height + "px";
  board.style.transform = "translate(-50%,-50%) scale(" + scale + ")";
  board.classList.toggle("compact", height < 852);
  board.classList.toggle("stacked", height >= 1100);
  board.classList.toggle("tablet", height >= 1530 && height < 1940);
  board.classList.toggle("tall", height >= 1940);
  board.classList.toggle("phone", height >= 2180);
  board.style.setProperty("--edge", Math.min(150, (w / scale - 1440) / 2) + "px");
  hover = null;
  if (game && view) {
    const wallet = $("#money img").getBoundingClientRect();
    view.wallet = point({ clientX: wallet.left + wallet.width / 2, clientY: wallet.bottom });
  }
}
new ResizeObserver(resize).observe(viewport);
resize();
function hint(text) {
  clearTimeout(timer);
  $("#hint").textContent = text;
  timer = setTimeout(() => ($("#hint").textContent = ""), 1750);
}
function imageCard(k) {
  const p = defenders[k];
  return (
    '<button class="card" data-id="' +
    k +
    '" aria-label="' +
    p.name +
    " " +
    p.cost +
    '">' +
    img(k === "laugh" ? "idle" : k) +
    "<div>" +
    p.name +
    "<small>" +
    img("ball") +
    p.cost +
    "</small></div><u></u></button>"
  );
}
function buildCards() {
  $("#cards").innerHTML = keys.map(imageCard).join("");
  cards = [...document.querySelectorAll(".card")];
  cards.forEach((btn) => {
    btn.title = defenders[btn.dataset.id].desc;
    btn.onclick = () => select(btn.dataset.id);
  });
}
function select(k) {
  if (modal || !game || k === undefined) return;
  if (selected === k) k = "";
  if (k && k !== "spade") {
    if (game.cash < defenders[k].cost)
      return hint("还差 " + (defenders[k].cost - game.cash) + " 点，快收奶蛙球！");
    if (game.cool[k] > 0) return hint("再等 " + Math.ceil(game.cool[k]) + " 秒");
  }
  sound("click");
  selected = k;
  hint("");
  sync();
}
$("#spade").onclick = () => select("spade");
$("#speed").onclick = () => {
  speed = speed === 1 ? 2 : 1;
  $("#speed").textContent = speed + "×";
  sound("click");
};
$("#sound").onclick = () => {
  const silent = mute();
  $("#sound").classList.toggle("muted", silent);
  $("#sound").setAttribute("aria-pressed", String(!silent));
  sound("collect");
};
$("#book").onclick = () => book();
$("#pause").onclick = pause;
$("#start").onclick = () => {
  game.start();
  hint("");
  sync();
};
$("#skill").onclick = special;
function special() {
  if (!game.special())
    hint(game.charge < 100 ? "收球、击退绿蛙积攒笑气，满 100 释放" : "等绿蛙进场再释放");
}
function sync() {
  if (home || !game) return;
  $("#money strong").textContent = game.cash;
  $("#waveTitle").innerHTML =
    game.wave > game.waveCount
      ? "无尽挑战 · 第 <b>" + game.wave + "</b> 波"
      : stage +
        1 +
        " · " +
        game.level.name +
        "　<b>" +
        game.wave +
        "</b> / " +
        game.waveCount +
        " 波";
  $("#wave .track i").style.width =
    (game.wave > game.waveCount
      ? game.progress
      : (game.wave - 1 + game.progress) / game.waveCount) *
      100 +
    "%";
  $("#skill span").textContent = game.charge + " / 100";
  $("#skill").classList.toggle("full", game.charge >= 100);
  $("#skill i").style.width = game.charge + "%";
  $("#start").hidden = game.mode !== "ready";
  $("#back").hidden = game.mode !== "ready";
  $("#change").hidden = game.mode !== "ready" || game.wave !== 1 || available().length <= 5;
  $("#start span").textContent = game.wave === 1 ? "开始战斗" : "迎战第 " + game.wave + " 波";
  $("#spade").classList.toggle("selected", selected === "spade");
  for (const card of cards) {
    const k = card.dataset.id,
      cd = game.cool[k] || 0;
    card.classList.toggle("selected", selected === k);
    card.classList.toggle("insufficient", game.cash < defenders[k].cost);
    const mask = card.querySelector("u");
    mask.style.height = (100 * cd) / defenders[k].cd + "%";
    mask.textContent = cd > 0 ? Math.ceil(cd) : "";
  }
  $("#countdown").hidden = !(game.challenge > 0);
  if (game.challenge > 0) $("#countdown").textContent = "憋笑 " + Math.ceil(game.challenge) + " 秒";
}
function popup(type, title, html, closable = false) {
  modal = type;
  hover = null;
  hint("");
  overlay.hidden = false;
  dialog.innerHTML =
    '<div class="sheet"><h2 class="heading">' +
    title +
    "</h2>" +
    html +
    "</div>" +
    (closable ? '<button class="round close" aria-label="关闭">×</button>' : "");
  if (closable) $(".close").onclick = resume;
  board.querySelectorAll(":scope > :not(#overlay)").forEach((el) => (el.inert = true));
  dialog.querySelector("button")?.focus({ preventScroll: true });
}
function resume() {
  overlay.hidden = true;
  modal = "";
  board.querySelectorAll(":scope > :not(#overlay)").forEach((el) => (el.inert = false));
  last = performance.now();
  sync();
}
function pause() {
  if (["pause", "book", "choose", "leave"].includes(modal)) return resume();
  if (modal || home) return;
  const active = Array.from(game.perks, (k) => perks[k][0]).join("、");
  popup(
    "pause",
    "战斗暂停",
    "<p>第 " +
      game.wave +
      " 波　·　击退 " +
      game.kills +
      " 只绿蛙</p>" +
      (active ? "<p>已选 " + active + "</p>" : "") +
      '<button class="big" id="continue">继续游戏</button><button class="bevel" id="restart">重新开始</button><button class="bevel" id="exitMap">返回地图</button>',
    true,
  );
  $("#continue").onclick = resume;
  $("#exitMap").onclick = exitPrompt;
  $("#restart").onclick = () => {
    popup(
      "reset",
      "重新开始？",
      '<p>将清空当前阵容，回到第一波。</p><button class="big" id="reset">确定重开</button><button class="bevel" id="cancel">取消</button>',
      true,
    );
    $("#reset").onclick = reset;
    $("#cancel").onclick = resume;
  };
}
function book(enemy = false) {
  const list = Object.keys(enemy ? invaders : defenders);
  popup(
    "book",
    "奶蛙图鉴",
    '<div class="tabs"><button class="bevel ' +
      (!enemy ? "chosen" : "") +
      '" id="ally">植物伙伴</button><button class="bevel ' +
      (enemy ? "chosen" : "") +
      '" id="foe">绿蛙军团</button></div><div id="roster" class="tiles"></div><p id="detail">点击角色查看技能。</p><p class="note">奶蛙球每颗值 25 点。每行骑手救场一次。收球或击退绿蛙，攒满 100 点笑气可放大招。</p>',
    true,
  );
  $("#ally").onclick = () => book();
  $("#foe").onclick = () => book(true);
  roster(list, enemy, null);
}
function roster(list, enemy, draft) {
  const data = enemy ? invaders : defenders;
  $("#roster").innerHTML = list
    .map((k) => {
      const locked = !enemy && !available().includes(k);
      const caption = locked
        ? "通关第 " + (levels.findIndex((l) => l.award === k) + 1) + " 关解锁"
        : enemy
          ? "生命 " + data[k].hp
          : data[k].cost + " 点";
      return (
        '<button class="tile ' +
        (locked ? "locked" : "") +
        (draft?.includes(k) ? " picked" : "") +
        '" data-key="' +
        k +
        '">' +
        img(k) +
        data[k].name +
        "<small>" +
        caption +
        "</small></button>"
      );
    })
    .join("");
  dialog.querySelectorAll(".tile").forEach(
    (btn) =>
      (btn.onclick = () => {
        const key = btn.dataset.key;
        sound("click");
        $("#detail").textContent = data[key].name + " · " + data[key].desc;
        if (!draft) return;
        const at = draft.indexOf(key);
        if (at !== -1) draft.splice(at, 1);
        else if (draft.length === 5) {
          $("#detail").textContent += "　请先取消一张已选卡。";
          return;
        } else draft.push(key);
        btn.classList.toggle("picked", at === -1);
        $("#count").textContent = draft.length;
      }),
  );
}
function choose() {
  const draft = keys.slice();
  popup(
    "choose",
    levels[stage].name + " · 选择阵容",
    "<p>点击带勾的奶蛙可换下它。" +
      (home ? "已为你选好推荐阵容。" : "确认后重新布阵，资源全部返还。") +
      '</p><div class="tiles" id="roster"></div><p id="detail">' +
      levels[stage].intro +
      '</p><button class="big" id="deploy">开始布阵　<span id="count">' +
      draft.length +
      "</span> / 5</button>",
    true,
  );
  roster(available(), false, draft);
  $("#deploy").onclick = () => {
    if (draft.length !== 5) return ($("#detail").textContent = "请挑满 5 只奶蛙。");
    keys = draft;
    reset();
  };
}
function reward() {
  const options = Object.keys(perks).filter(
    (k) =>
      !game.perks.has(k) &&
      (!["iced", "pudding", "fire"].includes(k) || keys.includes(perks[k][2])),
  );
  const picks = [];
  while (options.length && picks.length < 3)
    picks.push(options.splice(Math.floor(Math.random() * options.length), 1)[0]);
  const extras = {
    cash: ["加个鸡腿", "额外获得 200 点资源。", "ball"],
    heal: ["睡个好觉", "全体回满生命，再获得 50 点笑气。", "laugh"],
    restore: ["骑手接单", "补回一名骑手。骑手全在时，直接充满笑气。", "courier"],
  };
  for (const key of Object.keys(extras)) if (picks.length < 3) picks.push(key);
  popup(
    "reward",
    "第 " + game.wave + " 波守住了！",
    '<p>奖励 75 点资源，再挑一个梗带进下一波</p><div class="choices">' +
      picks
        .map((k) => {
          const [name, desc, icon] = perks[k] || extras[k];
          return (
            '<button class="choice" data-key="' +
            k +
            '">' +
            img(icon) +
            "<b>" +
            name +
            "</b>" +
            desc +
            "</button>"
          );
        })
        .join("") +
      "</div>",
  );
  dialog.querySelectorAll(".choice").forEach(
    (btn) =>
      (btn.onclick = () => {
        game.advance(btn.dataset.key);
        resume();
        sound("collect");
      }),
  );
}
function over(won) {
  const score =
    1 +
    Number(game.bikes.filter((b) => b.state === "park").length >= 3) +
    Number(game.bikes.every((b) => b.state === "park"));
  const fresh = won && !record[stage];
  const reward = game.level.award;
  let saved = true;
  if (won) record[stage] = Math.max(record[stage], score);
  try {
    localStorage.naiwaStages = JSON.stringify(record);
    localStorage.naiwaBest = Math.max(Number(localStorage.naiwaBest) || 0, game.kills);
  } catch {
    saved = false;
  }
  const reveal =
    fresh && reward
      ? '<img class="reveal" src="' +
        imagePath(reward) +
        '" alt=""><p>解锁了 ' +
        defenders[reward].name +
        "！" +
        defenders[reward].desc +
        "</p>"
      : "";
  popup(
    "over",
    won ? "第 " + (stage + 1) + " 关守住了！" : "绿蛙冲进池塘了",
    (won
      ? '<div class="medals">' + stars(score) + "</div>"
      : img("green").replace("<img", '<img height="118"')) +
      '<p class="summary">' +
      game.level.name +
      "　·　击退 " +
      game.kills +
      " 只</p>" +
      reveal +
      (!saved ? "<p>当前浏览器无法保存进度，请保留此页面。</p>" : "") +
      '<button id="next" class="big">' +
      (!won ? "再来一局" : reward ? "下一关" : "无尽挑战") +
      '</button><button class="bevel" id="toMap">关卡地图</button>',
  );
  $("#next").onclick = () => {
    if (!won) return reset();
    if (!reward) {
      game.advance();
      resume();
      return;
    }
    showMap(stage + 1);
    enter();
  };
  $("#toMap").onclick = () => showMap(won ? Math.min(8, stage + 1) : stage);
}
function event(k, p) {
  if (k === "notice") {
    hint(p);
    sound("collect");
    return;
  }
  sound(k);
  view.event(k, p);
  if (["won", "lost", "reward"].includes(k)) {
    selected = "";
    if (k === "reward") reward();
    else over(k === "won");
  }
}
function reset() {
  clearTimeout(hostTimer);
  $("#host img").src = imagePath("idle");
  home = false;
  silence();
  board.classList.remove("home");
  buildCards();
  game = new Game(event, stage, keys);
  const theme = ["meadow", "sunset", "night"][Math.floor(stage / 3)];
  document.body.style.setProperty("--landscape", 'url("' + imagePath(theme) + '")');
  resize();
  $("#wave").style.setProperty("--part", 100 / game.waveCount + "%");
  hint("");
  selected = "";
  view.fx = [];
  speed = 1;
  $("#speed").textContent = "1×";
  resume();
}
function point(e) {
  const rect = field.getBoundingClientRect();
  const u = (e.clientX - rect.left) / rect.width,
    v = (e.clientY - rect.top) / rect.height;
  const x = u * 1440,
    y = v * 864;
  return { x, y, ...cell(x, y) };
}
function ballAt({ x, y }) {
  return game.balls.find((b) => {
    const pos = ballPos(b, anim);
    return Math.hypot(pos.x - x, pos.y - y) <= 38;
  });
}
board.addEventListener("pointermove", (e) => {
  if (modal || !game) return;
  hover = point(e);
  const { row, col } = hover;
  board.style.cursor =
    ballAt(hover) || game.plantAt(row, col)?.kind === "laugh"
      ? "pointer"
      : selected
        ? "crosshair"
        : "default";
});
board.onpointerleave = () => {
  hover = null;
};
board.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  if (selected) select("");
});
document.addEventListener("pointerdown", initAudio, { once: true });
board.addEventListener("click", (e) => {
  if (modal || !game || e.target.closest("button,aside,nav,#dialog")) return;
  const loc = point(e),
    { row, col } = loc;
  const ball = ballAt(loc);
  if (ball) {
    game.collect(ball);
    sync();
    return;
  }
  if (col < 0 || col >= 8 || row < 0 || row >= 5) return;
  if (selected) {
    if (game.place(selected, row, col)) {
      selected = "";
      hint("");
      sync();
    } else hint(selected === "spade" ? "这里没有能铲掉的奶蛙" : "这里被占了，换个格子吧");
  } else {
    const p = game.plantAt(row, col);
    if (p && p.kind === "laugh" && game.mode === "fight") {
      if (p.tickle > 0) hint("让我喘口气！");
      else game.tickle(p);
    } else if (p) {
      hint(defenders[p.kind].desc);
    } else {
      const foe = game.foes.find((e) => e.row === row && Math.floor(e.x) === col);
      if (foe) hint(invaders[foe.kind].desc);
    }
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && game?.mode === "fight" && !modal) pause();
});
function frame(now) {
  if (!modal && game && !home) {
    const dt = Math.min(0.09, (now - last) / 1000) * speed;
    anim += dt;
    let remaining = dt;
    while (remaining > 0) {
      const step = Math.min(1 / 60, remaining);
      game.step(step);
      remaining -= step;
    }
    view.draw(game, anim, dt, hover, selected);
    if ((refreshIn -= dt) <= 0) {
      sync();
      refreshIn = 0.12;
    }
  }
  last = now;
  requestAnimationFrame(frame);
}
showMap();
await artReady;
view = new Renderer($("#field"));
requestAnimationFrame(frame);

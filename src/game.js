import { levels, schedule } from "./levels.js";
export const defenders = {
  laugh: {
    name: "大笑奶蛙",
    cost: 50,
    cd: 5,
    hp: 140,
    desc: "每 10 秒笑出一颗奶蛙球。点肚皮挠痒痒，能让它提前笑。",
  },
  pea: {
    name: "豌豆奶蛙",
    cost: 100,
    cd: 3,
    hp: 170,
    desc: "向右发射豌豆，攻击同一行最前面的绿蛙。",
  },
  wall: {
    name: "土豆奶蛙",
    cost: 75,
    cd: 7,
    hp: 1050,
    desc: "用厚实的肚皮挡住绿蛙，给后排争取时间。",
  },
  ice: {
    name: "冰冻奶蛙",
    cost: 150,
    cd: 5,
    hp: 155,
    desc: "冰弹使绿蛙减速 45%，还能冻住奶茶，阻止回血。",
  },
  bomb: {
    name: "爆炸奶蛙",
    cost: 125,
    cd: 13,
    hp: 9999,
    desc: "落地半秒后爆笑，轰炸周围九格。可以直接扔到敌人脚下。",
  },
  melon: {
    name: "西瓜奶蛙",
    cost: 175,
    cd: 6,
    hp: 170,
    desc: "每 2.6 秒抛出一颗西瓜，砸伤目标和附近两行的绿蛙。",
  },
  lotus: {
    name: "莲花奶蛙",
    cost: 100,
    cd: 6,
    hp: 230,
    desc: "每 3 秒为周围九格的友军回复 80 点生命。",
  },
  durian: {
    name: "榴莲奶蛙",
    cost: 125,
    cd: 7,
    hp: 890,
    desc: "挨咬时挥拳，每秒对每个攻击者反弹 42 点伤害。",
  },
  twin: {
    name: "双管奶蛙",
    cost: 175,
    cd: 5,
    hp: 190,
    desc: "两根竹筒同时开火，每轮射出两颗豌豆。",
  },
  dj: {
    name: "茄子奶蛙",
    cost: 150,
    cd: 9,
    hp: 185,
    desc: "每 7 秒打碟一次，震退前方三行内的敌人并使其短暂跳舞。",
  },
  corn: {
    name: "玉米奶蛙",
    cost: 225,
    cd: 7,
    hp: 175,
    desc: "每 2 秒放电，电流能连跳攻击附近最多三只绿蛙。",
  },
};
export const invaders = {
  green: {
    name: "显眼包",
    hp: 138,
    speed: 0.225,
    bite: 33,
    desc: "笑得最大声的那个。成群时要小心。",
  },
  pot: {
    name: "脸盆蛙",
    hp: 370,
    speed: 0.18,
    bite: 42,
    desc: "顶着脸盆来蹭饭。盆掉了会恼羞成怒，立刻加速。",
  },
  run: {
    name: "下班蛙",
    hp: 119,
    speed: 0.49,
    bite: 37,
    desc: "打卡下班第一名。跑得飞快，遇上土豆就跑不动了。",
  },
  tea: {
    name: "吨吨蛙",
    hp: 235,
    speed: 0.22,
    bite: 39,
    desc: "边走边喝奶茶，每秒回血 12 点。冰弹能让它吸不动。",
  },
  king: {
    name: "肌肉蛙王",
    hp: 1500,
    speed: 0.14,
    bite: 97,
    desc: "半血时召唤两只下班蛙，之后每 12 秒再叫一只脸盆蛙。",
  },
};
export const perks = {
  thursday: ["疯狂星期四", "射手每发射 4 次，最后一发造成 4 倍伤害。", "pea"],
  slurp: ["吨吨吨", "自动吸入落地的奶蛙球，每颗多得 5 点。", "tea"],
  viral: ["笑容会传染", "大笑时，让相邻八格的射手攻速翻倍 5 秒。", "laugh"],
  pudding: ["这也能吃？", "土豆被吃光时原地爆炸，伤害周围九格。", "wall"],
  express: ["超时赔付", "补回所有骑手，今后骑手出发时返还 100 点。", "courier"],
  iced: ["全糖去冰", "冰弹再弹向邻行，对附近一只绿蛙造成同等伤害和减速。", "ice"],
  silly: ["乐极生悲", "全场爆笑伤害翻倍，绿蛙再多笑 2 秒。", "bolt"],
  bargain: ["拼好蛙", "每放下 3 只蛙，第 3 只全额返还。", "ball"],
  fire: ["红温了", "爆炸奶蛙的范围扩展到三行五列，冷却减半。", "bomb"],
};
export const lanes = 5,
  columns = 8;
const dist = (a, b) => Math.abs(a - b);
export class Game {
  constructor(emit = () => {}, stage = 0, deck = levels[stage].deck) {
    this.stage = stage;
    this.level = levels[stage];
    this.deck = deck;
    this.waveCount = this.level.waves.length;
    this.emit = emit;
    this.mode = "ready";
    this.wave = 1;
    this.cash = this.level.cash;
    this.charge = this.kills = this.time = this.placed = 0;
    this.perks = new Set();
    this.cool = {};
    this.plants = [];
    this.foes = [];
    this.shots = [];
    this.balls = [];
    this.bikes = Array.from({ length: lanes }, (_, row) => ({ row, x: -0.46, state: "park" }));
    this.nextBall = 7;
    this.setupWave();
  }
  setupWave() {
    this.elapsed = 0;
    this.challenge = 0;
    this.surprise = false;
    this.queue = schedule(this.stage, this.wave);
    this.total = this.queue.length;
  }
  get progress() {
    return Math.max(0, 1 - (this.foes.length + this.queue.length) / this.total);
  }
  start() {
    if (this.mode !== "ready") return;
    this.mode = "fight";
    this.emit("start");
  }
  spawn(kind, row, x = 8.32) {
    const base = invaders[kind];
    const hp = Math.round(
      base.hp *
        (0.8 + this.stage * 0.064 + (this.wave - 1) * 0.13 + Math.max(0, this.wave - 5) * 0.22) *
        (kind === "king" && this.stage < 6 ? 0.6 : 1),
    );
    this.foes.push({
      kind,
      row,
      x,
      hp,
      max: hp,
      hit: 0,
      slow: 0,
      stun: 0,
      rage: false,
      eating: false,
    });
  }
  addPlant(kind, row, col) {
    const hp = defenders[kind].hp;
    this.plants.push({
      kind,
      row,
      col,
      x: col + 0.5,
      hp,
      max: hp,
      timer: kind === "laugh" ? 4 + row * 0.55 : kind === "bomb" ? 0.5 : 0.2,
      boost: 0,
      hit: 0,
      act: 0,
      shots: 0,
      tickle: 0,
    });
  }
  plantAt(row, col) {
    return this.plants.find((p) => p.row === row && p.col === col);
  }
  place(kind, row, col) {
    if (
      !["ready", "fight"].includes(this.mode) ||
      row < 0 ||
      row >= lanes ||
      col < 0 ||
      col >= columns
    )
      return false;
    const existing = this.plantAt(row, col);
    if (kind === "spade") {
      if (!existing || (existing.kind === "bomb" && this.mode !== "ready")) return false;
      if (existing.placedWave === this.wave && this.mode === "ready") this.cash += existing.paid;
      this.plants.splice(this.plants.indexOf(existing), 1);
      this.emit("dig", existing);
      return true;
    }
    const type = defenders[kind];
    if (
      !this.deck.includes(kind) ||
      existing ||
      !type ||
      this.cash < type.cost ||
      this.cool[kind] > 0
    )
      return false;
    if (kind !== "bomb" && this.foes.some((e) => e.row === row && dist(e.x, col + 0.5) < 0.42))
      return false;
    const before = this.cash;
    this.placed++;
    if (!this.perks.has("bargain") || this.placed % 3) this.cash -= type.cost;
    else this.emit("label", { x: col + 0.5, row, text: "这单免了！" });
    if (this.mode === "fight")
      this.cool[kind] = type.cd * (kind === "bomb" && this.perks.has("fire") ? 0.5 : 1);
    this.addPlant(kind, row, col);
    Object.assign(this.plants.at(-1), { paid: before - this.cash, placedWave: this.wave });
    this.emit("plant", this.plants.at(-1));
    return true;
  }
  tickle(p) {
    if (this.mode !== "fight" || p.kind !== "laugh" || p.tickle > 0) return;
    p.tickle = 4;
    p.timer = Math.max(0, p.timer - 2.5);
    this.emit("label", { ...p, text: "别挠了！" });
  }
  collect(b, automatic = false) {
    const i = this.balls.indexOf(b);
    if (i === -1) return;
    if (!automatic) this.breakSilence();
    this.balls.splice(i, 1);
    const value = this.perks.has("slurp") ? 30 : 25;
    this.cash += value;
    this.charge = Math.min(100, this.charge + 6);
    this.emit("collect", { ...b, value });
  }
  breakSilence() {
    if (this.challenge <= 0) return;
    this.challenge = 0;
    this.emit("notice", "噗！没憋住，奖励飞了");
  }
  special() {
    if (this.mode !== "fight" || this.charge < 100 || !this.foes.length) return false;
    this.breakSilence();
    this.charge = 0;
    const up = this.perks.has("silly");
    for (const e of this.foes) {
      e.stun = up ? 5 : 3;
      e.hp -= up ? 280 : 140;
      e.hit = 0.2;
    }
    this.emit("special");
    return true;
  }
  explode(p) {
    const radius = p.kind === "bomb" && this.perks.has("fire") ? 2.51 : 1.51;
    for (const e of this.foes)
      if (dist(p.row, e.row) <= 1 && dist(p.x, e.x) < radius) {
        e.hp -= p.kind === "wall" ? 380 : 610;
        e.hit = 0.18;
      }
    this.emit("boom", { ...p, radius });
  }
  updatePlant(p, dt) {
    for (const k of ["act", "boost", "hit", "timer", "tickle"]) p[k] = Math.max(0, p[k] - dt);
    if (p.timer > 0 || ["wall", "durian"].includes(p.kind)) return;
    if (p.kind === "bomb") {
      this.explode(p);
      p.hp = 0;
    } else if (p.kind === "lotus") {
      p.timer = 3;
      for (const friend of this.plants) {
        if (
          friend.hp <= 0 ||
          friend.hp >= friend.max ||
          dist(friend.x, p.x) > 1 ||
          dist(friend.row, p.row) > 1
        )
          continue;
        friend.hp = Math.min(friend.max, friend.hp + 80);
        p.act = 0.5;
        this.emit("heal", friend);
      }
    } else if (p.kind === "dj") {
      const crowd = this.foes.filter(
        (e) => e.hp > 0 && dist(p.row, e.row) <= 1 && e.x >= p.x - 0.1 && e.x < 7.55,
      );
      if (!crowd.length) return;
      p.act = 1;
      p.timer = 7;
      for (const e of crowd) {
        e.x = Math.min(8, e.x + (e.kind === "king" ? 0.25 : 0.82));
        e.stun = 1.15;
        e.hp -= 30;
      }
      this.emit("dance", p);
    } else if (p.kind === "corn") {
      let from = p;
      const struck = new Set();
      while (struck.size < 3) {
        const next = this.foes
          .filter(
            (e) =>
              !struck.has(e) &&
              e.hp > 0 &&
              e.x >= p.x - 0.1 &&
              e.x < 8.2 &&
              (from === p ? e.row === p.row : Math.hypot(e.x - from.x, e.row - from.row) < 2.8),
          )
          .sort((a, b) => dist(a.x, from.x) - dist(b.x, from.x))[0];
        if (!next) break;
        struck.add(next);
        next.hp -= 95;
        next.hit = 0.17;
        this.emit("zap", { ...from, to: next });
        from = next;
      }
      if (struck.size) {
        p.timer = 2;
        p.act = 0.35;
      }
    } else if (p.kind === "laugh") {
      this.balls.push({
        x: Math.min(7.75, p.x + 0.62),
        y: p.row + 0.64,
        fromX: p.x + 0.1,
        fromY: p.row + 0.24,
        age: 0,
        life: 11,
      });
      p.act = 1.65;
      p.timer = 10;
      if (this.perks.has("viral"))
        for (const other of this.plants) {
          if (dist(other.row, p.row) <= 1 && dist(other.col, p.col) <= 1) other.boost = 5;
        }
      this.emit("laugh", p);
    } else if (
      this.foes.some((e) => e.hp > 0 && e.row === p.row && e.x >= p.x - 0.1 && e.x < 8.2)
    ) {
      const ice = p.kind === "ice",
        melon = p.kind === "melon";
      const count = p.kind === "twin" ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const crit = ++p.shots % 4 === 0 && this.perks.has("thursday");
        this.shots.push({
          x: p.x + 0.21,
          offset: i * 15,
          melon,
          origin: p.x,
          row: p.row,
          ice,
          crit,
          dmg: (melon ? 92 : ice ? 23 : 31) * (crit ? 4 : 1),
        });
      }
      p.act = 0.2;
      p.timer = (melon ? 2.6 : ice ? 1.36 : 1.16) * (p.boost > 0 ? 0.5 : 1);
      this.emit("shoot", p);
    }
  }
  updateEnemy(e, dt) {
    e.hit = Math.max(0, e.hit - dt);
    e.slow = Math.max(0, e.slow - dt);
    e.stun = Math.max(0, e.stun - dt);
    if (e.hp <= 0 || e.stun > 0) return;
    const { kind, row } = e;
    const base = invaders[kind];
    if (!e.rage && e.hp < e.max * 0.5) {
      e.rage = true;
      if (kind === "pot") this.emit("label", { ...e, text: "破防了！" });
      if (kind === "king") {
        this.emit("label", { ...e, text: "来人护驾！" });
        this.spawn("run", (row + 1) % 5);
        this.spawn("run", (row + 4) % 5);
        this.total += 2;
      }
    }
    if (kind === "tea" && !e.slow) e.hp = Math.min(e.max, e.hp + 12 * dt);
    if (kind === "king" && e.rage) {
      e.summon = (e.summon ?? 12) - dt;
      if (e.summon <= 0) {
        e.summon = 12;
        this.spawn("pot", row);
        this.total++;
        this.emit("label", { ...e, text: "小弟呢？" });
      }
    }
    const block = this.plants.find(
      (p) =>
        p.row === row && p.hp > 0 && p.kind !== "bomb" && e.x - p.x >= -0.13 && e.x - p.x <= 0.63,
    );
    e.eating = !!block;
    if (block) {
      block.hp -= base.bite * dt;
      if (block.kind === "durian") {
        e.hp -= 42 * dt;
        block.act = 0.25;
        if (!block.timer) {
          this.emit("punch", block);
          block.timer = 0.6;
        }
      }
      block.hit = 0.1;
      if (block.hp <= 0) {
        if (block.kind === "wall" && this.perks.has("pudding")) this.explode(block);
        this.emit("dig", block);
      }
    } else e.x -= base.speed * dt * (e.slow ? 0.55 : 1) * (kind === "pot" && e.rage ? 1.85 : 1);
    if (e.x <= 0.12) {
      const bike = this.bikes[row];
      if (bike.state === "park") {
        bike.state = "ride";
        this.emit("ride", bike);
      } else if (e.x < -0.23) {
        this.mode = "lost";
        this.emit("lost");
      }
    }
  }
  step(dt) {
    if (this.mode !== "fight") return;
    this.time += dt;
    this.elapsed += dt;
    if (!this.surprise && this.elapsed >= 8) {
      this.surprise = true;
      if (this.stage === 4 || this.wave > 5) {
        this.challenge = 6;
        this.emit("notice", "班主任来了！6 秒内不捡球、不放大招，奖励 100 点");
      } else if (this.total > this.level.waves[this.wave - 1].length)
        this.emit(
          "notice",
          [
            "",
            "",
            "打卡下班！",
            "桥上堵蛙了！",
            "",
            "奶茶买一送一！",
            "脸盆大军集合！",
            "全体起立！",
            "城门开了！",
          ][this.stage],
        );
    }
    if (this.challenge > 0 && (this.challenge -= dt) <= 0) {
      this.cash += 100;
      this.emit("notice", "憋笑成功！奖励 100 点");
    }
    while (this.queue.length && this.queue[0].at <= this.elapsed) {
      const n = this.queue.shift();
      this.spawn(n.kind, n.row);
    }
    for (const k in this.cool) this.cool[k] = Math.max(0, this.cool[k] - dt);
    if ((this.nextBall -= dt) <= 0) {
      this.nextBall = 8;
      this.balls.push({
        x: 1 + Math.random() * 5.9,
        y: 0.55 + Math.random() * 3.85,
        age: 0,
        life: 11,
        sky: true,
      });
    }
    for (const b of this.balls.slice()) {
      b.age += dt;
      if (this.perks.has("slurp") && b.age > 1) this.collect(b, true);
    }
    this.balls = this.balls.filter((b) => b.age < b.life);
    for (const p of this.plants) this.updatePlant(p, dt);
    for (const s of this.shots) {
      s.x += 5.15 * dt;
      const target = this.foes
        .filter((e) => e.hp > 0 && e.row === s.row && dist(e.x, s.x) < 0.39)
        .sort((a, b) => a.x - b.x)[0];
      if (!target) continue;
      const targets = [target];
      if (s.melon) {
        this.emit("splash", target);
        for (const other of this.foes)
          if (other !== target && dist(other.row, target.row) <= 1 && dist(other.x, target.x) < 1.4)
            targets.push(other);
      }
      if (s.ice && this.perks.has("iced")) {
        const second = this.foes.find(
          (e) => dist(e.row, s.row) === 1 && dist(e.x, s.x) < 1.7 && e.hp > 0,
        );
        if (second) targets.push(second);
      }
      for (const e of targets) {
        e.hp -= s.dmg;
        e.hit = 0.13;
        if (s.ice) e.slow = 3;
        this.emit("hit", { ...e, ice: s.ice, crit: s.crit });
      }
      s.x = 10;
    }
    this.shots = this.shots.filter((s) => s.x < 8.6);
    for (const e of this.foes) {
      this.updateEnemy(e, dt);
      if (this.mode === "lost") return;
    }
    this.plants = this.plants.filter((p) => p.hp > 0);
    for (const b of this.bikes)
      if (b.state === "ride") {
        b.x += dt * 5.6;
        for (const e of this.foes) if (e.row === b.row && dist(e.x, b.x) < 0.68) e.hp = 0;
        if (b.x > 8.8) {
          b.state = "gone";
          if (this.perks.has("express")) this.cash += 100;
        }
      }
    this.foes = this.foes.filter((e) => {
      if (e.hp > 0) return true;
      this.kills++;
      this.charge = Math.min(100, this.charge + 5);
      this.emit("defeat", e);
      return false;
    });
    if (!this.foes.length && !this.queue.length && !this.bikes.some((b) => b.state === "ride")) {
      for (const b of this.balls.slice()) this.collect(b, true);
      this.shots = [];
      this.mode = this.wave === this.waveCount ? "won" : "reward";
      this.emit(this.mode);
    }
  }
  advance(perk) {
    if (!["won", "reward"].includes(this.mode)) return;
    if (perk === "restore") {
      const bike = this.bikes.find((b) => b.state === "gone");
      if (bike) Object.assign(bike, { state: "park", x: -0.46 });
      else this.charge = 100;
    } else if (perk === "cash") this.cash += 200;
    else if (perk === "heal") {
      for (const p of this.plants) p.hp = p.max;
      this.charge = Math.min(100, this.charge + 50);
    } else if (perk) {
      this.perks.add(perk);
      if (perk === "express")
        for (const b of this.bikes) Object.assign(b, { state: "park", x: -0.46 });
      if (perk === "bargain") this.placed = 0;
    }
    this.cash += 75;
    this.cool = {};
    this.wave++;
    this.setupWave();
    this.mode = "ready";
  }
}

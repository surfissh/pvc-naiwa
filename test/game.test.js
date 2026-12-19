import { levels, unlocked } from "../src/levels.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Game } from "../src/game.js";

function tick(g, seconds) {
  for (let i = 0; i < 60 * seconds; i++) g.step(1 / 60);
}

test("布阵阶段时间停止，选卡不能透支或覆盖奶蛙", () => {
  const g = new Game();
  tick(g, 2);
  assert.equal(g.time, 0);
  assert.equal(g.plants.length + g.foes.length + g.balls.length, 0);
  assert.equal(g.place("ice", 1, 0), false);
  assert.ok(g.place("pea", 4, 2));
  assert.equal(g.place("pea", 4, 2), false);
  assert.equal(g.cash, 250);
  assert.ok(g.place("spade", 4, 2));
  assert.equal(g.cash, 350);
  g.start();
  tick(g, 7.1);
  const ball = g.balls[0];
  g.collect(ball);
  g.collect(ball);
  assert.equal(g.cash, 375);
});
test("挠肚皮可以催出奶蛙球，放置技能受冷却限制", () => {
  const g = new Game();
  g.place("laugh", 1, 0);
  g.start();
  g.tickle(g.plants[0]);
  g.tickle(g.plants[0]);
  assert.ok(g.place("pea", 1, 1));
  assert.ok(!g.place("pea", 3, 1));
  tick(g, 2.2);
  assert.equal(g.balls.length, 1);
  tick(g, 1);
  assert.ok(g.place("pea", 3, 1));
});
test("每行仅有一次外卖救援，骑手经过后再次失守会输", () => {
  const g = new Game();
  g.foes = [];
  g.start();
  g.spawn("green", 3, 0.1);
  g.spawn("green", 3, 6);
  tick(g, 2);
  assert.equal(g.kills, 2);
  assert.equal(g.bikes[3].state, "gone");
  g.spawn("green", 3, 0.1);
  tick(g, 2);
  assert.equal(g.mode, "lost");
});
test("奶茶回血受冰冻抑制，全场爆笑能暂停移动", () => {
  const g = new Game();
  g.foes = [];
  g.start();
  g.spawn("tea", 3, 6);
  const e = g.foes[0];
  e.hp = 160;
  tick(g, 0.5);
  assert.ok(e.hp > 165);
  e.slow = 1;
  const hp = e.hp;
  tick(g, 0.5);
  assert.equal(e.hp, hp);
  g.charge = 100;
  assert.ok(g.special());
  assert.equal(g.charge, 0);
  const x = e.x;
  tick(g, 1);
  assert.equal(e.x, x);
});
test("憋笑会奖励耐心，手动捡球提前结束挑战", () => {
  for (const pickup of [true, false]) {
    const g = new Game(() => {}, 4);
    g.wave = 2;
    g.setupWave();
    g.start();
    tick(g, 8.2);
    assert.ok(g.challenge > 0);
    if (pickup) g.collect(g.balls[0]);
    tick(g, 6);
    assert.equal(g.cash, pickup ? 475 : 550);
  }
});
test("每次通关只解锁下一关推荐的植物，九关牌组均可用", () => {
  const awards = new Set();
  for (const [stage, level] of levels.entries()) {
    for (const k of level.deck) assert.ok(unlocked(stage).includes(k));
    if (level.award) {
      assert.ok(!unlocked(stage).includes(level.award));
      assert.ok(unlocked(stage + 1).includes(level.award));
      awards.add(level.award);
    }
  }
  assert.equal(awards.size, 8);
  assert.equal(unlocked(9).length, 11);
});
test("新植物触发治疗、反伤、连发、溅射、控场与连锁电击", () => {
  const g = new Game(() => {}, 8);
  g.addPlant("lotus", 2, 0);
  g.addPlant("durian", 2, 1);
  g.plants[1].hp = 500;
  g.spawn("pot", 2, 2);
  g.spawn("pot", 1, 2.1);
  g.spawn("pot", 3, 2.1);
  g.start();
  tick(g, 0.3);
  assert.ok(g.plants[1].hp > 500);
  assert.ok(g.foes[0].hp < g.foes[0].max);
  g.addPlant("twin", 2, 0);
  g.updatePlant(g.plants.at(-1), 0.3);
  assert.equal(g.shots.length, 2);
  g.shots = [];
  g.plants.pop();
  g.addPlant("melon", 2, 0);
  tick(g, 0.51);
  assert.ok(g.foes[1].hp < g.foes[1].max);
  g.addPlant("corn", 2, 0);
  const hp = g.foes[2].hp;
  g.updatePlant(g.plants.at(-1), 0.3);
  assert.equal(g.foes[2].hp, hp - 95);
  g.addPlant("dj", 2, 0);
  g.updatePlant(g.plants.at(-1), 0.3);
  assert.ok(g.foes[1].stun > 0);
});
for (const [stage, level] of levels.entries()) {
  test("推荐阵容守住第 " + (stage + 1) + " 关 " + level.name, () => {
    const g = new Game(() => {}, stage);
    const order = [1, 0, 2, 3, 4];
    const plan = [
      "laugh",
      "pea",
      g.deck.find((k) => ["twin", "ice", "melon"].includes(k)) || "pea",
      g.deck[4] || "pea",
      g.deck.includes("wall") ? "wall" : g.deck.includes("durian") ? "durian" : "pea",
    ];
    function fill(rows) {
      for (const col of order)
        for (const row of rows) {
          if (!g.plantAt(row, col) && plan[col] !== "bomb") g.place(plan[col], row, col);
        }
    }
    for (let w = 1; w <= g.waveCount; w++) {
      fill(new Set(g.queue.map((n) => n.row)));
      g.start();
      for (let t = 0; t < 130 && g.mode === "fight"; t++) {
        tick(g, 1);
        if (!g.challenge) for (const b of g.balls.slice()) g.collect(b);
        if (g.foes.length > 3 && !g.challenge) g.special();
        fill([2, 1, 3, 0, 4]);
      }
      assert.equal(g.mode, w === g.waveCount ? "won" : "reward");
      if (g.mode === "reward") g.advance();
    }
    if (!level.award) {
      g.advance();
      assert.equal(g.wave, 6);
      assert.equal(g.mode, "ready");
      g.start();
      tick(g, 1);
      assert.ok(g.foes.length);
    }
  });
}

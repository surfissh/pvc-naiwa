// Path positions are in the same 1440 x 864 world coordinates as the battlefield.
export const levels = [
  {
    name: "池塘初见",
    xy: [119, 493],
    intro: "先守中间三行，点奶蛙球攒资源。",
    cash: 350,
    waves: ["ggggg", "ggrgggg"],
    award: "ice",
    deck: ["laugh", "pea", "wall"],
  },
  {
    name: "风车冰室",
    xy: [293, 253],
    intro: "奶茶蛙会回血，给它的奶茶加点冰。",
    cash: 400,
    waves: ["ggtggg", "gtgrtgg", "tggtprgt"],
    award: "bomb",
    deck: ["laugh", "pea", "wall", "ice"],
  },
  {
    name: "下班高峰",
    xy: [422, 381],
    intro: "下班蛙成群冲刺，留点资源炸一波。",
    cash: 400,
    waves: ["grggrgg", "pgrrgrgg", "prrrgprgrr"],
    award: "melon",
    deck: ["laugh", "pea", "wall", "ice", "bomb"],
  },
  {
    name: "桥头吃瓜",
    xy: [562, 470],
    intro: "过桥的敌人挤在一起，西瓜能溅射邻行。",
    cash: 450,
    waves: ["pgggprgg", "tptgprgtp", "pptrptrgtptp"],
    award: "lotus",
    deck: ["laugh", "pea", "wall", "bomb", "melon"],
  },
  {
    name: "憋笑课堂",
    xy: [684, 358],
    intro: "班主任巡堂时别捡球，莲花能替前排回血。",
    cash: 450,
    waves: ["ggptgrtg", "ppgrtptg", "ptprtgpgpt", "ppkgrrpgptt"],
    award: "durian",
    deck: ["laugh", "pea", "wall", "melon", "lotus"],
  },
  {
    name: "全糖加冰",
    xy: [829, 250],
    intro: "奶茶第二杯半价。用榴莲反伤，冰弹断奶。",
    cash: 475,
    waves: ["gtgtptg", "ttgpgttpt", "pttgrpttptr", "pttkttpptrrt"],
    award: "twin",
    deck: ["laugh", "pea", "ice", "lotus", "durian"],
  },
  {
    name: "玉米地伏击",
    xy: [963, 375],
    intro: "脸盆蛙扎堆进场，双管火力专治铁头。",
    cash: 500,
    waves: ["pgrgpgpg", "pptprpgtpp", "pptrpptrptpg", "pprkptpprrptpt"],
    award: "dj",
    deck: ["laugh", "pea", "durian", "melon", "twin"],
  },
  {
    name: "蛙岛电音节",
    xy: [1107, 471],
    intro: "下班大军返场！茄子打碟能把它们震退。",
    cash: 500,
    waves: ["grgrprgrpg", "prrptrrppgr", "rttrprrppttrr", "rpkrprttrrprrpp"],
    award: "corn",
    deck: ["laugh", "pea", "twin", "ice", "dj"],
  },
  {
    name: "蛙王城堡",
    xy: [1255, 277],
    intro: "双王守城，玉米闪电能在三只绿蛙间连跳。",
    cash: 525,
    waves: ["ggpgrgptgp", "pprgtptgrpg", "rrttkppttrrr", "tpprtppgptrprtt", "ppkrrtppktpprrptp"],
    award: null,
    deck: ["laugh", "pea", "twin", "durian", "corn"],
  },
];
export function unlocked(cleared) {
  return levels[0].deck.concat(
    levels
      .slice(0, cleared)
      .map((l) => l.award)
      .filter(Boolean),
  );
}
const kinds = { g: "green", p: "pot", t: "tea", r: "run", k: "king" };
export function schedule(stage, wave) {
  const level = levels[stage],
    endless = wave > level.waves.length;
  let pattern = level.waves[Math.min(wave, level.waves.length) - 1];
  if (endless) pattern += "k".repeat(Math.min(7, wave - 5));
  const rows = stage === 0 ? (wave === 1 ? [2, 1, 3, 2, 1] : [0, 4, 2, 1, 3]) : [2, 0, 4, 1, 3];
  const gap = Math.max(0.72, 3.28 - 0.185 * stage - 0.2 * (wave - 1));
  const queue = Array.from(pattern, (ch, i) => ({
    kind: kinds[ch],
    row: rows[(i + Math.floor(i / 5) + wave - 1) % rows.length],
    at: 0.5 + i * gap,
  }));
  const rush = (kind, at) => {
    for (let row = 0; row < 5; row++) queue.push({ kind, row, at: at + 0.2 * row });
  };
  if ((stage === 2 && wave === 3) || (stage === 7 && wave > 1)) rush("run", 10);
  if (stage === 3) rush("green", 9);
  if (stage === 5 && wave > 1) rush("tea", 11);
  if (stage === 6 && wave > 1) rush("pot", 11);
  if (stage === 8 && wave > 2) rush(wave === 4 ? "run" : "tea", 10);
  return queue.sort((a, b) => a.at - b.at);
}

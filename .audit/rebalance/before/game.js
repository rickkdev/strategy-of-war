import { startTruce, stepTruce, truceDue } from "./truce.js";
import {
  seedHeroes,
  matchup,
  station,
  settleHeroes,
  clashHeroes,
  keepCounter,
  heroPriority,
  beats,
} from "./heroes.js";
import * as evo from "./evolutions.js";
import { campaignIncome, earn, tickCoins, collectCoin } from "./coins.js";
import { stepCommands } from "./commands.js";
import { reinforce, logisticsCapture } from "./logistics.js";
import { profile } from "./progression.js";
import { generateWorld, realmName, enemyCount, regionCount } from "./world.js";
import {
  officers,
  objectiveFor,
  owned,
  eventTick,
  wave,
  checkObjective,
  notify,
} from "./campaign.js";
import {
  mapRule,
  capital,
  boss,
  attackPercent,
  capitalDelay,
  lastStand,
} from "./handicaps.js";
import { connectBorders } from "./borders.js";
export const countries = [
  ["Frostholm", 302, 109],
  ["Highland", 541, 84],
  ["Ravenhold", 787, 112, 2],
  ["Westvale", 143, 239, 1],
  ["Alder", 393, 241],
  ["Stormfall", 639, 221],
  ["Eastwatch", 937, 252],
  ["Oakheart", 226, 398],
  ["Kingsmere", 482, 370],
  ["Redmoor", 739, 383],
  ["Dunwall", 965, 431],
  ["Greenhaven", 323, 548, 3],
  ["Ironwood", 592, 533],
  ["Suncrest", 823, 555, 4],
];
export const names = [
  "Neutral",
  "You",
  "Crimson",
  "Jade",
  "Amber",
  "Violet",
  "Copper",
  "Pearl",
  "Rose",
  "Moss",
  "Indigo",
  "Bronze",
  "Orchid",
  "Mint",
  "Rust",
  "Lemon",
  "Slate",
  "Coral",
];
export const colors = [
  "#a2b3c5",
  "#469aff",
  "#ff6868",
  "#45d5a1",
  "#ffbc48",
  "#ba84ff",
  "#f0854f",
  "#d5e8e4",
  "#f275bd",
  "#94c65e",
  "#8071ef",
  "#c09a65",
  "#dc60ed",
  "#3beed6",
  "#bc5144",
  "#ebe263",
  "#799bae",
  "#ff9c99",
];
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const amount = (c, p) => Math.ceil((c.n * p) / 100);
const frontlineGain = 8;
export const perks = {
  bloodlust: [
    "Bloodlust",
    (n) => "Survivors recruit " + 10 * n + "% of defeated troops",
  ],
  fortress: [
    "Fortress",
    (n) => "+" + 10 * n + "% defense after holding a country for 30s",
  ],
  momentum: [
    "Momentum",
    (n) => "+" + 5 * n + "% speed per conquest until you lose a country",
  ],
  empire: [
    "Empire",
    (n) => "+" + 2 * n + "% production per country you control",
  ],
  scorched: [
    "Scorched Earth",
    (n) => "Halt recruitment for " + 5 * n + "s in countries you lose",
  ],
  reinforcement: [
    "Reinforcement",
    (n) => "+" + 25 * n + "% speed toward friendly countries",
  ],
  march: ["Forced march", (n) => "+" + 20 * n + "% army speed"],
  muster: [
    "Recruiters",
    (n) =>
      "+" +
      n +
      (n === 1 ? " troop" : " troops") +
      " per country every 4 seconds",
  ],
  rally: ["Rally perk", (n) => "+" + 6 * n + " troops on each first capture"],
  frontline: [
    "Hold the line",
    (n) => "+" + frontlineGain * n + "% defense along enemy borders",
  ],
  industry: [
    "Foundries",
    (n) =>
      "+" +
      n +
      (n === 1 ? " troop" : " troops") +
      " per second in gold-star countries",
  ],
  reserve: [
    "Vanguard",
    (n) => "+" + 16 * n + " troops now and at each map start",
  ],
};
const baseTable = [1, 2, 1, 3, 1, 2, 1, 2, 1, 3];
const veteranTable = [1, 2, 3, 3, 2, 3, 3, 2, 3, 3];
const playerXpCap = 80;
export const epicTable = [3, 3, 4, 3];
export const rarityNames = ["", "Common", "Rare", "Epic", "Legendary"];
function available(f) {
  return Object.keys(perks).filter(
    (key) =>
      ![
        "march",
        "bloodlust",
        "fortress",
        "empire",
        "scorched",
        "momentum",
        "reinforcement",
      ].includes(key) || f.build[key] < 5,
  );
}
export function rollRewards(f, random = Math.random, fortune = 0) {
  const pool = available(f);
  const table = f.need === playerXpCap ? veteranTable : baseTable;
  return Array.from({ length: 3 }, () => {
    const [key] = pool.splice(Math.floor(random() * pool.length), 1);
    // Resolve both stops up front so skipping never changes the reward.
    let baseStop = Math.floor(random() * table.length);
    if (fortune && random() < fortune * 0.05) {
      const second = Math.floor(random() * table.length);
      if (table[second] > table[baseStop]) baseStop = second;
    }
    const bonusStop =
      table[baseStop] === 3 ? Math.floor(random() * epicTable.length) : null;
    const rank = bonusStop === null ? table[baseStop] : epicTable[bonusStop];
    return {
      key,
      rank,
      table,
      fortune,
      baseStop,
      bonusStop,
      rarity: rarityNames[rank],
      description: perks[key][1](rank),
    };
  });
}
export function march(g, id, destination) {
  const { build, streak } = g.factions[id];
  const reinforcing = destination && friendly(g, id, destination.owner);
  const bonus =
    (id === 1
      ? g.progress.ranks.speed * 3 +
        (reinforcing ? 5 * g.progress.ranks.reinforcement : 0)
      : 0) +
    20 * build.march +
    5 * build.momentum * streak +
    (reinforcing ? 25 * build.reinforcement : 0);
  const frenzy =
    build.bloodlust && build.momentum ? Math.min(streak, 6) * 10 : 0;
  return 62 * (1 + (bonus + frenzy) / 100);
}
export function rate(g, c) {
  if (!c.owner || c.blockedUntil > g.time) return 0;
  const { build } = g.factions[c.owner];
  let base = c.rate + build.muster / 4 + (c.star ? build.industry : 0);
  if (build.fortress && build.empire)
    for (const n of c.neighbors.values())
      if (n.owner === c.owner && g.time - n.heldSince >= 30) base++;
  if (c.owner === 1 && c.star && evo.active(g, 21) && g.goldenUntil > g.time)
    base *= 2;
  if (g.boomUntil > g.time) base *= 2;
  const count = build.empire
    ? g.lands.filter((other) => other.owner === c.owner).length
    : 0;
  return (
    (c.owner === 1
      ? 1 +
        g.progress.ranks.recruitment * 0.03 +
        (c.star ? g.progress.ranks.industry * 0.05 : 0)
      : 1) *
    ((base * (100 + 2 * build.empire * count)) / 100) *
    (lastStand(g, c) ? 2 : 1)
  );
}
const enemyPerkStage = 4;
export const outerScale = 6;
export function create(previous, options = {}) {
  const expanding = previous && previous.phase < previous.regions;
  const stage = expanding ? previous.stage : (previous?.stage ?? 0) + 1;
  const phase = expanding ? previous.phase + 1 : 0;
  const regions = regionCount(stage);
  const allied =
    !regions && ((stage % 2 === 1 && stage >= 5) || stage % 6 === 0);
  const enemies = enemyCount(stage, phase, allied);
  const officer = previous?.officer ?? options.officer ?? 0;
  const cores = expanding
    ? [
        ...previous.lands
          .filter((c) => c.core)
          .reverse()
          .map(({ name, n }) => ({ name, n: Math.min(200, n) })),
        {
          name: previous.realm.split(" ")[0],
          n: Math.min(
            200,
            40 +
              Math.floor(
                owned(previous)
                  .filter((c) => !c.core)
                  .reduce((sum, c) => sum + c.n, 0) * 0.25,
              ),
          ),
        },
      ]
    : [];
  const factions = names.map((_, id) => ({
    level: 1,
    xp: 0,
    need: id === 1 ? 10 : 20,
    build: Object.fromEntries(Object.keys(perks).map((k) => [k, 0])),
    ...(id === 1 && previous
      ? { ...previous.factions[1], build: { ...previous.factions[1].build } }
      : {}),
    streak: 0,
  }));
  if (!previous && officers[officer].perk)
    factions[1].build[officers[officer].perk] = officer === 3 ? 2 : 1;
  const g = {
    discovery: previous?.discovery,
    lastTruce: previous?.lastTruce,
    truceStage: previous?.truceStage,
    background: !!options.background,
    activeEvolutions: [...(previous?.activeEvolutions ?? [])],
    feats: [],
    combo: { count: 0, last: 0, best: previous?.combo?.best ?? 0 },
    progress: previous?.progress ?? options.progress ?? profile(),
    practice: previous?.practice ?? false,
    priority: null,
    defeated: new Set(),
    income: previous?.income ?? campaignIncome(),
    nextCoin: 5 + Math.random() * 5,
    coin: null,
    academyCredit: previous?.academyCredit ?? 0,
    stage,
    phase,
    regions,
    cores,
    officer,
    nameCursor: previous?.nameCursor ?? 0,
    seed: previous?.seed ?? Math.floor(Math.random() * 1e8),
    realm: realmName(stage, phase),
    objective: objectiveFor(stage),
    freezeUntil: 0,
    boomUntil: 0,
    cooldown: { freeze: 0, rally: 0 },
    waves: 0,
    holder: 0,
    holdStart: 0,
    rule: mapRule(stage),
    allied,
    enemies,
    factions,
    time: 0,
    tick: 0,
    ends: null,
    sweep: null,
    commanders: Array.from({ length: enemies }, (_, i) => ({
      id: i + 2,
      next:
        stage === 1
          ? 9
          : (stage === 5 ? 7 : stage === 2 ? 6 : 4) +
            i * (stage === 5 ? 4 : 2) +
            Math.random() * 1.5,
      pace: 0.9 + Math.random() * 0.25,
      commitment: 60 + Math.random() * 15,
      pending: [],
    })),
    units: [],
    hits: [],
    impacts: [],
  };
  // Activate the same board the player watched while clearing the region.
  const outer = previous?.outer;
  if (outer) {
    g.lands = outer.lands;
    g.units = outer.units;
    g.outline = outer.outline;
    g.nameCursor = outer.nameCursor;
    g.factions = outer.factions;
    g.factions[1] = factions[1];
    g.commanders = outer.commanders;
    for (const ai of g.commanders) ai.next = Math.max(0, ai.next - outer.time);
    for (const c of g.lands) {
      c.heldSince -= outer.time;
      c.blockedUntil = Math.max(0, c.blockedUntil - outer.time);
      if (c.core) {
        c.n = cores.find((core) => core.name === c.name).n;
        const prior = previous.lands.find(
          (land) => land.core && land.name === c.name,
        );
        // The newest core represents the countries consolidated into this region.
        const residents = prior
          ? [prior]
          : previous.lands.filter((land) => !land.core && land.owner === 1);
        c.heroes = residents.flatMap((land) => land.heroes ?? []);
        c.heldSince = 0;
      }
    }
    g.home = g.lands[0];
    g.beacon = null;
  } else {
    g.lands = generateWorld(g, countries).map(
      ([name, x, y, owner = 0, core], i) => {
        const star = i === 8 || (stage > 1 && !owner && Math.random() < 0.22);
        return {
          name,
          core: !!core,
          x,
          y,
          owner,
          capital: owner,
          star,
          n: core
            ? core.n
            : owner
              ? 60 +
                (owner === 1
                  ? 16 * factions[1].build.reserve + (officer === 2 ? 16 : 0)
                  : regions
                    ? 4 * phase
                    : stage === 5
                      ? -6
                      : 3 * (stage - 1))
              : stage === 1
                ? [17, 25, 0, 0, 12, 16, 19, 21, 30, 14, 20, 19, 18, 22][i]
                : 12 + Math.floor(Math.random() * 17),
          rate: core ? 6 : owner || star ? 3 : 2,
          heldSince: 0,
          blockedUntil: 0,
          recruits: 0,
          claimed: new Set([owner]),
        };
      },
    );
    g.home = g.lands.find((c) => c.owner === 1);
    g.beacon = g.objective === "hill" ? g.lands[0] : null;
    connectBorders(g.lands);
    for (let id = 2; id <= enemies + 1; id++) {
      const f = factions[id];
      const startingRanks = regions
        ? Math.min(10, Math.floor(stage / 2) + phase)
        : stage === 5
          ? 1
          : Math.min(28, 2 * (stage - enemyPerkStage));
      for (let j = 0; j < startingRanks; j++) upgrade(g, id, randomPerk(f));
    }
  }
  if (outer) {
    for (const ai of g.commanders) {
      const id = ai.id;
      if (
        !g.lands.some((c) => c.owner === id) &&
        !g.units.some((u) => u.owner === id)
      )
        continue;
      for (const key of previous.factions[id]?.prizes ?? []) {
        upgrade(g, id, key, 4);
        (g.factions[id].prizes ??= []).push(key);
      }
    }
  }
  seedHeroes(g);
  if (!g.background && !expanding) g.home.n += 5 * g.progress.ranks.army;
  if (!g.background && phase < regions)
    g.outer = create(g, { background: true });
  return g;
}
// 104 first captures across maps 1–9, assuming roughly 60% on timed objectives.
// Use a consistent starting build for campaigns that skip to Map 10.
export function createMap10Campaign(officer = 0) {
  let g = create(null, { officer });
  while (g.stage < 9) g = create(g);
  const player = g.factions[1];
  player.xp = 1040;
  for (const [key, rank] of [
    ["march", 4],
    ["reserve", 3],
    ["muster", 3],
    ["frontline", 2],
    ["bloodlust", 4],
    ["momentum", 2],
    ["fortress", 2],
    ["empire", 3],
    ["rally", 4],
    ["reinforcement", 2],
    ["industry", 1],
    ["scorched", 1],
    ["muster", 4],
    ["frontline", 3],
    ["momentum", 2],
    ["rally", 3],
  ]) {
    levelUp(player);
    upgrade(g, 1, key, rank);
  }
  g.practice = true;
  return create(g);
}
function randomPerk(f) {
  const keys = available(f);
  return keys[Math.floor(Math.random() * keys.length)];
}
export function upgrade(g, id, key, rank = 1) {
  const f = g.factions[id];
  f.build[key] += rank;
  f.level++;

  if (key === "reserve") {
    const home =
      g.lands.filter((c) => c.owner === id).sort((a, b) => a.n - b.n)[0] ??
      g.units.find((u) => u.owner === id);
    if (home) home.n += 16 * rank;
  }
}
function capture(g, c, id, from) {
  logisticsCapture(g, c, id, from);
  const xp = (id === 1 || g.stage >= enemyPerkStage) && !c.claimed.has(id);

  if (g.priority === c) g.priority = null;
  if (id === 1 && !g.background && !g.practice && !g.sweep) {
    if (xp) earn(g, "captures", 1);
    if (
      c.owner > 1 &&
      !g.lands.some((other) => other !== c && other.owner === c.owner)
    )
      g.defeated.add(c.owner);
  }
  g.defeated.delete(id);
  const loser = g.factions[c.owner];
  if (loser.build.scorched && loser.build.reinforcement) {
    for (const n of c.neighbors.values()) if (n.owner === c.owner) n.n += 12;
  }
  loser.streak = 0;
  g.factions[id].streak++;
  c.blockedUntil = g.time + 5 * loser.build.scorched;
  c.heldSince = g.time;
  c.recruits = 0;
  c.capital = 0;
  c.owner = id;
  if (!xp) return false;
  c.claimed.add(id);
  const f = g.factions[id];
  c.n += 6 * f.build.rally;
  f.xp += 10;
  if (id === 1) {
    g.academyCredit += g.progress.ranks.academy;
    f.xp += Math.floor(g.academyCredit / 2);
    g.academyCredit %= 2;
  }
  if (id !== 1 && f.xp >= f.need) {
    levelUp(f, 60);
    const { key, rank } = rollRewards(f)[0];
    upgrade(g, id, key, rank);
  }
  return true;
}
export function levelUp(f, cap = playerXpCap) {
  f.xp -= f.need;
  f.need = Math.min(cap, f.need + 10);
}
const friendly = (g, a, b) => a === b || (g.allied && a > 1 && b > 1);
export function send(g, from, to, p) {
  if (
    g.truce ||
    g.sweep ||
    !from?.owner ||
    !from.n ||
    from === to ||
    g.ends !== null
  )
    return;
  dispatch(g, from, to, amount(from, p));
}

export function dispatch(g, from, to, n) {
  if (g.truce || !n) return;
  from.n -= n;
  const power = friendly(g, from.owner, to.owner)
    ? 100
    : attackPercent(g, from.owner, to);
  g.units.push({ owner: from.owner, x: from.x, y: from.y, from, to, n, power });
  if (!friendly(g, from.owner, to.owner) && from.heroes?.length)
    g.units.at(-1).hero = from.heroes.shift();
  evo.depart(g, g.units.at(-1));
}

export function defenseBonus(g, c) {
  if (!c.owner) return 0;
  const { build } = g.factions[c.owner];
  let bonus = g.time - c.heldSince >= 30 ? 10 * build.fortress : 0;
  let hostile = 0;
  for (const n of c.neighbors.values())
    if (n.owner && !friendly(g, c.owner, n.owner)) hostile++;
  if (hostile)
    bonus += (c.owner === 1 ? 10 : 0) + frontlineGain * build.frontline;
  if (capital(c) && g.rule === "armor")
    bonus += Math.max(0, 100 - 25 * hostile);
  if (boss(g, c)) bonus += 50;
  return bonus + (c.owner === 1 ? 2 * g.progress.ranks.defense : 0);
}
export function defenseStrength(g, c, n = c.n) {
  const reserves = boss(g, c) && !c.summoned ? 20 : 0;
  return Math.floor(((n + reserves) * (100 + defenseBonus(g, c))) / 100);
}
export function attackStrength(n, power = 100) {
  return n ? Math.max(1, Math.floor((n * power) / 100)) : 0;
}
function command(g, ai) {
  if (g.time < ai.next) return;
  const { id, pending } = ai;
  const interval =
    g.stage === 1
      ? 8
      : g.stage <= 3 || g.stage === 5
        ? 6
        : Math.max(2.5, 6 - g.stage * 0.5);
  ai.next = g.time + interval * ai.pace + Math.random() * 2.5;
  if (!pending.length) think(g, ai);
  const order = pending.shift();
  if (!order) return;
  const { from, to, owner, percent } = order;
  // Recheck the board before committing the next garrison.
  if (
    from.owner !== id ||
    keepCounter(g, ai, from) ||
    heroPriority(ai, from, to) === Infinity ||
    to.owner !== owner ||
    from.n < 24 ||
    g.units.some(
      (u) => u.to === from && !friendly(g, id, u.owner) && u.n >= from.n,
    )
  ) {
    pending.length = 0;
    return;
  }
  if (ai.personality === "tactician" && to.owner !== id && to.heroes?.length) {
    const index = from.heroes.findIndex(
      (h) => beats[h.type] === to.heroes[0].type,
    );
    if (index > 0) from.heroes.unshift(...from.heroes.splice(index, 1));
  }
  send(g, from, to, percent);
  if (pending.length) ai.next = g.time + 0.55 + Math.random() * 1.1;
}
function think(g, ai) {
  const { id, pending, commitment } = ai;
  const owned = g.lands.filter((c) => c.owner === id && !keepCounter(g, ai, c));
  const inbound = (c) =>
    g.units
      .filter((u) => u.to === c)
      .reduce((s, u) => s + (friendly(g, id, u.owner) ? u.n : -u.n), 0);
  const source = owned.sort(
    (a, b) => b.n + Math.min(0, inbound(b)) - a.n - Math.min(0, inbound(a)),
  )[0];
  if (!source || source.n + Math.min(0, inbound(source)) < 24) return;
  let best = Infinity,
    target;
  for (const c of g.lands) {
    if (g.background && c.core) continue;
    if (c === source || (c.owner !== id && friendly(g, id, c.owner))) continue;
    if (g.allied && !c.owner && g.units.some((u) => u.to === c && u.owner > 1))
      continue;
    const d = distance(c, source);
    const allyAttacking =
      g.allied &&
      c.owner === 1 &&
      g.units.some((u) => u.to === c && u.owner !== id && u.owner > 1);
    const defense =
      defenseStrength(g, c) + inbound(c) + (allyAttacking ? 45 : 0);
    if (c.owner === id && defense >= 0) continue;
    const score =
      c.owner === id
        ? d / 20 - 15
        : (defense * 100) / attackPercent(g, id, c) +
          capitalDelay(g, c, g.time + d / march(g, id)) * 3 +
          heroPriority(ai, source, c) +
          d * (c.owner ? 0.075 : 0.044) -
          c.rate * 5 +
          Math.random() * 12 -
          (c === g.beacon ? 32 : 0) -
          (c.owner === 1 ? Math.min(18, g.stage * 2) : 0);
    if (score < best) {
      best = score;
      target = c;
    }
  }
  if (!target) return;
  if (target.owner === id) {
    pending.push({ from: source, to: target, owner: id, percent: 70 });
    return;
  }
  // Combine several garrisons when one cannot break through.
  const wave = [];
  let strength = 0,
    travel = 0;
  for (const c of owned) {
    if (
      c.n + Math.min(0, inbound(c)) < 24 ||
      heroPriority(ai, c, target) === Infinity
    )
      continue;
    const percent = Math.round(commitment + Math.random() * 10 - 5);
    wave.push({ from: c, to: target, owner: target.owner, percent });
    strength += attackStrength(
      amount(c, percent),
      attackPercent(g, id, target),
    );
    travel = Math.max(travel, distance(c, target) / march(g, id));
    if (
      strength >
      defenseStrength(
        g,
        target,
        target.n +
          (target.owner
            ? rate(g, target) *
              (travel + capitalDelay(g, target, g.time + travel))
            : 0),
      )
    ) {
      pending.push(...wave);
      break;
    }
  }
}
function surrender(g, dt) {
  const sweep = g.sweep;
  sweep.delay -= dt;
  if (sweep.delay > 0) return;
  const c = sweep.remaining.reduce((a, b) =>
    distance(sweep.from, a) < distance(sweep.from, b) ? a : b,
  );
  sweep.remaining.splice(sweep.remaining.indexOf(c), 1);
  const before = g.factions[1].xp;
  const xp = capture(g, c, 1);
  sweep.xp += g.factions[1].xp - before;
  g.impacts.push({
    country: c,
    owner: 1,
    taken: true,
    xp,
    gained: g.factions[1].xp - before,
    sweep: true,
    final: !sweep.remaining.length,
    angle: Math.atan2(c.y - sweep.from.y, c.x - sweep.from.x),
  });
  sweep.from = c;
  sweep.delay = 0.34;
  if (!sweep.remaining.length) {
    g.ends = true;
    evo.winFeats(g);
  }
}
function raid(g) {
  const local = new Set(g.lands.filter((c) => c.owner > 1).map((c) => c.owner));
  const sources = g.outer.lands.filter((c) => local.has(c.owner) && c.n >= 32);
  const from = sources[Math.floor(Math.random() * sources.length)];
  if (!from) return;
  const x = 550 + (from.x - 550) * outerScale;
  const y = 325 + (from.y - 325) * outerScale;
  const to = owned(g).sort(
    (a, b) => distance(a, { x, y }) - distance(b, { x, y }),
  )[0];
  if (!to) return;
  const n = Math.min(35, Math.floor(from.n * 0.4));
  from.n -= n;
  g.units.push({
    owner: from.owner,
    x,
    y,
    from: { x, y },
    to,
    n,
    raid: true,
    hero: from.heroes?.shift(),
  });
  notify(
    g,
    "Outer raid · " + from.name + " → " + to.name + " · " + n + " troops",
  );
}

export function step(g, dt) {
  if (g.ends !== null) return;
  if (g.sweep) return surrender(g, dt);
  if (g.truce) return stepTruce(g, dt);
  if (truceDue(g, dt)) return startTruce(g);
  if (g.outer) {
    step(g.outer, dt * 0.4);
    g.outer.impacts.length = 0;
  }
  const previousTick = g.tick;
  g.time += dt;
  evo.evolutionTime(g);
  if (!g.background) {
    stepCommands(g);
    tickCoins(g);
  }
  if (Math.floor(g.time) > g.tick) {
    g.tick++;
    if (!g.background) eventTick(g);
    if (g.outer && g.tick % 30 === 20) raid(g);
    wave(g);
    evo.pulse(g, dispatch);
    for (const c of g.lands)
      if (c.owner) {
        if (g.background && c.core) continue;
        // Preserve fractional recruits across changes in territory count.
        c.recruits += Math.round(rate(g, c) * 1000);
        c.n += Math.floor(c.recruits / 1000);
        c.recruits %= 1000;
      }
  }
  for (const ai of g.commanders) command(g, ai);
  if (g.tick > previousTick && g.tick % 5 === 0) reinforce(g, dispatch);
  g.hits = g.hits.filter((h) => g.time - h.t < 0.55);
  for (const u of g.units) {
    if (u.breachAt || (u.owner > 1 && g.time < g.freezeUntil)) continue;
    const speed = u.raid && Math.hypot(u.x - 550, u.y - 325) > 500 ? 3 : 1;
    const r = Math.min(
      1,
      (dt * speed * evo.speedFactor(g, u) * march(g, u.owner, u.to)) /
        distance(u, u.to),
    );
    const x = u.x,
      y = u.y;
    u.x += (u.to.x - u.x) * r;
    u.y += (u.to.y - u.y) * r;
    if (g.coin) {
      collectCoin(g, u, x, y);
      if (!g.coin) evo.coinBonus(g);
    }
  }
  function recover(survivors, loss) {
    if (!survivors.n) return;
    const { build, streak } = g.factions[survivors.owner];
    const extra =
      build.bloodlust && build.momentum ? Math.min(streak, 6) * 5 : 0;
    survivors.n += Math.floor(
      (loss * Math.min(90, build.bloodlust * 10 + extra)) / 100,
    );
  }
  function fight(a, b) {
    const loss = Math.min(a.n, b.n);

    a.n -= loss;
    b.n -= loss;
    return loss;
  }
  for (const [i, a] of g.units.entries())
    for (let j = 0; j < i; j++) {
      const b = g.units[j];
      if (
        a.breachAt ||
        b.breachAt ||
        friendly(g, a.owner, b.owner) ||
        distance(a, b) >= 18
      )
        continue;
      if (!a.n || !b.n) continue;
      const { lostA, lostB } = clashHeroes(g, a, b);
      const loss = Math.max(lostA, lostB);
      evo.intercept(g, a, lostA);
      evo.intercept(g, b, lostB);
      recover(a, lostB);
      recover(b, lostA);
      g.hits.push({
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        t: g.time,
        owners: [a.owner, b.owner],
        loss,
        survivor: a.n ? a : b.n ? b : null,
      });
    }
  for (const u of g.units) {
    const c = u.to;
    if (!u.n || distance(u, c) > 0.01) continue;
    if (!friendly(g, c.owner, u.owner)) {
      u.arrivedAt ??= g.time;
      if (capital(c)) {
        u.breachAt ??= g.time + capitalDelay(g, c);
        if (u.breachAt > g.time) continue;
      }
      if (boss(g, c) && !c.summoned) {
        c.summoned = true;
        c.n += 20;
      }
      const original = c.n;
      const duel = matchup(g, u.hero, c.owner ? c.heroes?.[0] : null, c);
      const power = (evo.beforeCombat(g, u, c) * (100 + duel.attack)) / 100;
      const attack = { n: attackStrength(u.n, power) };
      const bonus = evo.siege(g, u, defenseBonus(g, c));
      const defend = () =>
        Math.floor(
          (Math.floor((c.n * (100 + bonus)) / 100) * (100 + duel.defense)) /
            100,
        );
      evo.guard(g, c, attack.n, defend());
      const strength = defend();
      const defense = { n: strength };
      const defenders = c.n;
      const arrived = Math.min(u.n, attack.n);
      const effectiveAttack = attack.n;
      fight(attack, defense);
      // Support improves combat without creating extra occupying troops.
      u.n = power > 100 ? Math.ceil((attack.n * 100) / power) : attack.n;
      const attackersLost = arrived - u.n;
      if (strength)
        c.n = Math.min(c.n - 1, Math.ceil((defense.n * c.n) / strength));
      if (!u.n)
        evo.defended(
          g,
          c,
          defenders - c.n,
          effectiveAttack,
          strength,
          defenders,
        );
      settleHeroes(g, u, c, u.n > 0, attackersLost, defenders - c.n, duel.ward);
      recover(u, defenders - c.n);
      recover(c, attackersLost);
      const taken = u.n > 0;
      const previous = c.owner,
        wasCapital = capital(c),
        remaining = c.n;
      const beforeXP = g.factions[1].xp;
      const xp = taken && capture(g, c, u.owner, u.from);
      if (taken) evo.conquered(g, c, previous, wasCapital, original, xp);
      g.impacts.push({
        country: c,
        owner: u.owner,
        previous,
        wasCapital,
        remaining,
        taken,
        xp,
        gained: g.factions[1].xp - beforeXP,
        angle: u.from ? Math.atan2(c.y - u.from.y, c.x - u.from.x) : 0,
      });
    } else evo.reinforceArrival(g, u, c);
    if (u.n) {
      station(u, c);
      c.n += u.n;
      u.n = 0;
    }
  }
  g.units = g.units.filter((u) => u.n);
  for (const id of g.defeated) {
    if (!g.units.some((u) => u.owner === id)) {
      earn(g, "eliminations", 10);
      g.defeated.delete(id);
    }
  }
  if (g.background || checkObjective(g)) {
    if (g.ends) evo.winFeats(g);
    return;
  }
  const alive = new Set([...g.units, ...g.lands].map((c) => c.owner));
  if (!alive.has(1)) g.ends = false;
  else if (
    ![...alive].some((owner) => owner > 1) &&
    g.lands.some((c) => c.owner === 1)
  ) {
    const remaining = g.lands.filter((c) => !c.owner);
    if (!remaining.length) {
      g.ends = true;
      evo.winFeats(g);
      return;
    }
    // The war is over. Settle friendly marches without another battle.
    for (const u of g.units) {
      station(u, u.to);
      u.to.n += u.n;
    }
    g.units = [];
    g.hits = [];
    const from =
      g.impacts.findLast((event) => event.taken && event.owner === 1)
        ?.country ?? g.lands.find((c) => c.owner === 1);
    g.sweep = { remaining, from, delay: 0.48, xp: 0 };
  }
}

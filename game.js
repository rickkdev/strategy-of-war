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
import { profile, startingTroopsPerRank } from "./progression.js";
import { mapRandom, generateWorld, realmName, enemyCount, regionCount } from "./world.js";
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
    (n) => "+" + 5 * n + "% speed per conquest, up to four until you lose land",
  ],
  empire: [
    "Empire",
    (n) => "+" + 2 * n + "% production per country, up to +40%",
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
  rally: ["Rally perk", (n) => "+" + 3 * n + " troops on each first capture"],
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
const veteranTable = [1, 2, 1, 3, 2, 3, 2, 2, 3, 3];
const playerXpCap = 120;
export const epicTable = [3, 3, 4, 3];
export const rarityNames = ["", "Common", "Rare", "Epic", "Legendary"];
export const limits = {
  bloodlust: 5,
  fortress: 3,
  momentum: 3,
  empire: 3,
  scorched: 3,
  reinforcement: 3,
  march: 4,
  muster: 6,
  rally: 4,
  frontline: 5,
  industry: 3,
  reserve: 4,
};
export const tactics = {
  drill: ["Field drill", "25% faster recruitment"],
  roads: ["Clear roads", "30% faster marches"],
  guard: ["Shield wall", "20% extra defense"],
};
function available(f, keys = Object.keys(limits)) {
  return keys.filter((key) => f.build[key] < limits[key]);
}
export function rewardPool(f, keys) {
  const pool = available(f, keys);
  if (pool.length < 3) pool.push(...Object.keys(tactics));
  return pool;
}
export function rewardText(f, key, rank) {
  if (tactics[key]) return tactics[key][1] + " for " + rank * 10 + "s";
  const gain = Math.min(rank, limits[key] - f.build[key]);
  return [
    gain && perks[key][1](gain),
    gain < rank && rewardText(f, "drill", rank - gain),
  ]
    .filter(Boolean)
    .join(" · ");
}
export function normalizeCampaign(g) {
  const player = g.factions[1];
  // Older saves granted Castellan's opening troops outside the perk ledger.
  if (!player.until && g.officer === 2) player.build.reserve++;
  player.until ??= {};
  const excess = player.build.reserve - limits.reserve;
  if (
    excess > 0 &&
    !g.time &&
    !g.phase &&
    !g.units.length &&
    g.home?.owner === 1
  )
    g.home.n = Math.max(1, g.home.n - 16 * excess);
  for (const f of g.factions) {
    for (const [key, cap] of Object.entries(limits))
      f.build[key] = Math.min(cap, f.build[key] ?? 0);
  }
  if (g.outer) normalizeCampaign(g.outer);
}
function activeTactic(g, id, key) {
  return g.factions[id].until?.[key] > g.time;
}
export function rollRewards(f, random = Math.random, fortune = 0) {
  const pool = rewardPool(f);
  const table = f.need >= 80 ? veteranTable : baseTable;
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
      name: tactics[key]?.[0],
      description: rewardText(f, key, rank),
    };
  });
}
export const trainingPerks = {
  army: "reserve",
  speed: "march",
  reinforcement: "reinforcement",
  recruitment: "muster",
  industry: "industry",
  defense: "frontline",
};

export function trainingShare(g, key) {
  const perk = trainingPerks[key];
  if (g.stage < 10 || !perk) return 1;
  return 1 - (0.75 * g.factions[1].build[perk]) / limits[perk];
}

export function startingArmyBonus(g, rank) {
  return Math.ceil(startingTroopsPerRank * rank * trainingShare(g, "army"));
}

export function march(g, id, destination) {
  const { build, streak } = g.factions[id];
  const reinforcing = destination && friendly(g, id, destination.owner);
  const bonus =
    (id === 1
      ? g.progress.ranks.speed * 2 * trainingShare(g, "speed") +
        (reinforcing
          ? 7 *
            g.progress.ranks.reinforcement *
            trainingShare(g, "reinforcement")
          : 0)
      : 0) +
    20 * build.march +
    5 * build.momentum * Math.min(streak, 4) +
    (reinforcing ? 25 * build.reinforcement : 0);
  const frenzy =
    build.bloodlust && build.momentum ? Math.min(streak, 4) * 5 : 0;
  return (
    62 * (1 + (bonus + frenzy + (activeTactic(g, id, "roads") ? 30 : 0)) / 100)
  );
}
export function rate(g, c) {
  if (!c.owner || c.blockedUntil > g.time) return 0;
  const { build } = g.factions[c.owner];
  let base = c.rate + build.muster / 4 + (c.star ? build.industry : 0);
  if (
    build.fortress &&
    build.empire &&
    [...c.neighbors.values()].some(
      (n) => n.owner === c.owner && g.time - n.heldSince >= 30,
    )
  )
    base++;
  if (c.owner === 1 && c.star && evo.active(g, 21) && g.goldenUntil > g.time)
    base *= 2;
  if (g.boomUntil > g.time) base *= 2;
  const count = build.empire
    ? g.lands.filter((other) => other.owner === c.owner).length
    : 0;
  const training =
    c.owner === 1
      ? 3 * g.progress.ranks.recruitment * trainingShare(g, "recruitment") +
        (c.star
          ? 3 * g.progress.ranks.industry * trainingShare(g, "industry")
          : 0)
      : 0;
  const bonus =
    Math.min(40, 2 * build.empire * count) +
    (activeTactic(g, c.owner, "drill") ? 25 : 0);
  return (
    ((base * (100 + bonus) + c.rate * training) / 100) *
    (lastStand(g, c) ? 2 : 1)
  );
}
const enemyPerkStage = 4;
const coreCap = 140;
export const outerScale = 6;
export function create(previous, options = {}) {
  const expanding = previous && previous.phase < previous.regions;
  const stage = expanding ? previous.stage : (previous?.stage ?? 0) + 1;
  const start = previous?.stage === 1 ? 0 : previous?.phaseStart;
  const phaseStart = !previous ? 0 : start == null ? null : start + previous.time;
  const phase = expanding ? previous.phase + 1 : 0;
  const race = previous?.race ?? options.race;
  const board = { race, stage, phase };
  const random = mapRandom(board, "map");
  const regions = expanding ? previous.regions : regionCount(stage);
  const allied =
    !regions && ((stage % 2 === 1 && stage >= 5) || stage % 6 === 0);
  const enemies = enemyCount(stage, phase, allied, regions);
  const officer = previous?.officer ?? options.officer ?? 0;
  const cores = expanding
    ? [
        ...previous.lands
          .filter((c) => c.core)
          .reverse()
          .map(({ name, n }) => ({ name, n: Math.min(coreCap, n) })),
        {
          name: previous.realm.split(" ")[0],
          n: Math.min(
            coreCap,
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
    until: {},
    streak: 0,
  }));
  if (previous?.factions[1].queued)
    factions[1].until = previous.factions[1].queued;
  delete factions[1].queued;
  if (!previous) {
    const { perk, second } = officers[officer];
    if (perk) factions[1].build[perk] = officer === 3 ? 2 : 1;
    if (second) factions[1].build[second] = 1;
  }
  const g = {
    ...(race && { race, coinIndex: 0 }),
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
    nextCoin: 5 + mapRandom(board, "coin-delay", 0)() * 5,
    coin: null,
    academyCredit: previous?.academyCredit ?? 0,
    stage,
    phase,
    phaseStart,
    mapArrival: expanding ? previous.mapArrival ?? null : phaseStart,
    regions,
    cores,
    officer,
    nameCursor: previous?.nameCursor ?? 0,
    seed: race?.seed ?? previous?.seed ?? Math.floor(Math.random() * 1e8),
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
          : (stage === 2 ? 6 : stage === 3 ? 4 : 1.8) +
            (i % 5) * (stage < 4 || stage === 5 ? 2 : 0.6) +
            random() * 1.5,
      pace: 0.9 + random() * 0.25,
      commitment: 60 + Math.min(19, (stage - 1) * 1.5) + random() * 9,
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
        const star = i === 8 || (stage > 1 && !owner && random() < 0.22);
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
              ? owner === 1
                ? 60 + 16 * factions[1].build.reserve
                : rivalArmy(stage, phase, owner)
              : stage === 1
                ? [17, 25, 0, 0, 12, 16, 19, 21, 30, 14, 20, 19, 18, 22][i]
                : 12 +
                  Math.min(12, Math.max(0, stage - 3)) +
                  Math.floor(random() * 17),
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
    seedHeroes(g);
    for (const ai of g.commanders) {
      const ranks = rivalRanks(stage, phase, ai.id);
      for (let j = 0; j < ranks; j++) {
        const key = rivalPerk(g.factions[ai.id], ai);
        if (!key) break;
        upgrade(g, ai.id, key);
      }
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
  if (outer) seedHeroes(g);
  if (!g.background && !expanding)
    g.home.n += startingArmyBonus(g, g.progress.ranks.army);
  if (!g.background && phase < regions)
    g.outer = create(g, { background: true });
  return g;
}
// Practice includes the equivalent of 130 first captures.
// Use a consistent starting build for campaigns that skip to Map 10.
export function createMap10Campaign(officer = 0) {
  let g = create(null, { officer });
  while (g.stage < 9) g = create(g);
  const player = g.factions[1];
  player.xp = 1300;
  for (const [key, rank] of [
    ["march", 4],
    ["reserve", 3],
    ["muster", 3],
    ["frontline", 2],
    ["bloodlust", 4],
    ["momentum", 2],
    ["fortress", 2],
    ["empire", 3],
    ["rally", 3],
    ["reinforcement", 2],
    ["industry", 1],
    ["scorched", 1],
    ["muster", 3],
    ["frontline", 3],
    ["momentum", 1],
    ["reserve", 1],
  ]) {
    levelUp(player);
    upgrade(g, 1, key, rank);
  }
  g.practice = true;
  return create(g);
}
// Slow the curve after map 20. Regional foes share the field with many competitors.
export function rivalArmy(stage, phase, id) {
  const boss = stage % 5 === 0 && id === 2;
  const growth =
    3 * Math.min(stage - 1, 3) +
    7 * Math.min(14, Math.max(0, stage - 4)) +
    Math.floor(28 * (1 - 20 / Math.max(20, stage)));
  return (
    60 +
    Math.round(growth * (regionCount(stage) ? 0.9 : 1)) +
    phase * 4 +
    (boss ? 12 : 0)
  );
}
export function rivalRanks(stage, phase, id) {
  // Map 9 combines allied attacks, supply penalties, waves and a truce.
  const growth = Math.max(0, stage - 4);
  const ranks = stage === 9 ? 11 : Math.floor((43 * growth) / (growth + 7));
  const veteran = stage >= 25 ? 5 : stage >= 10 ? 4 : 0;
  return Math.min(
    42,
    Math.floor(ranks * (regionCount(stage) ? 0.95 : 1)) +
      phase +
      veteran +
      (stage >= 10 && stage % 5 === 0 && id === 2 ? 3 : 0),
  );
}
const specialties = {
  raider: ["rally", "march", "bloodlust", "momentum"],
  warden: ["muster", "frontline", "fortress", "empire"],
  tactician: ["march", "muster", "bloodlust", "industry"],
};
function rivalPerk(f, ai) {
  const keys = available(f).filter((k) => k !== "reserve");
  const focus = specialties[ai.personality];
  const priority = (k) =>
    f.build[k] -
    (focus.includes(k) ? 1 : 0) -
    (["march", "muster", "rally", "bloodlust"].includes(k) ? 1 : 0);
  return keys.sort((a, b) => priority(a) - priority(b))[0];
}
export function upgrade(g, id, key, rank = 1) {
  const f = g.factions[id];
  const gain = tactics[key] ? 0 : Math.min(rank, limits[key] - f.build[key]);
  if (gain) f.build[key] += gain;
  if (gain < rank) {
    const tactic = tactics[key] ? key : "drill";
    const timers = g.ends ? (f.queued ??= {}) : (f.until ??= {});
    timers[tactic] =
      Math.max(timers[tactic] ?? 0, g.ends ? 0 : g.time) + 10 * (rank - gain);
  }
  f.level++;

  if (key === "reserve") {
    const home =
      g.lands.filter((c) => c.owner === id).sort((a, b) => a.n - b.n)[0] ??
      g.units.find((u) => u.owner === id);
    if (home) home.n += 16 * gain;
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
    if (!c.evacuated) {
      const refuge = [...c.neighbors.values()]
        .filter((n) => n.owner === c.owner)
        .sort((a, b) => a.n - b.n)[0];
      if (refuge) {
        refuge.n += 12;
        c.evacuated = true;
      }
    }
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
  c.n += 3 * f.build.rally;
  f.xp += 10;
  if (id === 1) {
    g.academyCredit += g.progress.ranks.academy;
    f.xp += Math.floor(g.academyCredit / 2);
    g.academyCredit %= 2;
  }
  if (id !== 1 && f.xp >= f.need) {
    levelUp(f, 60);
    const ai = g.commanders.find((a) => a.id === id);
    const [draw] = rollRewards(f, mapRandom(g, "ai-reward", id, f.level));
    const key = ai && rivalPerk(f, ai);
    upgrade(g, id, key ?? draw.key, draw.rank);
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
  if (activeTactic(g, c.owner, "guard")) bonus += 20;
  if (capital(c) && g.rule === "armor")
    bonus += Math.max(0, 100 - 25 * hostile);
  if (boss(g, c)) bonus += 50;
  if (c.owner === 1) {
    const share = hostile ? trainingShare(g, "defense") : 1;
    bonus += Math.ceil(g.progress.ranks.defense * share);
  }
  return bonus;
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
  if (g.race) ai.turn = (ai.turn ?? 0) + 1;
  const random = mapRandom(g, "ai", id, ai.turn);
  const interval =
    g.stage === 1 ? 8 : g.stage <= 3 ? 6 : Math.max(1.8, 3.3 - g.stage * 0.12);
  ai.next =
    g.time + interval * ai.pace + random() * (g.stage < 4 ? 2.5 : 0.8);
  if (!pending.length) think(g, ai, random);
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
  if (pending.length) ai.next = g.time + 0.55 + random() * 1.1;
}
function think(g, ai, random) {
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
  const trained = g.stage >= 4;
  const holdings = new Map();
  if (trained && !g.allied)
    for (const c of g.lands)
      if (c.owner) holdings.set(c.owner, (holdings.get(c.owner) ?? 0) + 1);
  const largest = Math.max(3, ...holdings.values());
  const candidates = [];
  for (const c of g.lands) {
    if (g.background && c.core) continue;
    if (c === source) continue;
    const ally = friendly(g, id, c.owner);
    if (ally && c.owner !== id && !trained) continue;
    if (g.allied && !c.owner && g.units.some((u) => u.to === c && u.owner > 1))
      continue;
    const d = distance(c, source);
    const support = inbound(c);
    const defense = defenseStrength(g, c) + (ally ? support : -support);
    const travel = d / march(g, id, c);
    const delay = capitalDelay(g, c, g.time + travel);
    if (
      ally &&
      (support >= 0 ||
        defense >
          (trained && (c.star || c === g.beacon || capital(c)) ? 18 : 0))
    )
      continue;
    const needed = defense + (c.owner ? rate(g, c) * (travel + delay) : 0);
    if (!ally && trained && needed <= 0 && support > 0) continue;
    const score = ally
      ? d / 20 - (ai.personality === "warden" ? 45 : 24)
      : (needed * 100) / attackPercent(g, id, c) +
        heroPriority(ai, source, c) +
        d * (c.owner ? 0.075 : 0.044) -
        c.rate * 5 -
        (trained && c.star ? 14 : 0) +
        random() * 12 -
        (c === g.beacon
          ? 32 + (c.owner ? Math.min(70, g.time - g.holdStart) : 0)
          : 0) -
        (g.objective === "survival" && c === g.home ? 30 : 0) -
        (holdings.get(c.owner) === largest ? 42 : 0) -
        (c.owner === 1 && g.allied ? 24 : 0);
    if (Number.isFinite(score)) candidates.push({ target: c, score });
  }
  candidates.sort((a, b) => a.score - b.score);
  for (const { target } of candidates) {
    if (friendly(g, id, target.owner)) {
      pending.push({
        from: source,
        to: target,
        owner: target.owner,
        percent: 70,
      });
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
      let percent = Math.min(
        92,
        Math.round(
          commitment +
            random() * 10 -
            5 +
            (trained && ai.personality === "raider" ? 5 : 0),
        ),
      );
      if (trained && !target.owner && c.n >= 50) {
        // Keep enough troops to expand in a second direction.
        const expedition =
          ((target.n + 14) * 100) / attackPercent(g, id, target);
        percent = Math.min(
          percent,
          Math.max(40, Math.ceil((100 * expedition) / c.n)),
        );
      }
      if (g.stage % 3 === 0 && g.truceStage !== g.stage && !g.background)
        percent = Math.min(percent, 45);
      wave.push({ from: c, to: target, owner: target.owner, percent });
      strength += attackStrength(
        amount(c, percent),
        attackPercent(g, id, target),
      );
      travel = Math.max(travel, distance(c, target) / march(g, id));
      if (
        strength + inbound(target) >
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
        return;
      }
    }
    if (!trained) return;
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
    joined: c.heroes?.filter((h) => !sweep.returning?.has(h)).map((h) => h.type),
    sweep: true,
    final: !sweep.remaining.length,
    angle: Math.atan2(c.y - sweep.from.y, c.x - sweep.from.x),
  });
  sweep.from = c;
  sweep.delay = g.regions ? 0.12 : 0.34;
  if (!sweep.remaining.length) {
    g.ends = true;
    evo.winFeats(g);
  }
}
function raid(g) {
  const local = new Set(g.lands.filter((c) => c.owner > 1).map((c) => c.owner));
  const sources = g.outer.lands.filter((c) => local.has(c.owner) && c.n >= 32);
  const from = sources[Math.floor(mapRandom(g, "raid", g.tick)() * sources.length)];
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

export function recruit(g, c) {
  // Preserve fractional recruits across changes in territory count.
  c.recruits += Math.round(rate(g, c) * 1000);
  const troops = Math.floor(c.recruits / 1000);
  c.n += troops;
  c.recruits %= 1000;
  return troops;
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
      if (c.owner && !(g.background && c.core)) recruit(g, c);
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
      build.bloodlust && build.momentum ? Math.min(streak, 4) * 5 : 0;
    survivors.n += Math.floor(
      (loss * Math.min(60, build.bloodlust * 10 + extra)) / 100,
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
      // Snapshot recruits before the marching hero joins the garrison.
      const taken = u.n > 0;
      const joined = taken && u.owner === 1
        ? c.heroes?.map((h) => h.type)
        : !taken && c.owner === 1 && u.hero
          ? [u.hero.type]
          : undefined;
      settleHeroes(g, u, c, taken, attackersLost, defenders - c.n, duel.ward);
      recover(u, defenders - c.n);
      recover(c, attackersLost);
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
        joined,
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
  if (
    !g.background &&
    g.regions &&
    !g.lands.some((c) => boss(g, c)) &&
    !g.units.some((u) => u.owner > 1)
  ) {
    const rivals = g.lands.filter((c) => c.owner > 1);
    const ours = owned(g);
    if (
      rivals.length &&
      rivals.length <= 2 &&
      ours.length >= g.lands.length * 0.65 &&
      ours.reduce((sum, c) => sum + c.n, 0) >=
        4 * rivals.reduce((sum, c) => sum + c.n, 0)
    ) {
      for (const c of rivals) {
        if (!g.practice) g.defeated.add(c.owner);
        c.owner = 0;
      }
    }
  }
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
    if (g.objective === "hill" && g.beacon.owner !== 1) return;
    if (g.objective === "survival" && g.waves < 6 && !g.lastWave) {
      wave(g, true);
      return;
    }
    const remaining = g.lands.filter((c) => !c.owner);
    if (!remaining.length) {
      g.ends = true;
      evo.winFeats(g);
      return;
    }
    // The war is over. Settle friendly marches without another battle.
    const returning = new Set();
    for (const u of g.units) {
      if (u.hero) returning.add(u.hero);
      station(u, u.to);
      u.to.n += u.n;
    }
    g.units = [];
    g.hits = [];
    const from =
      g.impacts.findLast((event) => event.taken && event.owner === 1)
        ?.country ?? g.lands.find((c) => c.owner === 1);
    g.sweep = { remaining, returning, from, delay: 0.48, xp: 0 };
  }
}

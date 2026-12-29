import { commandPurchases } from "./commandCatalog.js";
import { logisticsPurchases } from "./logistics.js";
export const startingTroopsPerRank = 2;
const basics = {
  command: {
    name: "Coordinated orders",
    prices: [50],
    detail:
      "Click blue countries to select them, then click a target to attack. Drag from the group to reinforce. Escape clears.",
  },
  box: {
    name: "Box selection",
    prices: [75],
    requires: "command",
    detail:
      "Hold Shift and drag a box around friendly countries to select them.",
  },
  quartermaster: {
    name: "Quartermaster",
    prices: [90],
    detail:
      "Every 5s, safe interior countries send a share of troops above 15 to the front. Set to zero to stop.",
  },
  priority: {
    name: "Priority orders",
    prices: [100],
    requires: "quartermaster",
    detail:
      "Use Pin on the map and click a friendly country to direct all automatic reinforcements there.",
  },
  recruitment: {
    name: "Recruitment",
    prices: [20, 40, 60, 80, 100],
    detail:
      "+3% of base troop production per rank. Perks and temporary bonuses do not multiply this gain.",
  },
  speed: {
    name: "Marching speed",
    prices: [20, 40, 60, 80, 100],
    detail: "+2% army speed per rank.",
  },
};

const training = {
  army: [
    "Starting army",
    `+${startingTroopsPerRank} troops in your starting country per rank.`,
    5,
  ],
  defense: ["Fortifications", "+1% defense in every country per rank.", 5],
  reinforcement: [
    "Rapid reinforcement",
    "+7% speed on friendly marches per rank.",
    5,
  ],
  academy: [
    "Military academies",
    "+5% capture XP per rank. Fractions carry over.",
    3,
  ],
  industry: [
    "Industrialization",
    "+3% of base production in gold-star countries per rank.",
    5,
  ],
  cooldown: [
    "Preparedness",
    "Shorten Freeze and Rally cooldowns by 3% per rank.",
    5,
  ],
  fortune: [
    "Fortune",
    "Each rank adds a 5% chance to draw a second rarity and keep the higher one.",
    5,
  ],
  spoils: [
    "Spoils of war",
    "+5% coins per rank. Fractions carry through this campaign.",
    5,
  ],
};
export const groups = {
  Command: ["command", "box", ...Object.keys(commandPurchases)],
  Logistics: ["quartermaster", "priority", ...Object.keys(logisticsPurchases)],
  Military: ["recruitment", "speed", ...Object.keys(training)],
};
export const purchases = {
  ...basics,
  ...commandPurchases,
  ...logisticsPurchases,
};
for (const [key, [name, detail, max]] of Object.entries(training))
  purchases[key] = {
    name,
    detail,
    prices: [20, 40, 60, 80, 100].slice(0, max),
  };

export function profile(raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    data = null;
  }
  const ranks = {};
  for (const [key, item] of Object.entries(purchases)) {
    const n = data?.ranks?.[key];
    ranks[key] =
      Number.isInteger(n) &&
      n >= 0 &&
      n <= item.prices.length &&
      (!item.requires || ranks[item.requires])
        ? n
        : 0;
  }
  const coins =
    Number.isSafeInteger(data?.coins) && data.coins >= 0 ? data.coins : 0;
  const auto =
    Number.isInteger(data?.auto) && data.auto >= 0 && data.auto <= 100
      ? data.auto
      : 40;
  const presets = [25, 50, 75, 100].map((n, i) => {
    const value = data?.presets?.[i];
    return Number.isInteger(value) && value >= 1 && value <= 100 ? value : n;
  });
  const result = { coins, auto, ranks, presets };
  if (Array.isArray(data?.recipes))
    result.recipes = [
      ...new Set(
        data.recipes.filter(
          (id) => Number.isInteger(id) && id >= 1 && id <= 30,
        ),
      ),
    ];
  return result;
}

export function purchase(progress, key) {
  const { prices, requires } = purchases[key];
  const price = prices[progress.ranks[key]];
  if (
    !price ||
    progress.coins < price ||
    (requires && !progress.ranks[requires])
  )
    return false;
  progress.coins -= price;
  progress.ranks[key]++;
  return true;
}

export function refundTraining(progress) {
  for (const key of groups.Military) {
    for (const price of purchases[key].prices.slice(0, progress.ranks[key]))
      progress.coins += price;
    progress.ranks[key] = 0;
  }
}

export function previewRanks(ranks, key, enabled) {
  const next = { ...ranks };
  if (enabled) {
    for (let k = key; k; k = purchases[k].requires)
      next[k] ||= purchases[k].prices.length;
  } else {
    next[key] = 0;
    for (const [k, item] of Object.entries(purchases))
      if (item.requires && !next[item.requires]) next[k] = 0;
  }
  return next;
}

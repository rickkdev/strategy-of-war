import { create, limits, normalizeCampaign, rollRewards } from "../game.js";
import { beginDiscovery } from "../discovery.js";
import { profile, purchases } from "../progression.js";
import { keyedStream } from "../world.js";

export function raceRanks(mode, ranks = {}, random = Math.random) {
  if (!["random", "custom", "all"].includes(mode))
    throw new RangeError("Unknown race mode");
  if (
    mode === "custom" &&
    (!ranks ||
      typeof ranks !== "object" ||
      Array.isArray(ranks) ||
      Object.keys(ranks).some((k) => !Object.hasOwn(purchases, k)))
  )
    throw new TypeError("Invalid race upgrades");

  const result = {};
  for (const [key, item] of Object.entries(purchases)) {
    const max = item.prices.length;
    let rank = max;
    if (mode === "random") rank = Math.floor(random() * (max + 1));
    if (mode === "custom") rank = Object.hasOwn(ranks, key) ? ranks[key] : 0;
    if (!Number.isInteger(rank) || rank < 0 || rank > max)
      throw new RangeError("Invalid rank for " + key);
    result[key] = rank;
  }
  for (const key of Object.keys(result)) {
    if (!result[key]) continue;
    for (let k = purchases[key].requires; k; k = purchases[k].requires)
      result[k] ||= 1;
  }
  return result;
}

export function raceGame({ seed, ranks, roundId = seed }, previous = null) {
  if (previous && !previous.race) throw new TypeError("Expected a race game");
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new RangeError("Expected a uint32 race seed");
  const race =
    previous?.race ??
    Object.freeze({
      roundId,
      version: 1,
      seed,
      officer: 0,
      ranks: Object.freeze(raceRanks("custom", ranks)),
    });
  const game = create(previous, {
    race,
    officer: race.officer,
    progress: previous?.progress ?? { ...profile(), ranks: race.ranks },
  });
  normalizeCampaign(game);
  if (!previous) beginDiscovery(game, []);
  return game;
}

export function raceOffers(game, index, reroll = 0) {
  if (![index, reroll].every((n) => Number.isSafeInteger(n) && n >= 0))
    throw new RangeError("Invalid reward index or reroll");
  const { seed, ranks } = game.race;
  // The shared pool stays open even when one player's pick will become Field Drill.
  const build = Object.fromEntries(Object.keys(limits).map((key) => [key, 0]));
  const random = keyedStream(seed, "reward", index, reroll);
  return rollRewards({ build, need: 10 * (index + 1) }, random, ranks.fortune);
}

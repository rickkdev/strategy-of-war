import { candidates } from "./evolutions.js";
import { perks, rollRewards } from "./game.js";

// Only approved recipes belong here. The lab supplies its own pool.
export const released = [];

export function beginDiscovery(g, pool = released) {
  g.discovery = {
    pool: [...pool],
    known: [...(g.progress.recipes ?? [])],
    found: [],
    rotation: [],
    best: 0,
  };
}

export function recordFeats(g) {
  const d = g.discovery;
  d.best = Math.max(d.best, g.combo?.best ?? 0);
  if (g.practice || !d.pool.length || !g.feats?.length) return false;
  const known = (g.progress.recipes ??= []);
  let changed = false;
  for (const id of g.feats) {
    if (!d.pool.includes(id) || known.includes(id)) continue;
    known.push(id);
    d.found.push(id);
    changed = true;
  }
  return changed;
}

export function recipe(c) {
  return c.ingredients
    .map((k) => (k === "rally" ? "Rally perk" : perks[k][0]))
    .join(" + ");
}

export function status(g, c) {
  if (g.activeEvolutions?.includes(c.id)) return "Active";
  if (!g.discovery.pool.includes(c.id)) return "Outside pool";
  if (!g.discovery.known.includes(c.id))
    return g.progress.recipes?.includes(c.id) ? "Next run" : "Needs feat";
  return c.ingredients.every((k) => g.factions[1].build[k] > 0)
    ? "Eligible"
    : "Needs ingredients";
}

export function campaignOffers(g, random = Math.random) {
  const offers = rollRewards(g.factions[1], random, g.progress.ranks.fortune);
  const queue = g.discovery.rotation;
  const eligible = candidates.filter((c) => status(g, c) === "Eligible");
  // Give newly qualified recipes their first turn before repeating an offer.
  const fresh = eligible.filter((c) => !queue.includes(c.id));
  queue.unshift(...fresh.map((c) => c.id));
  while (queue.length) {
    const id = queue.shift();
    const c = eligible.find((c) => c.id === id);
    if (!c) continue;
    queue.push(id);
    offers[2] = {
      evolution: id,
      name: c.name,
      description: c.effect,
      key: c.ingredients[0],
      rarity: "Evolution",
      rank: 1,
    };
    break;
  }
  return offers;
}

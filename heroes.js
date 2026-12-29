import { mapRandom } from "./world.js";
import { active, feat, fortified, trigger } from "./evolutions.js";

export const beats = { mage: "soldier", soldier: "archer", archer: "mage" };
export const tendencies = {
  raider: "Hunts exposed heroes",
  warden: "Keeps counters at threatened stars",
  tactician: "Seeks favorable duels and avoids counters",
};
const rules = { counter: 20, lone: 10, doubleChance: 0.25, restore: 10 };

export function seedHeroes(g) {
  const types = Object.keys(beats);
  for (const [i, c] of g.lands.entries()) {
    if (c.heroes) continue;
    c.heroes = [];
    if (!c.star) continue;
    const random = mapRandom(g, "hero", i);
    c.doubleStar = random() < rules.doubleChance;
    const first = Math.floor(random() * types.length);
    for (let j = 0; j < (c.doubleStar ? 2 : 1); j++)
      c.heroes.push({
        id: [g.stage, g.phase, i, j].join("-"),
        type: types[(first + j) % types.length],
      });
  }
  const styles = Object.keys(tendencies);
  for (const ai of g.commanders)
    ai.personality ??= styles[(g.seed + ai.id + g.stage) % styles.length];
  if (g.outer) seedHeroes(g.outer);
}

export function matchup(g, attacker, defender, castle) {
  const a = attacker?.type,
    b = defender?.type;
  const ward = !!(
    a &&
    beats[a] === b &&
    castle?.star &&
    active(g, 26) &&
    fortified(g, castle)
  );
  return {
    attack:
      !a || ward ? 0 : !b ? rules.lone : beats[a] === b ? rules.counter : 0,
    defense: !b ? 0 : !a ? rules.lone : beats[b] === a ? rules.counter : 0,
    ward,
  };
}

function nearest(g, origin, owner) {
  return g.lands
    .filter((c) => c !== origin && c.owner === owner)
    .sort(
      (a, b) =>
        Math.hypot(a.x - origin.x, a.y - origin.y) -
        Math.hypot(b.x - origin.x, b.y - origin.y),
    )[0];
}

export function station(unit, castle) {
  if (!unit.hero) return;
  if (castle) (castle.heroes ??= []).push(unit.hero);
  delete unit.hero;
}

function victory(g, winner, loser, army, loss) {
  if (!winner || beats[winner.type] !== loser?.type) return;
  if (winner.type === "archer") feat(g, 26);
  g.duels = (g.duels ?? 0) + 1;
  if (g.duels >= 3) feat(g, 28);
  if (active(g, 28) && loss > 0) {
    const saved = Math.min(loss, rules.restore);
    army.n += saved;
    trigger(g, 28, "restored " + saved + " troops");
  }
}

export function settleHeroes(
  g,
  u,
  c,
  taken,
  attackersLost,
  defendersLost,
  ward,
) {
  const lead = c.heroes?.[0];
  if (ward) trigger(g, 26, "blocked the counter at " + c.name);
  if (taken && c.owner === 1 && lead && active(g, 27) && !g.extracted) {
    const refuge = nearest(g, c, 1);
    if (refuge) {
      (refuge.heroes ??= []).push(c.heroes.shift());
      g.extracted = true;
      trigger(g, 27, "rescued a " + lead.type + " to " + refuge.name);
    }
  }
  if (taken && u.owner === 1 && c.owner > 1) {
    if (lead) feat(g, 27);
    victory(g, u.hero, lead, u, attackersLost);
  }
  if (!taken && c.owner === 1 && u.owner > 1) {
    if (u.hero) feat(g, 27);
    victory(g, lead, u.hero, c, defendersLost);
  }
  station(u, c);
}

export function clashHeroes(g, a, b) {
  const { attack, defense } = matchup(g, a.hero, b.hero);
  const x = Math.floor((a.n * (100 + attack)) / 100);
  const y = Math.floor((b.n * (100 + defense)) / 100);
  const lostA = a.n - Math.ceil((Math.max(0, x - y) * 100) / (100 + attack));
  const lostB = b.n - Math.ceil((Math.max(0, y - x) * 100) / (100 + defense));
  a.n -= lostA;
  b.n -= lostB;
  if (a.owner === 1 && a.n) victory(g, a.hero, b.hero, a, lostA);
  if (b.owner === 1 && b.n) victory(g, b.hero, a.hero, b, lostB);
  for (const unit of [a, b])
    if (!unit.n && unit.hero) station(unit, nearest(g, unit, unit.owner));
  return { lostA, lostB };
}

export function keepCounter(g, ai, c) {
  if (ai.personality !== "warden" || !c.star || !c.heroes?.length) return false;
  const threat = g.units.find((u) => u.to === c && u.owner !== ai.id && u.hero);
  if (!threat) return false;
  const index = c.heroes.findIndex((h) => beats[h.type] === threat.hero.type);
  if (index < 0) return false;
  if (index) c.heroes.unshift(...c.heroes.splice(index, 1));
  return true;
}

export function heroPriority(ai, source, c) {
  const victim = c.heroes?.[0];
  if (!victim || c.owner === ai.id) return 0;
  if (ai.personality === "raider") return -Math.max(0, 60 - c.n);
  if (ai.personality !== "tactician" || !c.owner) return 0;
  if (source.heroes?.some((h) => beats[h.type] === victim.type)) return -45;
  return beats[victim.type] === source.heroes?.[0]?.type ? Infinity : 0;
}

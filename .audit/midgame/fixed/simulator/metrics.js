import { checkObjective } from "../campaign.js";
import { rate } from "../game.js";

export function phase(g) {
  const m = {
    stage: g.stage,
    phase: g.phase,
    rule: g.rule,
    objective: g.objective,
    method: "stop",
    seconds: 0,
    orders: 0,
    threats: 0,
    near: 0,
    peak: 0,
    enemyPeak: 0,
    territory: [],
  };
  sample(g, m);
  m.start = m.army;
  m.enemyStart = m.enemy;
  return m;
}

// Sample total forces once per battle second and on exit. Keep one point per 10s.
export function sample(g, m) {
  let army = 0,
    enemy = 0,
    lands = 0,
    production = 0;
  for (const c of g.lands) {
    if (c.owner === 1) {
      lands++;
      army += c.n;
      production += rate(g, c);
    } else if (c.owner) enemy += c.n;
  }
  let incoming = 0;
  for (const u of g.units) {
    if (u.owner === 1) army += u.n;
    else {
      enemy += u.n;
      if (u.to === g.home) incoming += u.n;
    }
  }
  m.army = army;
  m.enemy = enemy;
  m.peak = Math.max(m.peak, army);
  m.enemyPeak = Math.max(m.enemyPeak, enemy);
  if (g.tick !== m.tick) {
    if (g.home.owner === 1 && incoming) m.threats++;
    if (lands <= 1 && (army < 15 || incoming >= army)) m.near++;
    if (!(g.tick % 10))
      m.territory.push([lands, army, enemy, +production.toFixed(1)]);
    m.tick = g.tick;
  }
}

export function outcome(g) {
  // Ask the production objective checker on a copy so attribution follows timer changes.
  if (checkObjective({ ...g, ends: null })) {
    if (g.ends) return g.objective;
    return g.objective === "hill" ? "rival beacon" : "capital lost";
  }
  return g.ends ? "conquest" : "eliminated";
}

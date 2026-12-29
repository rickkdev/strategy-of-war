import { defenseStrength, distance, march, rate } from "../game.js";
import { attackPercent, capitalDelay } from "../handicaps.js";
import { travelTime } from "../truce.js";

// Copy visible values only. In particular, even rival garrison changes can
// disclose a sealed bid, so event observations contain only blue countries.
export function observe(g) {
  const { ranks } = g.progress;
  const lands = [];
  for (const [id, c] of g.lands.entries()) {
    if (g.truce && c.owner !== 1) continue;
    const { owner, n, x, y, star, capital } = c;
    lands.push({
      id,
      owner,
      n,
      x,
      y,
      star,
      capital,
      home: c === g.home && g.objective === "survival",
      beacon: c === g.beacon,
      heroes: c.heroes.map((h) => h.type),
      defense: defenseStrength(g, c),
      attack: attackPercent(g, 1, c),
      delay: capitalDelay(g, c),
      production: ranks.war ? +rate(g, c).toFixed(2) : undefined,
      transit: g.truce ? travelTime(c, g.truce.site) : undefined,
      incoming: 0,
      friendly: 0,
    });
  }
  for (const u of g.units) {
    // The event drag preview reports incoming totals. In ordinary play infer
    // hostile destinations from nearby formations and their visible heading.
    let target;
    if (u.owner === 1 || g.truce) {
      target = lands.find((c) => g.lands[c.id] === u.to);
    } else {
      const dx = u.x - u.from.x,
        dy = u.y - u.from.y;
      let nearest = 220;
      for (const c of lands) {
        if (c.owner !== 1) continue;
        const d = distance(u, c);
        if (d >= nearest) continue;
        if (
          d > 25 &&
          (c.x - u.x) * dx + (c.y - u.y) * dy < 0.97 * d * Math.hypot(dx, dy)
        )
          continue;
        if (d > 25 && !dx && !dy) continue;
        target = c;
        nearest = d;
      }
    }
    if (!target) continue;
    if (u.owner === 1) target.friendly += u.n;
    else if (target.owner === 1) target.incoming += u.n;
  }
  const t = g.truce;
  if (t) {
    const self = t.scores.find((s) => s.id === 1);
    return {
      lands,
      event: {
        type: t.type,
        time: t.time,
        holder: t.holder,
        guard: t.guard,
        cost: t.costs[t.history.length],
        round: t.history.length,
        bid: self?.pledge,
        score: self?.score,
      },
    };
  }
  const { time, stage, cooldown } = g;
  const { level } = g.factions[1];
  return {
    lands,
    time,
    stage,
    speed: march(g, 1),
    rally: time > 0 && level >= 3 && cooldown.rally <= time,
    freeze: time > 0 && level >= 2 && cooldown.freeze <= time,
    group: !!ranks.command,
  };
}

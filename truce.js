import { mapRandom } from "./world.js";
import { rewardPool, rewardText, upgrade, distance, march, recruit } from "./game.js";
import { eventOutcome } from "./evolutions.js";

export const events = {
  devourer: { name: "The Devourer", seconds: 35 },
  crownwatch: { name: "Crownwatch", seconds: 40, prize: "rally" },
  toll: { name: "The Toll Gate", seconds: 30, prize: "muster" },
};
const alarmAt = 9,
  huntShare = 0.49,
  keepShare = 0.76,
  rivalShare = 0.8,
  strikeInterval = 0.75,
  gateShares = [0.09, 0.14, 0.11];
const castles = (g, id) =>
  g.lands.filter((c) => c.owner === id).sort((a, b) => b.n - a.n);
const spare = (c) => Math.max(0, c.n - 1);

export function truceDue(g, dt) {
  if (g.background || g.stage % 3 || g.truceStage === g.stage) return false;
  const ours = g.lands.filter((c) => c.owner === 1);
  const theirs = g.lands.filter((c) => c.owner > 1);
  if (!ours.length || !theirs.length) return false;
  if (g.time + dt >= alarmAt) return true;
  // Interrupt a potential final volley before it can eliminate a bidder.
  const exposed = (c) =>
    g.units.some(
      (u) =>
        u.to === c &&
        (u.owner === 1) !== (c.owner === 1) &&
        (!u.breachAt || u.breachAt <= g.time + dt) &&
        distance(u, c) <= Math.max(1, dt * march(g, u.owner, c) * 3),
    );
  return (
    ours.every(exposed) ||
    theirs.every(exposed) ||
    (g.objective === "survival" && exposed(g.home))
  );
}

// Pick a clear patch near the middle without moving any underlying castles.
export function findSite(g) {
  let site;
  let best = -Infinity;
  for (let x = 420; x <= 680; x += 10)
    for (let y = 205; y <= 445; y += 10) {
      const point = { x, y };
      const gap = Math.min(...g.lands.map((c) => distance(c, point)));
      const score = Math.min(135, gap) - 0.44 * Math.hypot(x - 550, y - 325);
      if (score > best) {
        best = score;
        site = point;
      }
    }
  return site;
}

export function prepareSite(g) {
  const t = g.truce;
  if (t.site) return;
  t.site = findSite(g);
  t.maxHp = t.hp;
  t.units = [];

  t.rise = t.phase === "briefing" ? 0 : 1;
}

const riseSeconds = 1.6;
export const travelTime = (from, site) =>
  Math.max(0.5, distance(from, site) / 132);

export function startTruce(g, type, closeContest = false) {
  if (g.truce || g.sweep || g.ends !== null || g.background) return;
  const options = Object.keys(events).filter((key) => key !== g.lastTruce);
  type ??= options[Math.floor(mapRandom(g, "truce")() * options.length)];
  const ids = [...new Set(g.lands.map((c) => c.owner).filter(Boolean))].sort(
    (a, b) => a - b,
  );
  const scores = ids.map((id) => ({
    id,
    score: 0,
    losses: 0,
    pledge: 0,
    successful: 0,
    spent: 0,
    budget: Math.floor(
      castles(g, id).reduce((n, c) => n + spare(c), 0) *
        (type === "devourer"
          ? rivalShare
          : type === "toll"
            ? 0.66 + 0.04 * (id % 3)
            : keepShare),
    ),
  }));
  const total = g.lands.reduce((n, c) => n + (c.owner ? spare(c) : 0), 0);
  g.truceStage = g.stage;
  g.lastTruce = type;
  g.truce = {
    type,
    survival: g.objective === "survival",
    scores,
    phase: "briefing",
    time: 0,
    holder: 0,
    guard: 0,
    hp: Math.max(1, Math.ceil(total * huntShare)),
    history: [],
    costs: gateShares.map((f) => Math.max(1, Math.ceil(total * f))),
  };
  prepareSite(g);
  if (closeContest) {
    const rival = ids.find((id) => id > 1);
    const c = castles(g, rival)[0];
    if (c) commitTroops(g, c, Math.min(8, spare(c)), true);
  }
}

export function beginTruce(g, abstain = false) {
  if (g.truce?.phase !== "briefing") return;
  g.truce.rise = 1;
  g.truce.phase = "active";
  g.truce.abstain = abstain;
}

const due = (u) => u.strikeAt ?? u.arrival;
const byImpact = (a, b) => due(a) - due(b);
const entry = (t, id) => t.scores.find((s) => s.id === id);
export function commitTroops(g, c, n, setup = false) {
  const t = g.truce;
  if (
    !t ||
    (!setup && t.phase !== "active") ||
    !g.lands.includes(c) ||
    !c.owner ||
    (c.owner === 1 && t.abstain) ||
    !Number.isInteger(n) ||
    n <= 0 ||
    n > spare(c)
  )
    return;
  const s = entry(t, c.owner);
  c.n -= n;
  s.spent += n;
  if (t.type === "toll") {
    s.losses += n;
    s.pledge += n;
    return;
  }
  const duration = travelTime(c, t.site);
  t.units.push({
    from: c,
    to: t.site,
    owner: c.owner,
    n,
    x: c.x,
    y: c.y,
    duration,
    arrival: t.time + duration,
  });
  t.units.sort(byImpact);
}

function impact(g, unit) {
  const t = g.truce;
  const s = entry(t, unit.owner);
  const n = unit.n;
  t.hit = t.time;
  if (t.type === "crownwatch") {
    const lost = s.id === t.holder ? 0 : Math.min(n, t.guard);
    if (lost) entry(t, t.holder).losses += lost;
    s.losses += lost;
    t.guard -= lost;
    if (!t.guard) t.holder = n > lost ? s.id : 0;
    t.guard += n - lost;
    return;
  }
  const damage = Math.min(t.hp, Math.ceil(n / 10));
  unit.n -= damage;
  unit.lastStrike = t.time;
  if (unit.n) {
    unit.strikeAt = t.time + strikeInterval;
    t.units.push(unit);
    t.units.sort(byImpact);
  }
  s.losses += damage;
  s.score += damage;
  t.hp -= damage;
  t.damage = damage;
  if (!t.hp) finish(g);
}

export function standings(t) {
  return [...t.scores].sort(
    (a, b) => b.score - a.score || b.successful - a.successful,
  );
}

function winner(scores) {
  const [a, b] = standings({ scores });
  return a?.score &&
    (Math.abs(a.score - (b?.score ?? 0)) > 1e-8 ||
      a.successful !== b?.successful)
    ? a.id
    : 0;
}

function reveal(t) {
  const bids = t.scores.map((s) => ({ id: s.id, score: s.pledge }));
  const paid =
    bids.reduce((n, b) => n + b.score, 0) >= t.costs[t.history.length];
  const seal = paid ? winner(bids) : 0;
  t.history.push({ bids, paid, seal });
  for (const s of t.scores) {
    if (s.id === seal) s.score++;
    if (paid) s.successful += s.pledge;
    s.pledge = 0;
  }
}

function finish(g) {
  const t = g.truce;
  t.phase = "result";
  for (const u of t.units) {
    u.from.n += u.n;
    entry(t, u.owner).spent -= u.n;
  }
  t.units = [];
  if (t.guard) castles(g, t.holder)[0].n += t.guard;
  t.failed = t.type === "devourer" && t.hp > 0;
  t.winner = t.failed ? 0 : winner(t.scores);
  if (t.winner) {
    if (t.type === "devourer") {
      // Save the draw before the reveal so reloading cannot reroll the chest.
      const keys = ["muster", "reserve", "frontline", "rally"];
      if (g.race || castles(g, t.winner).some((c) => c.star)) keys.push("industry");
      const pool = g.race ? keys : rewardPool(g.factions[t.winner], keys);
      const random = mapRandom(g, "chest");
      t.chest = Array.from(
        { length: 3 },
        () => pool.splice(Math.floor(random() * pool.length), 1)[0],
      );
      if (t.winner !== 1) {
        const immediate = t.chest.find((key) =>
          ["muster", "reserve", "industry"].includes(key),
        );
        claimLegendary(g, immediate ?? t.chest[0]);
      }
    } else award(g, events[t.type].prize);
  }
  eventOutcome(g, t.winner === 1, entry(t, 1)?.losses ?? 0);
}

function award(g, key) {
  const t = g.truce;
  t.reward = key;
  t.effect = rewardText(g.factions[t.winner], key, 4);
  upgrade(g, t.winner, key, 4);
  if (t.winner > 1) (g.factions[t.winner].prizes ??= []).push(key);
}

export function claimLegendary(g, key) {
  const t = g.truce;
  if (t?.phase !== "result" || !t.winner || t.reward || !t.chest?.includes(key))
    return false;
  award(g, key);
  return true;
}

function bid(g, s) {
  const t = g.truce;
  const sources = castles(g, s.id);
  const budget = Math.floor(s.budget) - s.spent;
  if (budget <= 0) return;
  let amount;
  if (t.type === "toll") {
    const round = t.history.length;
    if (
      t.time % 10 !== 3 + (s.id % 5) ||
      s.pledge ||
      standings(t)[0].score - s.score > 3 - round
    )
      return;
    // Pick two gates to contest heavily, using only revealed seals.
    const save = s.id % 3;
    const weight = (i) => (i === save && (round === 0 || s.score) ? 1 : 4);
    const remaining = [0, 1, 2]
      .slice(round)
      .reduce((sum, i) => sum + weight(i), 0);
    amount = Math.ceil((budget * weight(round)) / remaining);
  } else {
    if (t.type === "devourer") {
      if ((t.time - 1) % 4 !== 0) return;
      const committed = s.spent - s.score;
      if (
        s.score + Math.min(t.hp, committed + s.budget - s.spent) <
        standings(t)[0].score
      )
        return;
      amount = Math.ceil(s.budget * 0.72);
    } else {
      if ((t.time - 1) % 4 !== s.id % 3) return;
      if (s.score + 40 - t.time < standings(t)[0].score) return;
      if (t.holder === s.id) {
        if (t.guard > budget / 3) return;
        amount = Math.ceil(budget / 2);
      } else {
        if (budget <= t.guard) return;
        amount = t.guard + Math.ceil((budget - t.guard) * 0.65);
      }
    }
  }
  let left = Math.min(amount, budget);
  for (const c of sources) {
    const n = Math.min(spare(c), left);
    if (!n) break;
    commitTroops(g, c, n);
    left -= n;
  }
}

export function stepTruce(g, dt) {
  const t = g.truce;
  prepareSite(g);
  if (t.phase === "briefing") {
    t.rise = Math.min(1, t.rise + dt / riseSeconds);
    if (t.rise >= 1) beginTruce(g);
    return;
  }
  const end = events[t.type].seconds;
  while (t.phase === "active" && dt > 0) {
    const next = Math.floor(t.time) + 1;
    const slice = Math.min(
      next - t.time,
      dt,
      (t.units.length ? due(t.units[0]) : Infinity) - t.time,
    );
    if (t.holder) entry(t, t.holder).score += slice;
    t.time += slice;
    dt -= slice;
    while (t.units.length && due(t.units[0]) <= t.time + 1e-9) {
      const unit = t.units.shift();
      if (t.type === "devourer" && !unit.strikeAt) {
        const fighting = t.units.find(
          (u) => u.strikeAt && u.from === unit.from,
        );
        if (fighting) {
          fighting.n += unit.n;
          continue;
        }
      }
      impact(g, unit);
      if (t.phase === "result") return;
    }
    for (const unit of t.units) {
      const left = Math.max(0, (unit.arrival - t.time) / unit.duration);
      unit.x = t.site.x + (unit.from.x - t.site.x) * left;
      unit.y = t.site.y + (unit.from.y - t.site.y) * left;
    }
    if (next - t.time > 1e-9) continue;
    t.time = next;
    if (t.type === "crownwatch") {
      for (const c of g.lands) {
        if (!c.owner) continue;
        const troops = recruit(g, c);
        if (c.owner > 1) entry(t, c.owner).budget += troops * keepShare;
      }
    }
    if (t.type === "toll" && next % 10 === 0) reveal(t);
    if (next === end) return finish(g);
    for (const s of t.scores) {
      if (t.type === "devourer" && next % 8 === 0 && s.score) {
        const c = castles(g, s.id)[0];
        const n = Math.min(5, spare(c));
        c.n -= n;
        s.losses += n;
      }
      if (s.id > 1) bid(g, s);
      if (t.phase === "result") return;
    }
  }
}

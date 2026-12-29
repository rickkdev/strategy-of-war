import { rotateHero, eventAmount } from "../gameplay.js";
import { limits } from "./setup.js";
import { amount, distance } from "../game.js";
import { beats } from "../heroes.js";
import { useAbility, evolutions } from "../campaign.js";
import { issue, orders } from "../commands.js";
import { logistics } from "../logistics.js";
import { commitTroops, events } from "../truce.js";
import { observe } from "./observation.js";

export const profiles = {
  casual: { interval: 2.8, fronts: 3, mistake: 0.19 },
  regular: { interval: 1.35, fronts: 6, mistake: 0.06 },
  expert: {
    interval: 0.78,
    fronts: 10,
    mistake: 0.018,
    waitForStrength: true,
    regionalOrderDelay: 0.55,
  },
};

const preferred = {
  offensive: ["march", "bloodlust", "momentum", "rally", "roads"],
  defensive: ["frontline", "fortress", "reinforcement", "scorched", "guard"],
  economic: ["muster", "empire", "industry", "drill"],
  balanced: [],
};
const weights = {
  reserve: 13,
  rally: 12,
  march: 9,
  muster: 8,
  bloodlust: 8,
  frontline: 7,
  momentum: 6,
  industry: 5,
  empire: 5,
  reinforcement: 4,
  fortress: 3,
  scorched: 2,
  drill: 1.5,
  guard: 1,
  roads: 1.2,
};

function pick(cards, ranks, config, mistake) {
  const priority = config.priority ?? [];
  function value({ key, rank, evolution }) {
    const index = priority.indexOf(key);
    if (index >= 0) return 1000 - index;
    if (evolution) return 35;
    const gain = Math.min(rank, (limits[key] ?? Infinity) - (ranks[key] ?? 0));
    const synergy = evolutions.some(
      ([, a, b]) =>
        !ranks[key] && ((key === a && ranks[b]) || (key === b && ranks[a])),
    );
    const bonus = preferred[config.build ?? "balanced"].includes(key) ? 10 : 0;
    return (
      (weights[key] + bonus) * (gain + 0.5) +
      (rank - gain) +
      (synergy && config.skill === "expert" ? 7 : 0)
    );
  }
  return cards
    .map((card, index) => ({ index, score: value(card) }))
    .sort((a, b) => b.score - a.score)[mistake && cards.length > 1 ? 1 : 0]
    .index;
}

function pledge(lands, t, mistake) {
  const from = lands.find((c) => c.n > Math.max(4, c.incoming) && !c.home);
  if (!from) return;
  let percent = mistake ? 30 : 80;
  if (t.type === "toll") {
    if (t.score >= 2) return;
    const spare = lands.reduce((n, c) => n + (c.home ? 0 : c.n - 1), 0);
    const goal = Math.min(
      t.cost,
      (spare + t.bid) * (t.round === 0 ? 0.38 : 0.62),
    );
    if (t.bid >= goal) return;
    percent = Math.min(percent, Math.ceil((100 * (goal - t.bid)) / from.n));
  } else if (t.type === "crownwatch") {
    if (
      (t.holder === 1 && t.guard >= 35) ||
      t.time + from.transit >= events[t.type].seconds
    )
      return;
  } else if (t.time + from.transit >= events[t.type].seconds) return;
  percent = Math.min(
    percent,
    Math.floor((100 * (from.n - from.incoming)) / from.n),
  );
  if (percent > 0) return { type: "event", from: from.id, percent };
}

function decide(view, profile, mistake, rotated) {
  const { lands, time, stage, event } = view;
  const mine = lands.filter((c) => c.owner === 1).sort((a, b) => b.n - a.n);
  if (event) return pledge(mine, event, mistake);
  if (!mine.length) return;
  if (view.rally && !mistake) return { type: "rally" };
  if (view.freeze && !mistake && mine.some((c) => c.incoming))
    return { type: "freeze" };

  const reserve = Math.min(230, 60 + stage * 6);
  const sources = mine.slice(0, profile.fronts);
  const targets = lands.filter((c) => c.owner !== 1 && !c.friendly);
  const plans = [];
  for (const a of sources) {
    if (!a.n || (time && a.n < 10)) continue;
    if (
      time &&
      !mistake &&
      ((a.home && a.n < reserve * 1.4) || a.incoming > a.n / 2)
    )
      continue;
    const percent = a.home && a.n < reserve * 3 ? 25 : 75;
    if (!mistake) {
      for (const b of mine) {
        if (
          b === a ||
          b.friendly + b.n >= Math.max(b.incoming, b.home ? reserve : 0)
        )
          continue;
        plans.push({
          from: [a.id],
          to: b.id,
          percent,
          score:
            (b.home || b.beacon ? 115 : 35) -
            distance(a, b) / 10 +
            Math.min(a.n, 80) / 4,
        });
      }
    }
    for (const b of targets) {
      const d = distance(a, b);
      const travel = d / view.speed + Math.min(b.delay, 3);
      const growth = b.owner
        ? (b.production ?? (b.capital || b.star ? 3 : 2))
        : 0;
      const need = b.defense + growth * travel;
      const margin = (amount(a, percent) * b.attack) / 100 - need;
      if (time && margin < 0 && ((!b.owner && !b.beacon) || a.n < 24)) continue;
      const counter = a.heroes.findIndex((h) => beats[h] === b.heroes[0]);
      const score =
        (b.star ? 10 : 0) +
        (b.owner ? 30 : 0) +
        (b.beacon ? 45 : 0) +
        (counter >= 0 ? 9 : 0) -
        d / 10 -
        b.n / 2 +
        Math.min(20, margin * 0.35) +
        Math.min(0, margin - 2) * 3;
      const from = [a.id];
      if (view.group && !mistake && margin < 0 && b.owner) {
        for (const ally of sources) {
          if (ally !== a && !ally.home && !ally.incoming && ally.n >= 20)
            from.push(ally.id);
          if (from.length === 3) break;
        }
      }
      // Fast reactions can drain a castle before it recruits a viable assault.
      // Keep the clock-starting order and coordinated attacks available.
      if (
        profile.waitForStrength &&
        time &&
        !mistake &&
        from.length === 1 &&
        margin < 0
      )
        continue;
      plans.push({ from, to: b.id, percent, score, counter });
    }
  }
  plans.sort((a, b) => b.score - a.score);
  const plan = plans[mistake && plans.length > 1 ? 1 : 0];
  if (!plan) return;
  const { from, to, percent, counter } = plan;
  if (time && !rotated && !mistake && counter > 0)
    return { type: "hero", from: from[0] };
  return { type: "order", from, to, percent };
}

// UI adapters, including the same one-tap hero rotation and slider as ui.js.
function execute(g, action) {
  const { type, from, to, percent } = action;
  if (
    ["order", "event"].includes(type) &&
    (!Number.isInteger(percent) || percent < 1 || percent > 100)
  )
    return false;
  if (type === "order") {
    if (new Set(from).size !== from.length) return false;
    if (from.length > 1 && !g.progress.ranks.command) return false;
    return issue(
      g,
      from.map((i) => g.lands[i]),
      g.lands[to],
      percent,
    );
  }
  if (type === "hero" || type === "event") {
    const c = g.lands[from];
    if (c.owner !== 1) return false;
    if (type === "hero") return !g.truce && rotateHero(c);
    if (g.truce?.phase !== "active" || g.truce.abstain || c.n <= 1)
      return false;
    commitTroops(g, c, eventAmount(c, percent));
    return true;
  }
  return ["freeze", "rally"].includes(type) && useAbility(g, type);
}

export function makePlayer(config, random, strategy = { decide, pick }) {
  const profile = profiles[config.skill ?? "regular"];
  let board, next, rotated;
  return {
    choose(offers, g) {
      const cards = offers.map(({ key, rank, evolution }) => ({
        key,
        rank,
        evolution,
      }));
      return offers[
        strategy.pick(
          cards,
          { ...g.factions[1].build },
          {
            skill: config.skill,
            build: config.build,
            priority: config.priority?.slice(),
          },
          !config.priority?.length && random() < profile.mistake,
        )
      ];
    },
    act(g, seconds) {
      if (g !== board) {
        board = g;
        rotated = false;
        next = seconds;
        if (g.progress.ranks.sync) orders(g).sync = true;
        if (g.progress.ranks.doctrines)
          logistics(g).doctrine =
            g.objective === "conquest" ? "Aggressive" : "Objective";
      }
      if (
        seconds < next ||
        g.ends !== null ||
        g.sweep ||
        (g.truce && (g.truce.phase !== "active" || g.truce.abstain))
      )
        return null;
      next = seconds + profile.interval * (0.75 + random() * 0.5);
      const action = strategy.decide(
        observe(g),
        profile,
        random() < profile.mistake,
        rotated,
      );
      if (!action) return null;
      if (!execute(g, action))
        throw Error("Rejected player action " + JSON.stringify(action));
      rotated = action.type === "hero";
      if (action.type === "order") {
        // Allow time to reassess multiple fronts before issuing another regional order.
        if (g.regions) next += profile.regionalOrderDelay ?? 0;
        next += (action.from.length - 1) * 0.35;
      }
      return action;
    },
  };
}

import {
  advance,
  eventAmount,
  progressAction,
  rotateHero,
  takeReward,
  timestep,
} from "../gameplay.js";
import { issue, orders, region, resumeOrders } from "../commands.js";
import { useAbility } from "../campaign.js";
import { logistics } from "../logistics.js";
import { claimLegendary, commitTroops } from "../truce.js";
import { raceGame, raceOffers } from "./rules.js";

export function createRun(config) {
  return { config, game: raceGame(config), reward: 0, offers: null };
}

export function summary({ game: g, offers }) {
  const dead = g.ends === false;
  const status = dead
    ? "Defeated"
    : offers
      ? "Choosing a reward"
      : g.truce
        ? "Truce"
        : g.sweep
          ? "Securing territory"
          : "In battle";
  return { stage: g.stage, phase: g.phase, realm: g.realm, status, dead };
}

// Each seat spends the same wall time even while its own decisions stop combat.
export function tickRun(run) {
  const g = run.game;
  g.impacts.length = 0;
  if (g.ends === false || run.offers || g.truce?.phase === "result") return;
  if (!g.ends && (g.truce || g.sweep || progressAction(g) !== "reward"))
    advance(g, timestep);
  if (g.ends === false || g.truce || (g.sweep && !g.ends)) return;
  const action = progressAction(g);
  if (action === "reward") run.offers = raceOffers(g, run.reward);
  else if (action) run.game = raceGame(run.config, g);
}

const percent = (n) => Number.isInteger(n) && n >= 1 && n <= 100;
const land = (g, id) => (Number.isInteger(id) ? g.lands[id] : undefined);

export function commandRun(run, action) {
  const g = run.game;
  if (
    !action ||
    g.ends === false ||
    action.stage !== g.stage ||
    action.phase !== g.phase
  )
    return false;
  const { type, key, index, value } = action;
  if (run.offers) {
    const card = Number.isInteger(index) && run.offers[index];
    if (type !== "pick" || action.reward !== run.reward || !card) return false;
    takeReward(g, card.key, card.rank);
    run.reward++;
    run.offers = null;
    return true;
  }
  const c = land(g, index);
  if (g.truce) {
    const t = g.truce;
    if (
      type === "commit" &&
      c?.owner === 1 &&
      percent(value) &&
      t.phase === "active"
    ) {
      commitTroops(g, c, eventAmount(c, value));
      return true;
    }
    if (type !== "resume" || t.phase !== "result") return false;
    if (t.winner === 1 && t.chest && !t.reward && !claimLegendary(g, key))
      return false;
    g.truce = null;
    return true;
  }
  if (g.ends || g.sweep) return false;
  const ranks = g.progress.ranks;
  switch (type) {
    case "order": {
      const ids = action.sources;
      if (
        !Array.isArray(ids) ||
        !ids.length ||
        ids.length > g.lands.length ||
        new Set(ids).size !== ids.length ||
        !percent(value) ||
        !c
      )
        return false;
      const sources = ids.map((i) => land(g, i));
      if (sources.some((from) => from?.owner !== 1)) return false;
      if (sources.length > 1 && !ranks.command) return false;
      if (orders(g).queue.length >= 100) return false;
      return issue(g, sources, c, value);
    }
    case "mobilize":
      if (
        !ranks.mobilize ||
        c?.owner !== 1 ||
        !percent(value) ||
        orders(g).queue.length >= 100
      )
        return false;
      return issue(g, region(g, false), c, value);
    case "ability":
      return (key === "freeze" || key === "rally") && useAbility(g, key);
    case "hero":
      return !!c && rotateHero(c);
    case "pin":
      if (!ranks.priority || (index !== null && c?.owner !== 1)) return false;
      g.priority = c ?? null;
      return true;
    case "toggle": {
      if (!["repeat", "sync", "tactics"].includes(key) || !ranks[key])
        return false;
      const state = orders(g);
      if (key === "tactics" && state.tactics) resumeOrders(g);
      else state[key] = !state[key];
      return true;
    }
    case "clear": {
      const state = orders(g);
      state.pending.length = state.queue.length = 0;
      state.repeats.clear();
      state.repeat = false;
      return true;
    }
    case "logistics":
      return changePlan(g, c, key, value);
    default:
      return false;
  }
}

function changePlan(g, c, key, value) {
  const { ranks } = g.progress;
  const plan = logistics(g);
  const target = value === null ? null : land(g, value);
  const friendly = target === null || target?.owner === 1;
  const slider = value === 0 || percent(value);
  if (key === "reserve" && ranks.reserveDoctrine && slider)
    plan.reserve = value;
  else if (key === "auto" && ranks.quartermaster && slider)
    g.progress.auto = value;
  else if (
    key === "doctrine" &&
    ranks.doctrines &&
    [
      "Standard",
      "Balanced",
      "Defensive",
      "Aggressive",
      "Industrial",
      "Objective",
    ].includes(value)
  )
    plan.doctrine = value;
  else if (key === "rally" && ranks.rallyPoint && friendly) {
    plan.rally = target;
    plan.baseline = new Map(
      g.lands.filter((l) => l.owner === 1).map((l) => [l, l.n]),
    );
  } else if (key === "depot" && ranks.strategic && friendly)
    plan.depot = target;
  else if (
    ["region0", "region1", "region2"].includes(key) &&
    ranks.regions &&
    slider
  )
    plan.groups[+key.at(-1)] = value;
  else {
    if (c?.owner !== 1) return false;
    const order = plan.orders.get(c) ?? {};
    if (key === "group" && ranks.regions && [0, 1, 2, 3].includes(value))
      order.group = value;
    else if (
      key === "protected" &&
      ranks.protected &&
      typeof value === "boolean"
    )
      order.protected = value;
    else if (
      key === "posture" &&
      ranks.standing &&
      ["Default", "Hold", "Accumulate", "Reinforce"].includes(value)
    )
      order.posture = value;
    else if (key === "route" && ranks.routes && friendly) {
      for (let next = target; next; next = plan.orders.get(next)?.route)
        if (next === c) return false;
      order.route = target;
    } else return false;
    plan.orders.set(c, order);
  }
  return true;
}

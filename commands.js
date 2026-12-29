import {
  amount,
  attackStrength,
  defenseStrength,
  distance,
  dispatch,
  march,
  rate,
} from "./game.js";
import { capitalDelay } from "./handicaps.js";

export function orders(g) {
  return (g.orders ??= {
    groups: new Map(),
    pending: [],
    repeats: new Map(),
    queue: [],
    sync: false,
    repeat: false,
    tactics: false,
    war: false,
    intel: false,
    mobilize: false,
  });
}

export function frontline(c) {
  return [...c.neighbors.values()].some((n) => n.owner > 1);
}

export function region(g, border) {
  return g.lands.filter((c) => c.owner === 1 && frontline(c) === border);
}

export function neighbors(c) {
  return [c, ...c.neighbors.values()].filter((land) => land.owner === 1);
}

function launch(g, order) {
  const { from, to, n, repeat } = order;
  if (
    from.owner !== 1 ||
    from.heldSince !== order.held ||
    to.owner !== order.owner
  )
    return;
  if (from.n) dispatch(g, from, to, Math.min(from.n, n));
  if (repeat)
    orders(g).repeats.set(from, { ...order, reserve: from.n, at: g.time + 5 });
}

function deploy(g, plan) {
  const state = orders(g);
  const longest = state.sync ? Math.max(...plan.map((o) => o.travel)) : 0;
  for (const order of plan) {
    state.repeats.delete(order.from);
    const delay = longest - order.travel;
    if (delay > 0) state.pending.push({ ...order, at: g.time + delay });
    else launch(g, order);
  }
}

export function issue(g, sources, to, percent) {
  if (g.truce) return false;
  if (!to || g.sweep || g.ends !== null) return false;
  const state = orders(g);
  const plan = sources
    .filter((c) => c !== to && c.owner === 1 && c.n)
    .map((from) => ({
      from,
      to,
      percent,
      owner: to.owner,
      held: from.heldSince,
      n: amount(from, percent),
      travel: distance(from, to) / march(g, 1, to),
      repeat: state.repeat,
    }));
  if (!plan.length) return false;
  if (state.tactics) state.queue.push(plan);
  else deploy(g, plan);
  return true;
}

export function resumeOrders(g) {
  if (g.truce) return;
  const state = orders(g);
  state.tactics = false;
  for (const plan of state.queue.splice(0)) deploy(g, plan);
}

export function stepCommands(g) {
  const state = g.orders;
  if (!state || g.sweep || g.ends !== null) return;
  for (let i = state.pending.length - 1; i >= 0; i--) {
    if (state.pending[i].at <= g.time) launch(g, state.pending.splice(i, 1)[0]);
  }
  for (const [from, order] of state.repeats) {
    if (
      from.owner !== 1 ||
      from.heldSince !== order.held ||
      order.to.owner !== order.owner
    ) {
      state.repeats.delete(from);
      continue;
    }
    if (order.at > g.time) continue;
    const added = Math.max(0, from.n - order.reserve);
    if (added)
      dispatch(g, from, order.to, Math.ceil((added * order.percent) / 100));
    order.reserve = from.n;
    order.at += 5;
  }
}

export function prediction(g, sources, to, percent) {
  const arrivals = sources
    .filter((c) => c !== to && c.n)
    .map((c) => distance(c, to) / march(g, 1, to));
  if (!arrivals.length) return "";
  const n = sources.reduce(
    (sum, c) => sum + (c === to ? 0 : amount(c, percent)),
    0,
  );
  const last = Math.max(...arrivals);
  const friendly = to.owner === 1;
  const end = last + (friendly ? 0 : capitalDelay(g, to, g.time + last));
  const first = orders(g).sync ? end : Math.min(...arrivals);
  const time =
    (end - first > 0.1 ? first.toFixed(1) + "–" : "") + end.toFixed(1) + "s";
  const defense = defenseStrength(g, to, to.n + Math.floor(rate(g, to) * end));
  return (
    to.name + " · " + n + " troops · " + time + " · ~" + defense + " defense"
  );
}

export function atRisk(g, c) {
  const arrivals = g.units
    .filter((u) => u.to === c)
    .map((u) => ({ u, time: distance(u, c) / march(g, u.owner, c) }))
    .sort((a, b) => a.time - b.time);
  let balance = c.n;
  for (const { u, time } of arrivals) {
    if (u.owner === 1) balance += u.n;
    else {
      const defenders = balance + Math.floor(time * rate(g, c));
      const force = attackStrength(u.n, u.power);
      const effective = defenseStrength(g, c, defenders);
      if (force > effective) return true;
      balance -= Math.ceil((force * defenders) / Math.max(1, effective));
    }
  }
  return false;
}

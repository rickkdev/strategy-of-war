import test from "node:test";
import assert from "node:assert/strict";
import { logistics, logisticsCapture, reinforce } from "./logistics.js";

function campaign(extra) {
  const ranks = { quartermaster: 1, ...extra };
  const enemy = { owner: 2 };
  const lands = [100, 50, 20].map((n, i) => ({
    n,
    owner: 1,
    x: i * 100,
    y: 1,
    neighbors: i ? [enemy] : [],
  }));
  const g = { progress: { auto: 40, ranks }, lands, units: [] };
  const plan = logistics(g);
  function orders() {
    const moves = [];
    reinforce(g, (_, from, to, n) =>
      moves.push([lands.indexOf(from), lands.indexOf(to), n]),
    );
    return moves;
  }
  return { g, plan, orders };
}

test("a region can override the standard rate, but global off and protected sources always hold", () => {
  const { g, plan, orders } = campaign({
    reserveDoctrine: 1,
    regions: 1,
    protected: 1,
  });
  assert.deepEqual(orders(), [[0, 1, 34]]);
  plan.reserve = 20;
  const order = { group: 2 };
  plan.orders.set(g.lands[0], order);
  assert.deepEqual(orders(), [[0, 1, 40]]);
  order.protected = true;
  assert.deepEqual(orders(), []);
  order.protected = false;
  g.progress.auto = 0;
  assert.deepEqual(orders(), []);
});

test("inbound troops prevent unnecessary emergency dispatches", () => {
  const { g, orders } = campaign({ emergency: 1, network: 1 });
  g.units = [{ owner: 2, to: g.lands[2], n: 40 }];
  assert.deepEqual(orders(), [[0, 2, 85]]);
  g.units.push({ owner: 1, to: g.lands[2], n: 30 });
  assert.deepEqual(orders(), [[0, 2, 34]]);
  g.units.push({ owner: 2, to: g.lands[0], n: 1 });
  assert.deepEqual(orders(), []);
});

test("doctrines target industry, objectives, strength and projected deficits", () => {
  const { g, plan, orders } = campaign({ doctrines: 1 });
  g.lands[2].star = true;
  g.objective = "hill";
  g.beacon = g.lands[2];
  for (const doctrine of [
    "Balanced",
    "Defensive",
    "Industrial",
    "Objective",
    "Aggressive",
  ]) {
    plan.doctrine = doctrine;
    assert.deepEqual(orders(), [[0, doctrine === "Aggressive" ? 1 : 2, 34]]);
  }
  plan.doctrine = "Balanced";
  g.units.push({ owner: 1, to: g.lands[2], n: 45 });
  assert.deepEqual(orders(), [[0, 1, 34]]);
});

test("a supply chain follows conquests and stops supplying lost countries", () => {
  const { g, plan, orders } = campaign({ routes: 1, advance: 1, priority: 1 });
  const [a, b, c] = g.lands;
  plan.orders.set(a, { route: b });
  g.priority = b;
  c.owner = 2;
  logisticsCapture(g, c, 1, b);
  c.owner = 1;
  assert.equal(g.priority, c);
  assert.deepEqual(orders(), [
    [0, 1, 34],
    [1, 2, 14],
  ]);
  logisticsCapture(g, b, 2, c);
  b.owner = 2;
  assert.deepEqual(orders(), [[0, 2, 34]]);
});

test("depots release only in danger, rally points collect new recruits, hold suspends both", () => {
  const { g, plan, orders } = campaign({
    strategic: 1,
    rallyPoint: 1,
    standing: 1,
  });
  const [a, b, c] = g.lands;
  plan.depot = a;
  assert.deepEqual(orders(), []);
  g.units.push({ owner: 2, to: c, n: 5 });
  assert.deepEqual(orders(), [[0, 2, 34]]);
  plan.depot = null;
  plan.rally = b;
  plan.baseline.set(a, 90);
  assert.deepEqual(orders(), [[0, 1, 4]]);
  plan.orders.set(a, { posture: "Hold" });
  assert.deepEqual(orders(), []);
});

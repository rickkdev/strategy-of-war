import test from "node:test";
import assert from "node:assert/strict";
import { create, march } from "./game.js";
import {
  issue,
  orders,
  resumeOrders,
  stepCommands,
  neighbors,
  region,
  prediction,
  atRisk,
} from "./commands.js";

function scenario() {
  const g = create();
  const [a, b, target] = g.lands;
  a.owner = b.owner = 1;
  target.owner = 2;
  a.n = b.n = 50;
  a.x = 0;
  b.x = march(g, 1, target);
  target.x = b.x * 2;
  a.y = b.y = target.y = 0;
  return { g, a, b, target };
}

test("synchronized groups wait to launch shorter marches and respect lost sources", () => {
  for (const lost of [false, true]) {
    const { g, a, b, target } = scenario();
    orders(g).sync = true;
    issue(g, [a, b], target, 40);
    assert.deepEqual(
      g.units.map((u) => u.from),
      [a],
    );
    if (lost) b.owner = 2;
    g.time = 1;
    stepCommands(g);
    assert.deepEqual(
      g.units.map((u) => u.n),
      lost ? [20] : [20, 20],
    );
  }
});

test("continuous orders draw on new troops and end on target capture", () => {
  const { g, a, target } = scenario();
  orders(g).repeat = true;
  issue(g, [a], target, 50);
  g.time = 5;
  a.n += 10;
  stepCommands(g);
  assert.deepEqual(
    g.units.map((u) => u.n),
    [25, 5],
  );
  target.owner = 1;
  a.n += 12;
  g.time = 10;
  stepCommands(g);
  assert.equal(g.units.length, 2);
});

test("tactical pause reserves no troops until resume and excludes the destination", () => {
  const { g, a, b, target } = scenario();
  orders(g).tactics = true;
  issue(g, [a, b], b, 50);
  issue(g, [b], target, 20);
  assert.equal(g.units.length, 0);
  assert.equal(a.n, 50);
  resumeOrders(g);
  assert.deepEqual(
    g.units.map((u) => u.n),
    [25, 10],
  );
  assert.equal(b.n, 40);
});

test("friendly neighbors and regional selection distinguish borders and interior", () => {
  const { g, a, b, target } = scenario();
  a.neighbors = new Set([b, target]);
  b.neighbors = new Set([a]);
  assert.deepEqual(neighbors(a), [a, b]);
  assert.ok(region(g, true).includes(a));
  assert.ok(!region(g, false).includes(a));
  assert.ok(region(g, false).includes(b));
});

test("planning previews the total and risk responds to earlier reinforcements", () => {
  const { g, a, b, target } = scenario();
  assert.match(prediction(g, [a, b], target, 50), /50 troops/);
  g.units.push({ owner: 2, to: a, x: target.x, y: 0, n: 100 });
  assert.equal(atRisk(g, a), true);
  g.units.push({ owner: 1, to: a, x: b.x, y: 0, n: 100 });
  assert.equal(atRisk(g, a), false);
});

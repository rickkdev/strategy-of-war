import test from "node:test";
import assert from "node:assert/strict";
import { serialize } from "@ungap/structured-clone";
import { raceBoard } from "./board.js";
import { raceRanks } from "./rules.js";
import { commandRun, createRun, tickRun } from "./run.js";
import { startTruce } from "../truce.js";

const initial = () => createRun({ seed: 123, ranks: raceRanks("all") });
const send = (run, action) =>
  commandRun(run, { stage: 1, phase: 0, ...action });

test("replay from a live snapshot retains country references, orders and reward timing", () => {
  const run = initial();
  let view;
  const board = raceBoard((state) => (view = state));
  const from = run.game.lands.indexOf(run.game.home);
  const order = {
    stage: 1,
    phase: 0,
    type: "order",
    sources: [from],
    index: 4,
    value: 50,
  };
  for (let tick = 0; tick < 240; tick++) {
    if (tick === 0 || tick === 70) {
      board.snapshot({ tick, data: JSON.stringify(serialize(run)) });
      assert.equal(view.game.home, view.game.lands[from]);
    }
    const actions = [];
    if (!tick) {
      assert.ok(commandRun(run, order));
      actions.push({ tick, action: order });
    }
    tickRun(run);
    board.frame({ tick: tick + 1, actions });
    board.draw(performance.now() + tick * 25 + 100);
  }
  assert.equal(run.game.lands[4].owner, 1);
  assert.equal(run.offers.length, 3);
  assert.deepEqual(view.offers, run.offers);
  assert.equal(view.game.time, run.game.time);
  assert.equal(send(run, { type: "pick", index: 3, reward: 0 }), false);
  assert.ok(send(run, { type: "pick", index: 1, reward: 0 }));
  assert.equal(send(run, { type: "pick", index: 1, reward: 0 }), false);
  assert.equal(run.game.factions[1].level, 2);
});

test("illegal or stale orders and circular supply routes never change troops", () => {
  const run = initial();
  const g = run.game;
  const index = g.lands.indexOf(g.home);
  const n = g.home.n;
  for (const fields of [
    { sources: [index, index] },
    { stage: 2 },
    { phase: 1 },
    { value: -1 },
    { value: 110 },
    { index: "length" },
    { sources: [-1] },
  ])
    assert.equal(
      send(run, {
        type: "order",
        sources: [index],
        index: 4,
        value: 50,
        ...fields,
      }),
      false,
    );
  assert.equal(g.home.n, n);
  assert.equal(g.units.length, 0);
  assert.equal(
    send(run, { type: "logistics", key: "route", index, value: index }),
    false,
  );
  assert.equal(send(run, { type: "ability", key: "rally" }), false);
  assert.equal(send(run, { type: "advance" }), false);
});

test("truce results wait for a valid chest choice and the next region keeps its stage", () => {
  const run = initial();
  startTruce(run.game, "devourer");
  Object.assign(run.game.truce, {
    phase: "result",
    winner: 1,
    chest: ["muster", "march", "industry"],
  });
  assert.equal(send(run, { type: "resume", key: "invalid" }), false);
  assert.ok(send(run, { type: "resume", key: "march" }));
  assert.equal(run.game.truce, null);
  run.game.stage = 9;
  run.game.ends = true;
  tickRun(run);
  assert.equal(run.game.stage, 10);
  run.game.ends = true;
  tickRun(run);
  assert.equal(run.game.stage, 10);
  assert.equal(run.game.phase, 1);
});

test("a victory with two pending rewards opens both choices before advancing", () => {
  const run = initial();
  run.game.ends = true;
  run.game.factions[1].xp = 30;
  for (const reward of [0, 1]) {
    tickRun(run);
    assert.equal(run.game.stage, 1);
    assert.equal(run.offers.length, 3);
    assert.ok(send(run, { type: "pick", index: 1, reward }));
  }
  tickRun(run);
  assert.equal(run.game.stage, 2);
  assert.equal(run.game.factions[1].level, 3);
});

test("Mobilization cannot issue coordinated attacks without the separate upgrade", () => {
  const run = createRun({ seed: 2, ranks: { mobilize: 1 } });
  const g = run.game;
  const from = g.lands.indexOf(g.home);
  g.lands[4].owner = 1;
  const enemy = g.lands.findIndex((c) => c.owner > 1);
  assert.equal(
    send(run, { type: "order", sources: [from, 4], index: enemy, value: 50 }),
    false,
  );
  assert.equal(send(run, { type: "mobilize", index: enemy, value: 50 }), false);
  assert.equal(g.units.length, 0);
  assert.ok(send(run, { type: "mobilize", index: 4, value: 50 }));
  assert.equal(g.units[0].to, g.lands[4]);
});

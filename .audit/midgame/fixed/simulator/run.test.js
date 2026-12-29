import test from "node:test";
import assert from "node:assert/strict";
import { simulate, stream } from "./run.js";
import { batch } from "./batch.js";
import { options } from "./options.js";
import { start, nextPhase } from "./setup.js";
import {
  advance,
  eventAmount,
  timestep,
  takeReward,
  progressAction,
} from "../gameplay.js";
import { create, step, levelUp, upgrade } from "../game.js";
import { issue } from "../commands.js";
import { purchases } from "../progression.js";
import { events, stepTruce, commitTroops } from "../truce.js";

const config = (...args) => options(args).configs[0];
const deterministic = ({ ms, ...outcome }) => outcome;

test("replay includes every decision and agrees across worker counts and order", async () => {
  const { configs } = options(["--runs", "3", "--max-map", "3"]);
  const one = await batch(configs, { workers: 1, seconds: 30, trace: true });
  const many = await batch(configs.toReversed(), {
    workers: 3,
    seconds: 30,
    trace: true,
  });
  assert.deepEqual(
    one.results.map(deterministic),
    many.results.reverse().map(deterministic),
  );
  for (const r of one.results) {
    assert.ok(["cap", "defeat"].includes(r.status));
    assert.ok(r.trace.some(([, , , a]) => a.type === "impact"));
    assert.deepEqual(
      deterministic(simulate(r.config, { trace: true })),
      deterministic(r),
    );
  }
});

test("production stepping and reward accounting match a scripted capture", () => {
  const a = create(),
    b = structuredClone(a);
  for (const g of [a, b]) assert.ok(issue(g, [g.home], g.lands[4], 50));
  for (let i = 0; i < 200 && !a.factions[1].xp; i++) {
    step(a, timestep);
    advance(b, timestep);
    assert.deepEqual(
      a.units.map((u) => u.x),
      b.units.map((u) => u.x),
    );
  }
  assert.equal(b.lands[4].owner, 1);
  assert.ok(b.home.n > 30);
  assert.equal(progressAction(b), "reward");
  levelUp(a.factions[1]);
  upgrade(a, 1, "muster", 2);
  takeReward(b, "muster", 2);
  assert.deepEqual(a.factions, b.factions);
  assert.deepEqual(
    a.lands.map((c) => c.n),
    b.lands.map((c) => c.n),
  );
  assert.equal(b.progress.coins, a.progress.coins);
});

test("fixture results follow production truce resolution including sealed bids and awards", () => {
  for (const type of Object.keys(events)) {
    const c = config("--scenario", type);
    const r = simulate(c, { trace: true });
    assert.equal(r.status, "scenario");
    assert.equal(r.events.length, 1);
    assert.equal(r.coins, 0);
    // Compare the same legal bids on the identical generated board.
    const original = Math.random;
    let g;
    try {
      Math.random = stream(c.seed);
      g = start(c, []);
    } finally {
      Math.random = original;
    }
    const actions = new Map(r.trace.map(([frame, , , a]) => [frame, a]));
    for (let i = 0; i < 2000 && g.truce.phase !== "result"; i++) {
      const action = actions.get(i);
      if (action?.type === "event") {
        const source = g.lands[action.from];
        commitTroops(g, source, eventAmount(source, action.percent));
      }
      stepTruce(g, timestep);
    }
    assert.equal(g.truce.phase, "result");
    assert.equal(r.events[0].winner, g.truce.winner);
    assert.equal(
      r.events[0].losses,
      g.truce.scores.find((s) => s.id === 1).losses,
    );
    if (r.events[0].won) assert.equal(r.rewards[r.events[0].prize], 1);
  }
});

test("production regional transition carries the war forward without practice income", () => {
  const g = start(config("--scenario", "regional"), []);
  const outer = g.outer;
  for (let i = 0; i < 80; i++) advance(g, timestep);
  assert.ok(outer.time > 0);
  const next = nextPhase(g);
  assert.equal(next.stage, g.stage);
  assert.equal(next.phase, g.phase + 1);
  assert.equal(next.lands, outer.lands);
  assert.equal(next.units, outer.units);
  assert.equal(next.income.maps, 0);
  assert.ok(next.practice);
  assert.equal(next.home.n, next.cores[0].n);
});

test("real account state and randomness are untouched, earned spending reconciles", () => {
  const random = Math.random;
  const descriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    "localStorage",
  );
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get() {
      throw Error("save access");
    },
  });
  try {
    const fresh = simulate(config("--max-map", "1"));
    assert.equal(fresh.status, "cap");
    assert.equal(fresh.purchases.length, 0);
    assert.equal(fresh.income.maps, 1);
    assert.equal(fresh.level, 1 + fresh.maps[0].cards.length);
    const spent = simulate(config("--spend", "--max-map", "2"));
    assert.ok(spent.purchases.length);
    assert.ok(spent.purchases.every((p) => p.stage === 2));
    const { maps, remainder, ...earnings } = spent.income;
    assert.equal(
      spent.coins + spent.purchases.reduce((s, p) => s + p.cost, 0),
      Object.values(earnings).reduce((a, b) => a + b, 0),
    );
    const max = start(config("--coins", "full"), []).progress;
    for (const [key, p] of Object.entries(purchases))
      assert.equal(max.ranks[key], p.prices.length);
    assert.equal(max.coins, 0);
    assert.equal(Math.random, random);
  } finally {
    if (descriptor)
      Object.defineProperty(globalThis, "localStorage", descriptor);
    else delete globalThis.localStorage;
  }
});

test("only terminal engine losses count as defeats", () => {
  const c = config();
  assert.equal(simulate(c, { deadline: 0 }).status, "timeout");
  assert.equal(
    simulate(c, { stop: new Int32Array([1]) }).status,
    "interrupted",
  );
  assert.equal(
    simulate(c, { strategy: { decide: () => null } }).status,
    "ai-failure",
  );
  assert.equal(
    simulate(c, {
      strategy: { decide: () => ({ type: "order", percent: 110 }) },
    }).status,
    "ai-failure",
  );
  assert.equal(simulate({ ...c, phaseSeconds: 1 }).status, "stalled");
  const loss = simulate(config("--scenario", "defeat"));
  assert.equal(loss.status, "defeat");
  assert.equal(loss.cause, "eliminated");
  assert.equal(loss.cleared, 0);
  const survival = simulate(config("--scenario", "survival"));
  assert.ok(survival.maps[0].waves >= 1);
  assert.ok(
    ["capital lost", "survival", "conquest"].includes(
      survival.cause ?? survival.maps[0].method,
    ),
  );
});

test("reject mismatched or invalid conditions before launching workers", () => {
  for (const args of [
    ["--map", "0"],
    ["--coins", "-5"],
    ["--upgrades", "sync:1"],
    ["--scenario", "unknown"],
    ["--compare", "before.json", "--skills", "casual"],
    ["--seconds", "0"],
    ["--skills", "expert,expert"],
  ])
    assert.throws(() => options(args));
});

test("resume reuses finished campaigns and retries incomplete seeds", async () => {
  const { configs } = options(["--runs", "2", "--max-map", "1"]);
  const finished = simulate(configs[0]);
  const previous = [finished, simulate(configs[1], { deadline: 0 })];
  const { results } = await batch(configs, {
    workers: 1,
    seconds: 10,
    previous,
  });
  assert.equal(results[0], finished);
  assert.deepEqual(
    deterministic(results[1]),
    deterministic(simulate(configs[1])),
  );
});

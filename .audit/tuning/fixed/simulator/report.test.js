import test from "node:test";
import assert from "node:assert/strict";
import { reach, compare } from "./report.js";

const runs = Array.from({ length: 10 }, (_, seed) => ({
  config: { seed, maxMap: 5, skill: "regular" },
  status: "cap",
  reached: 5,
  cleared: 5,
  seconds: 100,
  events: [],
  maps: [{ threats: 1 }],
}));

test("milestones distinguish a known loss from an unbeaten cap or interruption", () => {
  const sample = [
    runs[0],
    { reached: 3, status: "defeat" },
    { reached: 4, status: "interrupted" },
    { reached: 1, status: "timeout" },
  ];
  assert.equal(reach(sample, 3), "75% to 100%");
  assert.equal(reach(sample, 5), "25% to 75%");
  assert.equal(reach(sample, 6), "0% to 75%");
});

test("paired progression outranks elapsed time and excludes incomplete pairs", () => {
  const lost = runs.map((r) => ({
    ...r,
    status: "defeat",
    reached: 4,
    cleared: 3,
    seconds: 50,
  }));
  const c = compare(lost, runs);
  assert.equal(c.verdict, "harder");
  assert.equal(c.rows.clears.change, -2);
  assert.equal(c.rows.clears.relative, "-40%");
  assert.equal(c.rows["defeat %"].new, 100);
  assert.equal(c.rows["clear seconds"], undefined);
  const stopped = compare(
    [{ ...runs[0], status: "error" }, ...lost.slice(1)],
    runs,
  );
  assert.equal(stopped.verdict, "inconclusive");
  assert.equal(stopped.rows.clears.pairs, 9);
  assert.equal(stopped.excluded, 1);
});

test("time can separate capped results, but reusing one seed cannot inflate evidence", () => {
  const fast = runs.map((r) => ({ ...r, seconds: 80 }));
  const comparison = compare(fast, runs);
  assert.equal(comparison.verdict, "easier");
  assert.ok(Math.abs(comparison.p - 2 / 1024) < 1e-10);
  assert.equal(compare(runs, runs).verdict, "unchanged");
  assert.equal(
    compare(Array(20).fill(fast[0]), Array(20).fill(runs[0])).verdict,
    "inconclusive",
  );
  assert.throws(() => compare(runs, runs.toReversed()), /seeds/);
});

test("event fixtures use actual wins even if a loss ends sooner", () => {
  const trials = (won) =>
    runs.map((r) => ({
      ...r,
      config: { ...r.config, scenario: "devourer" },
      events: [{ type: "devourer", won, participated: true }],
      seconds: won ? 35 : 25,
      status: "scenario",
    }));
  const result = compare(trials(true), trials(false));
  assert.equal(result.verdict, "easier");
  assert.equal(result.rows["event win % per run"].change, 100);
});

test("duration changes on matched defeats are reported without inferring difficulty", () => {
  const losses = runs.map((r) => ({
    ...r,
    status: "defeat",
    reached: 1,
    cleared: 0,
  }));
  const c = compare(
    losses.map((r) => ({ ...r, seconds: 50 })),
    losses,
  );
  assert.equal(c.verdict, "inconclusive");
  assert.equal(c.rows["loss seconds"].change, -50);
});

test("cancelled jobs need no gameplay data and never count as losses", () => {
  const partial = runs.map(({ config }) => ({ config, status: "interrupted" }));
  const result = compare(partial, runs);
  assert.equal(result.verdict, "inconclusive");
  assert.equal(result.excluded, runs.length);
  assert.equal(result.rows["defeat %"], undefined);
});

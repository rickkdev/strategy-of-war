import test from "node:test";
import assert from "node:assert/strict";
import { create, step, amount } from "../game.js";
import { startTruce, beginTruce, commitTroops } from "../truce.js";
import { observe } from "./observation.js";
import { makePlayer, profiles } from "./player.js";

test("decisions cannot observe a rival's sealed bid or pending orders", () => {
  const g = create();
  startTruce(g, "toll");
  beginTruce(g);
  const rival = g.lands.find((c) => c.owner === 2);
  const before = observe(g);
  commitTroops(g, rival, 30);
  g.commanders[0].pending.push({ from: rival, to: g.home });
  assert.equal(g.truce.scores[1].pledge, 30);
  assert.deepEqual(observe(g), before);
  const action = makePlayer({ skill: "expert" }, () => 0.5).act(g, 0);
  assert.equal(action.type, "event");
  assert.equal(action.from, g.lands.indexOf(g.home));
  assert.ok(g.truce.scores[0].pledge > 0);
});

test("players open with legal marches and wait in simulated seconds", () => {
  for (const [skill, profile] of Object.entries(profiles)) {
    const g = create();
    const player = makePlayer({ skill }, () => 0.5);
    const start = g.home.n;
    const action = player.act(g, 0);
    assert.deepEqual(action.from, [g.lands.indexOf(g.home)]);
    assert.equal(g.units.length, 1);
    assert.equal(g.units[0].to, g.lands[action.to]);
    assert.equal(g.units[0].n, amount({ n: start }, action.percent));
    assert.equal(g.home.n + g.units[0].n, start);
    for (let i = 1; i / 40 < profile.interval; i++) {
      step(g, 0.025);
      assert.equal(player.act(g, i / 40), null);
    }
    assert.equal(g.units.length, 1);
  }
});

test("reward preferences select from actual offers and honor explicit priorities", () => {
  const g = create();
  const cards = ["march", "frontline", "muster"].map((key) => ({
    key,
    rank: 2,
  }));
  for (const [i, build] of ["offensive", "defensive", "economic"].entries()) {
    const player = makePlayer({ build }, () => 0.5);
    assert.equal(player.choose(cards, g), cards[i]);
  }
  const player = makePlayer({ priority: ["reserve", "frontline"] }, () => 0);
  assert.equal(player.choose(cards, g), cards[1]);
});

test("ordinary observations cannot distinguish unrevealed enemy destinations", () => {
  const g = create();
  const from = g.lands.find((c) => c.owner === 2);
  const unit = {
    owner: 2,
    n: 60,
    x: g.home.x + 10,
    y: g.home.y,
    from,
    to: g.home,
  };
  g.units.push(unit);
  const before = observe(g);
  assert.equal(before.lands.find((c) => c.owner === 1).incoming, 60);
  unit.to = g.lands[4];
  g.commanders[0].pending.push({ from, to: g.home });
  assert.deepEqual(observe(g), before);
});

test("expert waits for recruits when the only solo assault is understrength", () => {
  const g = create();
  const enemy = g.lands.find((c) => c.owner === 2);
  g.lands = [g.home, enemy];
  g.time = 10;
  g.home.n = 40;
  const player = makePlayer({ skill: "expert" }, () => 0.5);

  assert.equal(player.act(g, 10), null);
  assert.equal(g.units.length, 0);
  assert.equal(g.home.n, 40);

  g.home.n = 160;
  g.time = 11;
  assert.equal(player.act(g, 11).type, "order");
  assert.equal(g.units[0].to, enemy);
});

test("expert reassesses after a regional order before issuing another", () => {
  const g = create();
  g.regions = 1;
  const player = makePlayer({ skill: "expert" }, () => 0.5);
  assert.equal(player.act(g, 0).type, "order");
  g.time = 1;
  g.factions[1].level = 3;
  assert.equal(player.act(g, 1), null);
  g.time = 1.5;
  assert.equal(player.act(g, 1.5).type, "rally");
});

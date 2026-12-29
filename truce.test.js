import { test } from "node:test";
import assert from "node:assert/strict";
import { create, send, step } from "./game.js";
import {
  startTruce,
  beginTruce,
  claimLegendary,
  commitTroops,
} from "./truce.js";

function duel(type) {
  const g = create();
  const rival = g.lands.find((c) => c.owner === 2);
  for (const c of g.lands) if (c.owner > 2) c.owner = 0;
  rival.n = g.home.n = 101;
  startTruce(g, type);
  for (const s of g.truce.scores) s.budget = 0;
  beginTruce(g);
  return [g, g.home, rival];
}

test("A failed hunt costs participants their troops and four bites, never their last defender", () => {
  const [g, a, b] = duel("devourer");
  commitTroops(g, a, 10);
  commitTroops(g, b, 1);
  b.n = 3;
  step(g, 35);
  assert.equal(g.truce.failed, true);
  assert.equal(g.truce.winner, 0);
  assert.equal(a.n, 71);
  assert.equal(b.n, 1);
  assert.equal(g.factions[1].build.frontline, 0);
});

test("Devourer overkill stays home and reloading the result pays only once", () => {
  const [g, a] = duel("devourer");
  const hp = g.truce.hp;
  commitTroops(g, a, 101);
  assert.equal(a.n, 101);
  commitTroops(g, a, 100);
  assert.equal(g.truce.hp, hp);
  step(g, 5);
  assert.ok(g.truce.hp > 0 && g.truce.hp < hp);
  assert.ok(g.truce.units[0].strikeAt > g.truce.time);
  step(g, 30);
  assert.equal(a.n, 101 - hp);
  const loaded = structuredClone(g);
  step(loaded, 10);
  const [key, other] = loaded.truce.chest;
  assert.equal(new Set(loaded.truce.chest).size, 3);
  assert.equal(claimLegendary(loaded, "invalid"), false);
  assert.equal(claimLegendary(loaded, key), true);
  assert.equal(loaded.factions[1].build[key], 4);
  assert.equal(claimLegendary(structuredClone(loaded), other), false);
  assert.equal(loaded.truce.scores[0].score, hp);
  assert.equal(loaded.truce.winner, 1);
});

test("Crownwatch lets a depleted castle send new recruits while battle stays paused", () => {
  const [g, a, b] = duel("crownwatch");
  commitTroops(g, a, 100);
  step(g, 0.75);
  assert.equal(a.n, 1);
  step(g, 1.25);
  assert.equal(a.n, 7);
  assert.equal(b.n, 107);
  commitTroops(g, a, 6);
  assert.equal(a.n, 1);
  assert.equal(g.truce.units.at(-1).n, 6);
  assert.equal(g.time, 0);
});

test("Crownwatch scores 12 + 9.5 against 18 after travel, returns survivors and counts both sides’ losses", () => {
  const [g, a, b] = duel("crownwatch");
  a.blockedUntil = b.blockedUntil = 1;
  // Equal travel times leave a full 40 seconds of occupation after landing.
  Object.assign(a, g.truce.site);
  Object.assign(b, g.truce.site);
  commitTroops(g, a, 10);
  step(g, 12);
  commitTroops(g, b, 20);
  step(g, 18);
  commitTroops(g, a, 25);
  step(g, 10);
  assert.deepEqual(
    g.truce.scores.map((s) => s.score),
    [21.5, 18],
  );
  assert.deepEqual(
    g.truce.scores.map((s) => s.losses),
    [20, 20],
  );
  assert.equal(g.truce.winner, 1);
  assert.equal(a.n, 81);
  assert.equal(b.n, 81);
  assert.equal(g.factions[1].build.rally, 4);
});

test("Abstaining keeps player defenses intact and lets an AI buy a legendary prize", () => {
  const g = create();
  const b = g.lands.find((c) => c.owner === 2);
  for (const c of g.lands) if (c.owner > 2) c.owner = 0;
  g.home.n = 10;
  b.n = 201;
  startTruce(g, "toll");
  beginTruce(g, true);
  commitTroops(g, g.home, 5);
  step(g, 30);
  assert.equal(g.home.n, 10);
  assert.equal(g.truce.winner, 2);
  assert.equal(g.factions[2].build.muster, 4);
  assert.equal(b.n, 201 - g.truce.scores[1].losses);
});

test("Tied gates and failed pledges spend troops without awarding a seal or a prize", () => {
  const [g, a, b] = duel("toll");
  commitTroops(g, a, 10);
  commitTroops(g, b, 10);
  step(g, 10);
  commitTroops(g, a, 3);
  step(g, 20);
  assert.equal(g.truce.winner, 0);
  assert.deepEqual(
    g.truce.history.map((r) => r.paid),
    [true, false, false],
  );
  assert.equal(a.n, 88);
  assert.equal(g.factions[1].build.muster, 0);
});

test("Successful contributions break equal seal counts", () => {
  const [g, a, b] = duel("toll");
  commitTroops(g, a, 20);
  step(g, 10);
  commitTroops(g, b, 30);
  step(g, 10);
  commitTroops(g, a, 15);
  step(g, 10);
  assert.equal(g.truce.winner, 2);
});

test("Mid-truce reload preserves a paid bid, pending march, objective and cooldown until resume", () => {
  const g = create();
  g.objective = "hill";
  g.beacon = g.home;
  g.holder = 1;
  g.holdStart = 0;
  g.time = g.tick = 19;
  g.cooldown.rally = 22;
  const b = g.lands.find((c) => c.owner === 2);
  send(g, b, g.home, 30);
  startTruce(g, "toll");
  beginTruce(g);
  commitTroops(g, g.home, 13);
  step(g, 7);
  const loaded = structuredClone(g);
  const { x } = loaded.units[0];
  send(loaded, loaded.home, loaded.lands[0], 10);
  step(loaded, 23);
  assert.equal(loaded.units.length, 1);
  assert.equal(loaded.units[0].x, x);
  assert.equal(loaded.cooldown.rally, 22);
  assert.equal(loaded.time, 19);
  assert.equal(loaded.holdStart, 0);
  assert.equal(loaded.home.n, g.home.n);
  assert.equal(loaded.truce.history[0].bids[0].score, 13);
  loaded.truce = null;
  step(loaded, 0.1);
  assert.equal(loaded.time, 19.1);
  assert.notEqual(loaded.units[0].x, x);
});

test("Only one truce per numbered map, no immediate repeat or background alarm", () => {
  let g = create();
  for (let k = 0; k < 19; k++) {
    const prev = g.lastTruce,
      due = g.stage % 3 === 0 && g.phase === 0;
    g.time = g.tick = 19.99;
    step(g, 0.02);
    assert.equal(!!g.truce, due, "stage " + g.stage + " phase " + g.phase);
    assert.ok(!g.outer?.truce);
    if (due) {
      assert.notEqual(g.lastTruce, prev);
      beginTruce(g, true);
      step(g, 41);
      g.truce = null;
      step(g, 0.02);
      assert.equal(g.truce, null);
    }
    g = create(g);
  }
});

test("An early finishing attack triggers the alarm before the defender falls", () => {
  const g = create(create(create()));
  const b = g.lands.find((c) => c.owner === 2);
  g.units.push({
    owner: 2,
    n: 1000,
    x: g.home.x,
    y: g.home.y,
    from: b,
    to: g.home,
  });
  step(g, 0.02);
  assert.equal(g.truce.phase, "briefing");
  assert.equal(g.home.owner, 1);
});

test("regional consolidation keeps resident identities and the surviving rival’s event prize once", () => {
  let g = create();
  while (g.stage < 15) g = create(g);
  const hero = { id: "resident", type: "mage" };
  g.home.heroes = [hero];
  startTruce(g, "crownwatch");
  const rival = g.lands.find((c) => c.owner === 2);
  beginTruce(g, true);
  for (const s of g.truce.scores) s.budget = 0;
  for (const c of g.lands) c.blockedUntil = 1;
  commitTroops(g, rival, 10);
  step(g, 40);
  assert.equal(g.truce.winner, 2);
  const rank = g.outer.factions[2].build.rally;
  const next = create(g);
  assert.equal(next.factions[2].build.rally, 4);
  if (rank) assert.equal(next.factions[2].until.drill, rank * 10);
  assert.deepEqual(
    next.lands.flatMap((c) => c.heroes).filter((h) => h.id === hero.id),
    [hero],
  );
  next.time = 20;
  step(next, 0.01);
  assert.ok(!next.truce);
});

test("the emerging boss stays off the territory list and blocks ordinary orders", () => {
  const g = create();
  const foe = g.lands.find((c) => c.owner === 2);
  const owners = g.lands.map((c) => c.owner);
  const troops = g.home.n;
  startTruce(g, "devourer");
  step(g, 0.6);
  assert.ok(g.truce.rise > 0 && g.truce.rise < 1);
  assert.equal(g.truce.time, 0);
  assert.ok(!g.lands.includes(g.truce.site));
  assert.ok(
    g.lands.every(
      (c) => Math.hypot(c.x - g.truce.site.x, c.y - g.truce.site.y) > 80,
    ),
  );
  step(g, 1.1);
  assert.equal(g.truce.phase, "active");
  send(g, g.home, foe, 50);
  send(g, foe, g.home, 50);
  assert.equal(g.units.length, 0);
  assert.equal(g.home.n, troops);
  assert.deepEqual(
    g.lands.map((c) => c.owner),
    owners,
  );
});

test("saved boss marches hit only on arrival and return excess and unfinished troops", () => {
  const [g, a, b] = duel("devourer");
  const hp = (g.truce.hp = 8);
  commitTroops(g, a, 50);
  commitTroops(g, b, 80);
  step(g, 0.4);
  assert.equal(g.truce.hp, hp);
  const loaded = structuredClone(g);
  const [fast, slow] = loaded.truce.units;
  assert.ok(fast.arrival < slow.arrival);
  assert.equal(slow.from, loaded.home);
  assert.equal(fast.to, loaded.truce.site);
  step(loaded, fast.arrival - 0.4);
  assert.equal(loaded.truce.winner, 2);
  assert.equal(loaded.home.n, 101);
  const key = loaded.truce.reward;
  assert.equal(loaded.factions[2].build[key], 4);
  assert.equal(fast.from.n, 101 - hp + (key === "reserve" ? 64 : 0));
  assert.equal(loaded.truce.units.length, 0);
  assert.equal(loaded.truce.scores[1].losses, hp);
  assert.equal(loaded.time, 0);
});

test("the deadline refunds an army that cannot reach the boss", () => {
  const [g, a] = duel("devourer");
  step(g, 34.9);
  commitTroops(g, a, 60);
  assert.equal(a.n, 41);
  step(g, 0.2);
  assert.equal(a.n, 101);
  assert.equal(g.truce.failed, true);
  assert.equal(g.truce.scores[0].losses, 0);
});

test("the damage leader earns the draw even when a rival lands the killing blow", () => {
  for (const hp of [6, 10]) {
    const [g, a, b] = duel("devourer");
    g.truce.hp = hp;
    Object.assign(a, { x: b.x, y: b.y });
    commitTroops(g, b, 50);
    commitTroops(g, a, 50);
    step(g, 10);
    assert.deepEqual(
      g.truce.scores.map((s) => s.score),
      [hp - 5, 5],
    );
    assert.equal(g.truce.winner, hp === 6 ? 2 : 0);
    assert.equal(!!g.truce.chest, hp === 6);
  }
});

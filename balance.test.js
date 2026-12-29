import test from "node:test";
import assert from "node:assert/strict";
import {
  create,
  limits,
  march,
  normalizeCampaign,
  rate,
  rivalArmy,
  rivalRanks,
  rollRewards,
  step,
  tactics,
  upgrade,
  defenseBonus,
} from "./game.js";
import {
  startTruce,
  beginTruce,
  claimLegendary,
  commitTroops,
} from "./truce.js";
import { profile, purchases } from "./progression.js";

function stage(n) {
  const prior = create();
  prior.stage = n - 1;
  prior.seed = 23;
  return create(prior);
}

test("every commander and four-rank award respects the same limits", () => {
  for (let officer = 0; officer < 5; officer++) {
    const g = create(null, { officer });
    for (const key of Object.keys(limits))
      for (let i = 0; i < 3; i++) upgrade(g, 1, key, 4);
    assert.deepEqual(g.factions[1].build, limits);
    assert.equal(g.home.n, 124);
    const next = create(g);
    assert.equal(next.home.n, g.home.n);
    assert.deepEqual(next.factions[1].until, {});
  }
});

test("capped and near-capped choices stay distinct, work after a win and expire", () => {
  const g = create(),
    f = g.factions[1];
  Object.assign(f.build, limits);
  for (const free of [0, 1, 2]) {
    f.build.reserve = limits.reserve - free;
    const offers = rollRewards(f, () => 0);
    assert.equal(new Set(offers.map((o) => o.key)).size, 3);
    for (const o of offers)
      assert.ok(o.description && (o.key === "reserve" || tactics[o.key]));
  }
  Object.assign(f.build, limits);
  g.ends = true;
  for (const o of rollRewards(f, () => 0)) upgrade(g, 1, o.key, o.rank);
  const next = create(g);
  const stats = () => [
    rate(next, next.home),
    march(next, 1),
    defenseBonus(next, next.home),
  ];
  const boosted = stats();
  next.time = 10;
  const expired = stats();
  assert.ok(boosted.every((n, i) => n > expired[i]));
  next.factions[1].until = {};
  assert.deepEqual(stats(), expired);
});

test("a legacy checkpoint keeps progress and normalizes its unused opening army once", () => {
  const g = stage(295);
  const f = g.factions[1];
  f.level = 1174;
  f.build.reserve = 906;
  g.outer.factions[1].build.reserve = 906;
  f.build.frontline = 400;
  g.home.n = 14556;
  g.progress.coins = 321;
  g.progress.ranks.army = 3;
  delete f.until;
  const save = structuredClone(g);
  normalizeCampaign(save);
  normalizeCampaign(save);
  assert.equal(save.home.n, 124);
  assert.equal(save.factions[1].level, 1174);
  assert.equal(save.factions[1].build.frontline, 5);
  assert.deepEqual(save.progress, g.progress);
  g.time = 30;
  normalizeCampaign(g);
  assert.equal(g.home.n, 14556);
  assert.equal(g.outer.factions[1].build.reserve, 4);
});

test("opening pressure rises across regional milestones without unbounded armies", () => {
  let previous = 0;
  for (const n of [1, 5, 10, 15, 20, 30, 50, 100, 295]) {
    const g = stage(n);
    const rival = g.lands.find((c) => c.owner === 2);
    assert.equal(rival.n, rivalArmy(n, 0, 2));
    assert.ok(rival.n > previous && rival.n < 200);
    previous = rival.n;
    assert.equal(
      Object.values(g.factions[2].build).reduce((a, b) => a + b),
      rivalRanks(n, 0, 2),
    );
    assert.equal(g.home.n, 60);
  }
  assert.ok(rivalArmy(1000001, 0, 2) < 200);
});

test("growth, streaks and fortified neighbors saturate even on a large board", () => {
  const g = stage(15);
  Object.assign(g.factions[1].build, limits);
  for (const c of g.lands) c.owner = 1;
  g.time = 31;
  g.home.star = true;
  assert.equal(rate(g, g.home), 11.9);
  g.factions[1].streak = 4;
  const speed = march(g, 1);
  g.factions[1].streak = 400;
  assert.equal(march(g, 1), speed);
  const trained = profile();
  for (const [key, item] of Object.entries(purchases))
    trained.ranks[key] = item.prices.length;
  g.progress = trained;
  assert.equal(rate(g, g.home), 12.125);
  assert.ok(march(g, 1) > speed);
});

test("elimination leaves an unclaimed hill in play", () => {
  const g = stage(3);
  for (const c of g.lands) if (c.owner > 1) c.owner = 1;
  step(g, 0.1);
  assert.equal(g.sweep, null);
  assert.equal(g.ends, null);
  g.beacon.owner = 1;
  step(g, 0.1);
  assert.ok(g.sweep);
});

function contest(type, orders) {
  const g = create();
  g.home.n = g.lands.find((c) => c.owner === 2).n = 101;
  startTruce(g, type);
  beginTruce(g);
  for (const n of orders) {
    step(g, 2);
    commitTroops(g, g.home, n);
    step(g, 8);
  }
  step(g, 30);
  return g;
}

test("equal spare forces punish low bids but allow deliberate event wins", () => {
  assert.equal(contest("crownwatch", [90]).truce.winner, 2);
  assert.equal(contest("crownwatch", [90, 30, 30]).truce.winner, 1);
  assert.equal(contest("devourer", [60]).truce.winner, 2);
  assert.equal(contest("devourer", [90]).truce.winner, 1);
  assert.equal(contest("toll", [30, 30, 30]).truce.winner, 2);
  assert.equal(contest("toll", [34, 34, 0]).truce.winner, 1);
});

test("a saturated legendary chest still offers three working tactics", () => {
  const g = create();
  Object.assign(g.factions[1].build, limits);
  g.home.n = 400;
  startTruce(g, "devourer");
  beginTruce(g);
  commitTroops(g, g.home, 350);
  step(g, 35);
  assert.deepEqual(new Set(g.truce.chest), new Set(Object.keys(tactics)));
  assert.ok(claimLegendary(g, "guard"));
  assert.equal(g.factions[1].until.guard, 40);
});

test("regional surrender waits for both the boss and the last hostile march", () => {
  const g = stage(10);
  g.commanders = [];
  const boss = g.lands.find((c) => c.owner === 2);
  const foe = g.lands.find((c) => c.owner === 3);
  for (const c of g.lands) if (c !== boss && c !== foe) c.owner = 1;
  step(g, 0.025);
  assert.equal(g.sweep, null);
  boss.owner = 1;
  g.units.push({ owner: 3, n: 1, from: foe, to: g.home, x: foe.x, y: foe.y });
  step(g, 0.025);
  assert.equal(g.sweep, null);
  g.units.length = 0;
  step(g, 0.025);
  assert.ok(g.sweep);
  assert.equal(g.progress.coins, 10);
  step(g, 1);
  assert.equal(g.ends, true);
  assert.equal(foe.owner, 1);
});

test("an ally sends real troops to save a threatened boss", () => {
  const g = stage(5);
  const boss = g.lands.find((c) => c.owner === 2);
  const ally = g.lands.find((c) => c.owner === 3);
  const ai = g.commanders.find((a) => a.id === 3);
  ai.next = 0;
  ai.personality = "warden";
  const before = ally.n;
  g.units.push({
    owner: 1,
    n: 200,
    from: g.home,
    to: boss,
    x: g.home.x,
    y: g.home.y,
  });
  step(g, 0.025);
  const help = g.units.find((u) => u.from === ally);
  assert.equal(help?.to, boss);
  assert.equal(ally.n + help.n, before);
});

test("Berserker recovery stops at 60% even after a long winning streak", () => {
  const g = create();
  const c = g.lands.find((c) => !c.owner);
  Object.assign(g.factions[1].build, { bloodlust: 5, momentum: 3 });
  g.factions[1].streak = 100;
  c.n = 100;
  g.units.push({ owner: 1, n: 110, x: c.x, y: c.y, to: c });
  step(g, 0.025);
  assert.equal(c.owner, 1);
  assert.equal(c.n, 70);
});

test("map 9 eases rival training while keeping the allied Survival challenge", () => {
  const g = stage(9);
  assert.equal(g.objective, "survival");
  assert.equal(g.rule, "supply");
  assert.equal(g.allied, true);
  assert.equal(g.enemies, 2);
  for (const { id } of g.commanders) {
    const ranks = Object.values(g.factions[id].build);
    assert.equal(ranks.reduce((a, b) => a + b), 11);
  }
  step(g, 1);
  assert.equal(g.waves, 1);
  g.time = 8.99;
  step(g, 0.02);
  assert.equal(g.truce.phase, "briefing");
});

test("permanent recruits stay tied to base output during a golden age", () => {
  const g = create();
  g.home.star = true;
  Object.assign(g.factions[1].build, { muster: 6, industry: 3 });
  g.boomUntil = 10;
  const before = rate(g, g.home);
  Object.assign(g.progress.ranks, { recruitment: 5, industry: 5 });
  assert.equal(rate(g, g.home), before + 0.9);
});

test("military training tapers only against matching perks from map 10", () => {
  const prior = stage(8);
  const ranks = prior.progress.ranks;
  Object.assign(ranks, { army: 5, speed: 5, reinforcement: 5 });
  prior.factions[1].build.reserve = 4;
  prior.factions[1].build.march = 2;
  const nine = create(prior);
  const ten = create(nine);
  assert.equal(nine.home.n, 134);
  assert.equal(ten.home.n, 127);
  assert.equal(march(nine, 1), 62 * 1.5);
  assert.equal(march(ten, 1), 62 * 1.4625);
  assert.equal(march(ten, 1, ten.home), 62 * 1.8125);
  upgrade(ten, 1, "reinforcement", 3);
  assert.equal(march(ten, 1, ten.home), 62 * 2.3);
  assert.equal(create(null, { progress: ten.progress }).home.n, 70);
  assert.equal(ranks.army, 5);
});

test("Fortifications keep their full value away from hostile borders", () => {
  const g = stage(11);
  g.progress.ranks.defense = 5;
  upgrade(g, 1, "frontline", 5);
  const neighbors = [...g.home.neighbors.values()];
  for (const c of neighbors) c.owner = 0;
  g.home.capital = 0;
  assert.equal(defenseBonus(g, g.home), 5);
  neighbors[0].owner = 2;
  assert.equal(defenseBonus(g, g.home), 10 + 40 + 2);
});

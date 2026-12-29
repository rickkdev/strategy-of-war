import test from "node:test";
import assert from "node:assert/strict";
import {
  create,
  createMap10Campaign,
  levelUp,
  upgrade,
  outerScale,
  send,
  rate,
  march,
  step,
  defenseBonus,
} from "./game.js";
import {
  newBestRun,
  readBestRun,
  objectiveWarning,
  useAbility,
  checkObjective,
  eventTick,
} from "./campaign.js";

function reach(stage) {
  let g = create();
  while (g.stage < stage) g = create(g);
  return g;
}

test("each campaign board has distinct geography and a unique realm name", () => {
  const names = new Set(),
    layouts = new Set(),
    countries = new Set();
  let g = create();
  while (g.stage <= 20) {
    assert.ok(!names.has(g.realm));
    names.add(g.realm);
    const layout = JSON.stringify(g.lands.map((c) => [c.x, c.y]));
    assert.ok(!layouts.has(layout));
    layouts.add(layout);
    for (const c of g.lands.filter((c) => !c.core)) {
      assert.ok(!countries.has(c.name));
      countries.add(c.name);
    }
    assert.equal(
      new Set(g.lands.filter((c) => c.owner > 1).map((c) => c.owner)).size,
      g.enemies,
    );
    g = create(g);
  }
});

test("map 10 compresses five rivals into one playable region before facing fifteen more", () => {
  const g = reach(10);
  assert.equal(g.enemies, 5);
  for (const c of g.lands) {
    c.owner = 1;
    c.n = 20;
  }
  g.factions[1].xp = 17;
  g.factions[1].build.march = 3;
  const outer = create(g);
  assert.equal(outer.stage, 10);
  assert.equal(outer.enemies, 15);
  assert.equal(outer.lands.length, 32);
  assert.equal(outer.home.name, g.realm.split(" ")[0]);
  assert.equal(outer.home.n, 120);
  assert.equal(rate(outer, outer.home), 6);
  assert.deepEqual(outer.factions[1], g.factions[1]);
  send(outer, outer.home, outer.lands[1], 50);
  assert.equal(outer.units[0].n, 60);
  assert.equal(outer.home.n, 60);
  const next = create(outer);
  assert.equal(next.stage, 11);
  assert.equal(next.cores.length, 0);
});

test("map 15 keeps two independent regions and spent reserves stay spent", () => {
  let g = reach(15);
  for (const [phase, count] of [5, 7, 15].entries()) {
    assert.equal(g.enemies, count);
    assert.equal(g.phase, phase);
    assert.equal(g.lands.filter((c) => c.core).length, phase);
    if (phase === 2) break;
    for (const c of g.lands) {
      c.owner = 1;
      if (!c.core) c.n = 100;
    }
    if (phase === 1) g.home.n = 7;
    g = create(g);
  }
  assert.equal(g.lands.length, 36);
  assert.deepEqual(
    g.cores.map((c) => c.n),
    [7, 140],
  );
  for (const c of g.lands.filter((c) => c.core)) send(g, c, g.lands[3], 100);
  assert.equal(g.units.length, 2);
  assert.equal(create(g).stage, 16);
});

test("first two maps teach conquest before beacon and survival objectives", () => {
  let g = create(null, { officer: 4 });
  for (const objective of [
    "conquest",
    "conquest",
    "hill",
    "survival",
    "conquest",
  ]) {
    assert.equal(g.objective, objective);
    assert.equal(g.factions[1].build.empire, 1);
    if (g.stage === 3) assert.equal(g.rule, "armor");
    if (g.stage === 5) assert.equal(g.rule, "boss");
    g = create(g);
  }
});
test("Freeze and Rally unlock on the first and third new countries", () => {
  const g = create();
  const player = g.factions[1];
  for (const [i, c] of g.lands
    .filter((c) => !c.owner)
    .slice(0, 3)
    .entries()) {
    g.units.push({ owner: 1, n: 100, to: c, x: c.x, y: c.y });
    step(g, 0.02);
    if (player.xp >= player.need) {
      levelUp(player);
      upgrade(g, 1, "muster");
    }
    if (i === 0) assert.ok(useAbility(g, "freeze"));
    assert.equal(useAbility(g, "rally"), i === 2);
  }
});

test("freeze stops hostile marches only and rally respects level and cooldown", () => {
  const g = create(),
    enemy = g.lands.find((c) => c.owner === 2);
  g.time = 1;
  assert.ok(!useAbility(g, "freeze"));
  g.factions[1].level = 3;
  send(g, enemy, g.home, 50);
  send(g, g.home, enemy, 50);
  assert.ok(useAbility(g, "freeze"));
  const weak = g.lands[0];
  weak.owner = 1;
  weak.n = 1;
  assert.ok(useAbility(g, "rally"));
  assert.equal(weak.n, 31);
  assert.ok(!useAbility(g, "rally"));
  step(g, 0.1);
  assert.equal(g.units[0].x, enemy.x);
  assert.notEqual(g.units[1].x, g.home.x);
  g.time = 6;
  step(g, 0.1);
  assert.notEqual(g.units[0].x, enemy.x);
});

test("a contested beacon restarts the sixty second countdown for either side", () => {
  const g = reach(3);
  g.beacon.owner = 1;
  checkObjective(g);
  g.time = 59;
  g.beacon.owner = 2;
  checkObjective(g);
  g.time = 60;
  assert.equal(checkObjective(g), false);
  assert.equal(objectiveWarning(g).city, g.beacon);
  assert.equal(objectiveWarning(g).danger, true);
  assert.match(objectiveWarning(g).title, /59s left/);
  g.time = 119;
  assert.ok(checkObjective(g));
  assert.equal(g.ends, false);
});

test("survival requires one final defense after early conquest", () => {
  const g = reach(4);
  for (const c of g.lands) c.owner = 1;
  step(g, 1);
  assert.equal(g.ends, null);
  assert.equal(g.waves, 1);
  g.home.n = 200;
  while (g.time < 20 && g.ends === null) step(g, 0.1);
  assert.equal(g.ends, true);
  assert.equal(g.units.length, 0);
  const gray = reach(4);
  for (const c of gray.lands) if (c.owner > 1) c.owner = 1;
  gray.waves = 6;
  step(gray, 1);
  assert.ok(gray.sweep);
  while (gray.sweep.remaining.length) step(gray, 1);
  assert.equal(gray.ends, true);
  assert.ok(gray.factions[1].xp > 0);
});

test("only regional maps have a live surrounding war, and the same armies carry into expansion", () => {
  let g = create();
  while (g.stage < 10) {
    assert.equal(g.outer, undefined);
    g = create(g);
  }
  const outer = g.outer;
  assert.equal(outer.outer, undefined);
  g.commanders = [];
  g.time = g.tick = 19;
  step(g, 1);
  const raid = g.units.find((u) => u.raid);
  assert.ok(raid);
  const source = outer.lands.find(
    (c) =>
      c.x === 550 + (raid.from.x - 550) / outerScale &&
      c.y === 325 + (raid.from.y - 325) / outerScale,
  );
  assert.equal(source.owner, raid.owner);
  assert.equal(raid.to, g.home);
  const target = outer.lands.find((c) => !c.owner);
  send(outer, source, target, 50);
  const troop = outer.units[0];
  step(g, 0.1);
  assert.notDeepEqual([troop.x, troop.y], [source.x, source.y]);
  const expanded = create(g);
  assert.equal(expanded.lands, outer.lands);
  assert.equal(expanded.units[0], troop);
  assert.equal(expanded.outer, undefined);
});

test("survival waves launch from visible rivals and the timer still grants victory", () => {
  const g = reach(4);
  g.commanders = [];
  step(g, 1);
  assert.ok(g.lands.includes(g.units[0].from));
  assert.equal(g.units[0].from.owner, g.units[0].owner);
  g.home.n = 10000;
  for (let i = 1; i < 89; i++) step(g, 1);
  assert.equal(g.waves, 6);
  assert.equal(g.sweep, null);
  assert.equal(g.ends, null);
  step(g, 1);
  assert.equal(g.ends, true);
  const lost = reach(4);
  lost.home.owner = 2;
  assert.ok(checkObjective(lost));
  assert.equal(lost.ends, false);
});

test("events rotate through an eruption, a production surge and a rebellion", () => {
  const g = reach(2);
  const land = g.lands.find((c) => !c.owner && c !== g.beacon);
  g.lands = [g.home, land];
  land.owner = 1;
  land.n = 30;
  g.time = g.tick = 30;
  eventTick(g);
  assert.equal(land.n, 20);
  assert.equal(rate(g, land), 0);
  g.time = g.tick = 60;
  eventTick(g);
  assert.equal(rate(g, land), land.rate * 2);
  g.time = g.tick = 90;
  eventTick(g);
  assert.equal(land.owner, 0);
});

test("evolutions speed up conquest, supply neighbors and reinforce after defeat", () => {
  const g = create(),
    f = g.factions[1];
  Object.assign(f.build, {
    bloodlust: 1,
    momentum: 1,
    fortress: 1,
    empire: 1,
    scorched: 1,
    reinforcement: 1,
  });
  f.streak = 2;
  assert.equal(march(g, 1), 62 * 1.2);
  const neighbor = [...g.home.neighbors.values()].find((c) => !c.owner);
  neighbor.owner = 1;
  neighbor.n = 0;
  g.time = g.tick = 30;
  assert.equal(rate(g, g.home), 4 * 1.04);
  assert.ok(defenseBonus(g, g.home) >= 10);
  const before = g.home.n;
  g.commanders = [];
  g.units.push({ owner: 2, x: neighbor.x, y: neighbor.y, to: neighbor, n: 60 });
  step(g, 0.02);
  assert.equal(g.home.n, before + 12);
  assert.equal(f.streak, 0);
  assert.equal(rate(g, neighbor), 0);
});

test("Map 10 shortcut carries the level 17 build and XP through the outer realm into Map 11", () => {
  const g = createMap10Campaign();
  const player = g.factions[1];
  assert.deepEqual(
    [g.stage, g.phase, g.enemies, g.outer.enemies],
    [10, 0, 5, 15],
  );
  assert.deepEqual([player.level, player.xp, player.need], [17, 40, 120]);
  assert.equal(g.home.n, 60 + 16 * player.build.reserve);
  assert.ok(
    player.build.march && player.build.muster && player.build.frontline,
  );
  assert.deepEqual(createMap10Campaign().factions[1].build, player.build);
  const outer = create(g);
  assert.deepEqual(outer.factions[1].build, player.build);
  outer.factions[1].xp += 10;
  const next = create(outer);
  assert.equal(next.stage, 11);
  assert.deepEqual(next.factions[1], outer.factions[1]);
  assert.equal(createMap10Campaign(2).home.n, g.home.n);
});

test("survival warns about the named capital before the first wave and flags incoming attacks", () => {
  assert.equal(objectiveWarning(reach(2)), null);
  const g = reach(4);
  const warning = objectiveWarning(g);
  assert.equal(warning.city, g.home);
  assert.ok(warning.message.includes(g.home.name));
  assert.equal(warning.danger, false);
  step(g, 1);
  assert.equal(objectiveWarning(g).danger, true);
  assert.match(objectiveWarning(g).title, /89s to win/);
  g.home.owner = 2;
  checkObjective(g);
  assert.equal(g.ends, false);
  assert.equal(objectiveWarning(g), null);
});

test("record time stops at map entry and includes all prior regions", () => {
  const first = create();
  assert.deepEqual(newBestRun(first, null), { stage: 1, seconds: 0 });
  first.time = 61.2;
  let g = create(first);
  while (g.stage < 10) g = create(g);
  g.time = 25.5;
  const next = create(structuredClone(g));
  next.time = 42;
  const best = newBestRun(next, null);
  assert.deepEqual(best, { stage: 10, seconds: 61 });
  assert.deepEqual(newBestRun(create(next), best), { stage: 11, seconds: 129 });
});

test("only higher maps or faster arrivals replace a saved best", () => {
  const best = readBestRun('{"stage":3,"seconds":100}');
  assert.equal(newBestRun({ stage: 2, mapArrival: 10 }, best), null);
  assert.equal(newBestRun({ stage: 3, mapArrival: 100 }, best), null);
  assert.equal(newBestRun({ stage: 3, mapArrival: 110 }, best), null);
  assert.deepEqual(newBestRun({ stage: 3, mapArrival: 90 }, best), {
    stage: 3, seconds: 90,
  });
  const legacy = newBestRun({ stage: 4 }, best);
  assert.deepEqual(legacy, { stage: 4, seconds: null });
  assert.equal(newBestRun({ stage: 4, mapArrival: 200 }, legacy).seconds, 200);
  assert.equal(readBestRun('{"stage":4,"seconds":-1}'), null);
  assert.equal(readBestRun("invalid"), null);
});

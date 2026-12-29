import { test } from "node:test";
import assert from "node:assert/strict";
import { create, dispatch, step } from "./game.js";
import { issue, orders, resumeOrders } from "./commands.js";
import { matchup, seedHeroes } from "./heroes.js";

const mage = { id: "m", type: "mage" };
const archer = { id: "a", type: "archer" };
const soldier = { id: "s", type: "soldier" };

function board(...active) {
  const g = create();
  g.rule = "stand";
  g.activeEvolutions = active;
  g.commanders = [];
  for (const c of g.lands) {
    c.heroes = [];
    c.capital = 0;
    c.neighbors.clear();
  }
  return g;
}

function attack(g, c, owner, n, hero) {
  g.units.push({ x: c.x, y: c.y, to: c, owner, hero, n, power: 100 });
  step(g, 0.01);
}

test("queued orders reserve no hero, empty stars stay empty, and a marching hero changes hands exactly once", () => {
  const g = board();
  const star = g.lands[8],
    to = g.lands[4];
  Object.assign(star, { owner: 1, heroes: [archer], n: 20 });
  Object.assign(to, { owner: 2, heroes: [mage], n: 22 });
  orders(g).tactics = true;
  issue(g, [star], to, 100);
  assert.deepEqual(star.heroes, [archer]);
  resumeOrders(g);
  assert.deepEqual(star.heroes, []);
  assert.equal(g.units[0].hero, archer);
  g.units[0].x += 40;
  attack(g, star, 2, 10);
  assert.equal(star.owner, 2);
  assert.deepEqual(star.heroes, []);
  const saved = structuredClone(g);
  seedHeroes(saved);
  assert.deepEqual(saved.lands[8].heroes, []);
  const target = saved.lands[4];
  Object.assign(saved.units[0], { x: target.x, y: target.y });
  step(saved, 0.01);
  assert.equal(target.owner, 1);
  assert.equal(target.n, 2);
  assert.deepEqual(target.heroes, [mage, archer]);
  assert.deepEqual(saved.impacts.at(-1).joined, ["mage"]);
  assert.ok(saved.feats.includes(26) && saved.feats.includes(27));
  attack(saved, target, 2, 100);
  assert.equal(target.owner, 2);
  assert.deepEqual(target.heroes, [mage, archer]);
  assert.equal(saved.units.length, 0);
});

test("lone, counter and even heroes use one lead and failed attacks transfer the attacker", () => {
  const g = board();
  assert.equal(matchup(g, mage, soldier).attack, 20);
  assert.equal(matchup(g, archer, soldier).defense, 20);
  assert.equal(matchup(g, soldier, null).attack, 10);
  assert.equal(matchup(g, mage, mage).attack, 0);
  const c = g.home;
  Object.assign(c, { heroes: [mage, soldier], n: 20 });
  attack(g, c, 2, 22, soldier);
  assert.equal(c.n, 2);
  assert.deepEqual(c.heroes, [mage, soldier, soldier]);
  assert.deepEqual(g.impacts.at(-1).joined, ["soldier"]);
});

test("a hero lost en route returns to the nearest surviving friendly garrison", () => {
  const g = board(),
    c = g.home;
  const to = g.lands[4];
  c.heroes = [soldier];
  dispatch(g, c, to, 5);
  g.units.push({ x: c.x, y: c.y, to, owner: 2, n: 20, hero: mage });
  step(g, 0.01);
  assert.deepEqual(c.heroes, [soldier]);
  assert.equal(g.units.length, 1);
  assert.equal(g.units[0].hero, mage);
});

test("26 Mage Ward cancels the counter only on a fortified star", () => {
  for (const [star, held, expected] of [
    [true, 30, 1],
    [false, 30, 2],
    [true, 29, 2],
  ]) {
    const g = board(26),
      c = g.home;
    Object.assign(c, { star, heldSince: -held, n: 22, heroes: [mage] });
    attack(g, c, 2, 20, archer);
    assert.equal(c.owner, expected);
  }
});

test("27 Extraction rescues one resident on the first loss only", () => {
  const g = board(27),
    c = g.home,
    refuge = g.lands[4],
    next = g.lands[1];
  Object.assign(c, { heroes: [mage, soldier], n: 5 });
  refuge.owner = 1;
  attack(g, c, 2, 100);
  assert.deepEqual(c.heroes, [soldier]);
  assert.deepEqual(refuge.heroes, [mage]);
  next.owner = 1;
  attack(g, refuge, 2, 100);
  assert.deepEqual(next.heroes, []);
  assert.deepEqual(refuge.heroes, [mage]);
});

test("28 Duelist restores actual losses on favorable wins only, capped at ten", () => {
  for (const [enemy, n, result] of [
    [mage, 6, 40],
    [mage, 24, 30],
    [archer, 6, 34],
  ]) {
    const g = board(28),
      c = g.lands[4];
    Object.assign(c, { owner: 2, heroes: [enemy], n });
    attack(g, c, 1, 40, archer);
    assert.equal(c.n, result);
  }
});

test("same board sends Raider after exposed mage, Warden guards, Tactician counters archer", () => {
  const g = create();
  g.rule = "stand";
  const ai = g.commanders[0];
  ai.next = 0;
  g.commanders = [ai];
  const [a, b, source, home] = g.lands;
  for (const c of g.lands) Object.assign(c, { n: 500, heroes: [], capital: 0 });
  Object.assign(source, { star: true, n: 150, heroes: [soldier] });
  Object.assign(a, {
    n: 5,
    owner: 1,
    heroes: [mage],
    x: source.x + 90,
    y: source.y,
  });
  Object.assign(b, {
    n: 25,
    owner: 1,
    heroes: [archer],
    x: source.x - 90,
    y: source.y,
  });
  g.units.push({
    owner: 1,
    n: 5,
    hero: archer,
    to: source,
    x: home.x,
    y: home.y,
  });
  for (const [personality, target] of [
    ["raider", 0],
    ["warden", null],
    ["tactician", 1],
  ]) {
    const run = structuredClone(g);
    run.commanders[0].personality = personality;
    step(run, 0.01);
    assert.equal(
      run.units[1]?.to,
      target === null ? undefined : run.lands[target],
    );
  }
});

test("a double star announces both recruits, even after they march away", () => {
  const g = board();
  const c = g.lands[4];
  Object.assign(c, { owner: 0, heroes: [archer, mage], n: 1 });
  attack(g, c, 1, 25, soldier);
  dispatch(g, c, g.lands.find((land) => land.owner > 1), 10);
  assert.deepEqual(g.impacts.at(-1).joined, ["archer", "mage"]);
});

test("surrender announces only the resident hero, not a returning marcher", () => {
  const g = board();
  const c = g.lands[4];
  c.heroes = [mage];
  g.home.heroes = [archer];
  dispatch(g, g.home, c, 5);
  attack(g, g.lands.find((land) => land.owner > 1), 1, 200);
  assert.ok(g.sweep);
  while (g.sweep.remaining.length) step(g, 1);
  assert.deepEqual(g.impacts.find((event) => event.country === c).joined, ["mage"]);
});

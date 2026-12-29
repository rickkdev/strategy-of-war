import test from "node:test";
import assert from "node:assert/strict";
import { create, dispatch, rate, step } from "./game.js";
import * as evo from "./evolutions.js";

function fixture(id) {
  const g = create();
  g.commanders = [];
  g.activeEvolutions = [id];
  const a = g.home;
  const [b, c] = a.neighbors.values();
  for (const x of g.lands)
    Object.assign(x, { owner: 0, n: 20, capital: 0, heroes: [], star: false });
  Object.assign(a, { owner: 1, capital: 1, n: 50 });
  b.owner = 1;
  c.owner = 2;
  g.time = 40;
  g.tick = 40;
  return { g, a, b, c };
}

function check(id, scenario) {
  test(
    evo.candidates[id - 1].name + " works alone and respects its condition",
    () => {
      for (const yes of [false, true]) {
        const f = fixture(id);
        scenario(f, yes);
        assert.equal(Boolean(f.g.lastTrigger), yes);
      }
    },
  );
}
check(1, ({ g, a }, yes) => {
  evo.defended(g, a, 20, 20, 50, 50);
  g.time += yes ? 3 : 2;
  evo.evolutionTime(g);
  assert.equal(a.n, yes ? 55 : 50);
});
check(2, ({ g, a, b }, yes) => {
  evo.conquered(g, b, yes ? 2 : 0, false, 90, true);
  assert.equal(a.n + b.n, yes ? 82 : 70);
});
check(3, ({ g }, yes) =>
  assert.equal(
    evo.siege(g, { owner: 1, departed: yes ? 35 : 36 }, 30),
    yes ? 15 : 30,
  ),
);
function streak(g, n) {
  for (const c of g.lands.slice(0, n)) {
    c.owner = 1;
    evo.conquered(g, c, 2, false, 12, true);
  }
}
check(4, ({ g, c }, yes) => {
  streak(g, yes ? 3 : 2);
  assert.equal(evo.speedFactor(g, { owner: 1, to: c }), yes ? 2 : 1);
});
check(5, ({ g, a, b, c }, yes) => {
  evo.beforeCombat(g, { owner: 1, from: a }, c);
  assert.equal(
    evo.beforeCombat(g, { owner: 1, from: yes ? b : a }, c),
    yes ? 125 : 100,
  );
  assert.equal(evo.beforeCombat(g, { owner: 1, from: a }, c), 100);
});
check(6, ({ g, b, c }, yes) => {
  evo.conquered(g, b, 2, false, 1, true);
  g.time += yes ? 5 : 6;
  dispatch(g, b, c, 2);
  dispatch(g, b, c, 2);
  assert.equal(b.n, yes ? 22 : 16);
});
check(7, ({ g, a, b }, yes) => {
  b.owner = 0;
  const u = { owner: 1, x: a.x + (yes ? 0 : 200), y: a.y };
  evo.intercept(g, u, 40);
  evo.intercept(g, u, 40);
  assert.equal(a.n, yes ? 60 : 50);
});
check(8, ({ g, a, b }, yes) => {
  evo.guard(g, a, yes ? 51 : 50, 50);
  assert.equal(a.n, yes ? 60 : 50);
  assert.equal(b.n, yes ? 10 : 20);
});
check(9, ({ g, a }, yes) => {
  a.capital = Number(yes);
  evo.guard(g, a, 60, 50);
  evo.guard(g, a, 80, 75);
  assert.equal(a.n, yes ? 75 : 50);
});
check(10, ({ g, b }, yes) => {
  b.heldSince = g.time;
  evo.conquered(g, b, 2, false, 12, yes);
  assert.equal(b.heldSince, yes ? 25 : 40);
});
function lose(g, b) {
  b.owner = 2;
  evo.conquered(g, b, 1, false, 10, false);
}
check(11, ({ g, b }, yes) => {
  lose(g, b);
  g.time += yes ? 7 : 9;
  assert.equal(evo.speedFactor(g, { owner: 1, to: b }), yes ? 3 : 1);
});
check(12, ({ g, a }, yes) => {
  if (yes) g.units.push({ owner: 2, to: a, n: 20 });
  for (let i = 0; i < 2; i++) evo.reinforceArrival(g, { owner: 1, n: 20 }, a);
  assert.equal(a.n, yes ? 58 : 50);
});
check(13, ({ g, a }, yes) => {
  g.tick = 42;
  if (yes) g.units.push({ owner: 2, to: a, n: 30 });
  evo.pulse(g, dispatch);
  assert.equal(a.n, yes ? 52 : 50);
});
check(14, ({ g, a, b }, yes) => {
  b.star = yes;
  lose(g, b);
  assert.equal(a.n, yes ? 60 : 50);
});
check(15, ({ g, a, b }, yes) => {
  lose(g, b);
  if (!yes) g.time += 6;
  dispatch(g, b, a, 4);
  assert.equal(evo.speedFactor(g, g.units[0]), yes ? 0.5 : 1);
});
check(16, ({ g, b, c }, yes) => {
  if (yes) lose(g, b);
  const target = yes ? b : c;
  for (let i = 0; i < 2; i++) evo.beforeCombat(g, { owner: 1 }, target);
  assert.equal(target.n, yes ? 12 : 20);
});
check(17, ({ g, a, b }, yes) => {
  b.n = 4;
  lose(g, b);
  g.time += yes ? 5 : 4;
  evo.evolutionTime(g);
  assert.equal(a.n, yes ? 53 : 50);
  assert.equal(b.n, yes ? 1 : 4);
});
check(18, ({ g, b }, yes) => {
  b.star = yes;
  evo.coinBonus(g);
  assert.equal(b.n, yes ? 24 : 20);
});
check(19, ({ g, b, c }, yes) => {
  b.star = yes;
  evo.pulse(g, dispatch);
  dispatch(g, b, c, 10);
  dispatch(g, b, c, 5);
  assert.deepEqual(
    g.units.map((u) => u.n),
    [yes ? 15 : 10, 5],
  );
});
check(20, ({ g, a, b, c }, yes) => {
  b.star = true;
  b.n = yes ? 20 : 19;
  c.owner = 0;
  const foe = [...a.neighbors.values()].find(
    (n) => n !== b && ![...b.neighbors.values()].includes(n),
  );
  foe.owner = 2;
  g.tick = 48;
  evo.pulse(g, dispatch);
  assert.equal(b.n, yes ? 15 : 19);
  assert.equal(g.units.length, Number(yes));
  if (yes) assert.equal(g.units[0].to, a);
});
check(21, ({ g, b }, yes) => {
  b.star = true;
  const base = rate(g, b);
  evo.conquered(g, b, 2, false, 10, yes);
  assert.equal(rate(g, b), yes ? 2 * base : base);
  g.time += 8;
  assert.equal(rate(g, b), base);
});
check(22, ({ g, a, b }, yes) => {
  if (!yes) g.tick++;
  evo.pulse(g, dispatch);
  assert.equal(a.n + b.n, yes ? 72 : 70);
});
check(23, ({ g, a }, yes) => {
  a.n = yes ? 9 : 10;
  evo.pulse(g, dispatch);
  assert.equal(a.n, yes ? 12 : 10);
});
check(24, ({ g, a, b, c }, yes) => {
  for (let i = 0; i < 3; i++) dispatch(g, a, yes ? c : b, 5);
  assert.equal(a.n, yes ? 51 : 35);
});
check(25, ({ g, b, c }, yes) => {
  b.star = true;
  evo.conquered(g, b, 2, false, 10, true);
  const u = {
    from: b,
    to: c,
    owner: 1,
    hero: yes ? { type: "mage" } : null,
    n: 5,
  };
  evo.depart(g, u);
  assert.equal(u.n, yes ? 15 : 5);
});
check(29, ({ g, a }, yes) => {
  evo.eventOutcome(g, false, yes ? 200 : 4);
  assert.equal(a.n, yes ? 80 : 50);
});
check(30, ({ g }, yes) => {
  g.factions[1].level = yes ? 3 : 2;
  g.cooldown.rally = 55;
  streak(g, 5);
  assert.equal(g.cooldown.rally, yes ? 0 : 55);
});

test("five real conquests award each bonus once and exclude retakes, expiry and surrender", () => {
  const { g, a } = fixture(4);
  const targets = g.lands.filter((c) => c.owner === 0).slice(0, 5);
  for (const to of targets) {
    to.n = 1;
    g.units.push({ owner: 1, from: a, to, x: to.x, y: to.y, n: 10 });
  }
  step(g, 0.01);
  assert.deepEqual(
    targets.map((c) => c.n),
    [9, 9, 14, 9, 19],
  );
  assert.equal(g.combo.count, 5);
  evo.conquered(g, targets[0], 2, false, 10, false);
  assert.equal(g.combo.count, 5);
  g.time += 8.1;
  step(g, 0.01);
  assert.equal(g.combo.count, 0);
  assert.equal(g.combo.best, 5);
  g.sweep = { remaining: [g.lands[8]], delay: 0, from: a, xp: 0 };
  step(g, 0.01);
  assert.equal(g.combo.count, 0);
});

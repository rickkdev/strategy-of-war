import test from "node:test";
import assert from "node:assert/strict";
import {
  create,
  send,
  step,
  defenseStrength,
  rate,
  attackStrength,
} from "./game.js";
import { mapRule, attackPercent } from "./handicaps.js";

function scenario(rule) {
  const g = create();
  g.rule = rule;
  g.commanders = [];
  return g;
}
function attack(g, n) {
  const c = g.lands[2];
  g.units.push({ owner: 1, x: c.x, y: c.y, n, to: c });
  step(g, 0.025);
}
function advance(g, seconds) {
  for (let i = 0; i < seconds * 40; i++) step(g, 0.025);
}
test("all seven handicaps appear before a repeat and bosses recur every fifth map", () => {
  assert.equal(
    new Set(Array.from({ length: 7 }, (_, i) => mapRule(i + 1))).size,
    7,
  );
  for (let i = 1; i <= 50; i++)
    assert.equal(mapRule(i) === "boss", i % 5 === 0);
});
test("supply distance starts at nearest held border, and friendly orders remain intact", () => {
  const g = scenario("supply"),
    home = g.lands[3],
    far = g.lands[2];
  assert.equal(attackPercent(g, 1, far), 70);
  assert.equal(attackStrength(100, 70), 70);
  g.lands[4].owner = 1;
  assert.equal(attackPercent(g, 1, far), 85);
  g.lands[5].owner = 1;
  assert.equal(attackPercent(g, 1, far), 100);
  send(g, home, g.lands[5], 50);
  assert.equal(g.units[0].power, 100);
});
test("support helps win without manufacturing extra occupying troops", () => {
  const g = scenario("support"),
    home = g.lands[3],
    c = g.lands[4];
  home.n = 10;
  c.n = 10;
  send(g, home, c, 100);
  const u = g.units[0];
  assert.equal(u.power, 110);
  u.x = c.x;
  u.y = c.y;
  step(g, 0.025);
  assert.equal(c.owner, 1);
  assert.equal(c.n, 1);
});
test("hostile bordering countries strip capital armor", () => {
  const g = scenario("armor"),
    c = g.lands[2];
  assert.equal(defenseStrength(g, c), 120);
  g.lands[1].owner = 1;
  assert.equal(defenseStrength(g, c), 105);
});
test("protection delays the attack until 20 seconds, then the capital can fall", () => {
  const g = scenario("shield"),
    c = g.lands[2];
  attack(g, 140);
  advance(g, 19);
  assert.equal(c.owner, 2);
  advance(g, 1);
  assert.equal(c.owner, 1);
});
test("reinforcements enter during a three second siege", () => {
  const g = scenario("siege"),
    c = g.lands[2];
  attack(g, 80);
  advance(g, 1);
  assert.equal(c.owner, 2);
  g.units.push({ owner: 2, x: c.x, y: c.y, n: 30, to: c });
  advance(g, 1);
  assert.equal(c.n, 96);
  advance(g, 1.1);
  assert.equal(c.owner, 2);
  assert.equal(c.n, 19);
});
test("boss preview includes reserves and they fire only once", () => {
  const g = scenario("boss"),
    c = g.lands[2];
  assert.equal(defenseStrength(g, c), 120);
  attack(g, 30);
  assert.equal(c.n, 60);
  assert.equal(defenseStrength(g, c), 90);
  attack(g, 91);
  assert.equal(c.owner, 1);
  assert.equal(c.n, 1);
  assert.equal(defenseStrength(g, c), 1);
});
test("last stand ends immediately on expansion", () => {
  const g = scenario("stand"),
    c = g.lands[2];
  assert.equal(rate(g, c), 6);
  g.lands[4].owner = 2;
  assert.equal(rate(g, c), 3);
});
test("supply losses do not feed a defending army's Bloodlust", () => {
  const g = scenario("supply"),
    home = g.lands[3],
    far = g.lands[2];
  home.n = 100;
  far.n = 90;
  g.factions[2].build.bloodlust = 1;
  send(g, home, far, 100);
  const u = g.units[0];
  u.x = far.x;
  u.y = far.y;
  step(g, 0.025);
  assert.equal(far.n, 27);
});

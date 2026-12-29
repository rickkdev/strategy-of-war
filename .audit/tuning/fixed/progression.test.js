import test from "node:test";
import assert from "node:assert/strict";
import {
  create,
  rate,
  march,
  defenseBonus,
  step,
  send,
  rollRewards,
} from "./game.js";
import { useAbility } from "./campaign.js";
import {
  profile,
  purchase,
  refundTraining,
  previewRanks,
} from "./progression.js";
import { clearMap, collectCoin, earn, tickCoins } from "./coins.js";

test("permanent purchases survive a reload and military refunds leave commands intact", () => {
  const p = profile();
  p.coins = 185;
  assert.equal(purchase(p, "box"), false);
  for (const key of ["command", "box", "speed", "speed"])
    assert.equal(purchase(p, key), true);
  assert.equal(purchase(p, "speed"), false);
  const restored = profile(JSON.stringify(p));
  assert.equal(restored.ranks.speed, 2);
  refundTraining(restored);
  refundTraining(restored);
  assert.equal(restored.coins, 60);
  assert.equal(restored.ranks.box, 1);
  assert.equal(purchase(restored, "command"), false);
});

test("debug previews unlock requirements and disable dependent upgrades without spending", () => {
  const saved = profile();
  const on = previewRanks(saved.ranks, "advance", true);
  assert.equal(on.quartermaster, 1);
  assert.equal(on.routes, 1);
  assert.equal(on.advance, 1);
  assert.equal(saved.ranks.quartermaster, 0);
  assert.equal(previewRanks(on, "quartermaster", false).advance, 0);
});

test("map rewards scale, first-win bonuses pay once and regional phases do not pay twice", () => {
  const g = create();
  g.ends = true;
  clearMap(g, 0);
  clearMap(g, 0);
  assert.equal(g.progress.coins, 75);
  const next = create(g);
  next.ends = true;
  clearMap(next, 2);
  assert.equal(next.progress.coins, 105);
  assert.equal(next.income.maps, 2);
  next.stage = 10;
  next.regions = 1;
  clearMap(next, 2);
  assert.equal(next.progress.coins, 105);
  next.phase = 1;
  next.rule = "boss";
  clearMap(next, 9);
  assert.equal(next.progress.coins, 275);
});

test("only player marches crossing live caches get paid and each cache pays once", () => {
  const g = create();
  g.coin = { x: 100, y: 100, value: 15, expires: 5 };
  const u = { x: 200, y: 100, owner: 2, n: 3 };
  collectCoin(g, u, 0, 100);
  u.owner = 1;
  collectCoin(g, { ...u, y: 130 }, 0, 130);
  assert.equal(g.progress.coins, 0);
  collectCoin(g, u, 0, 100);
  collectCoin(g, u, 0, 100);
  assert.equal(g.progress.coins, 15);
  g.coin = { x: 100, y: 100, value: 5, expires: 5 };
  g.time = 5;
  tickCoins(g);
  assert.equal(g.coin, null);
  assert.equal(g.income.pickups, 15);
});

test("spoils credit fractions across awards and practice never adds currency", () => {
  const g = create();
  g.progress.ranks.spoils = 1;
  for (let i = 0; i < 20; i++) earn(g, "captures", 1);
  assert.equal(g.progress.coins, 21);
  g.practice = true;
  earn(g, "pickups", 10);
  assert.equal(g.progress.coins, 21);
});

test("military upgrades affect the player's production, movement, defense and abilities only", () => {
  const p = profile();
  Object.assign(p.ranks, {
    recruitment: 5,
    army: 2,
    defense: 2,
    industry: 3,
    speed: 5,
    reinforcement: 1,
    cooldown: 5,
  });
  const g = create(null, { progress: p });
  const home = g.home,
    enemy = g.lands.find((c) => c.owner === 2);
  assert.equal(home.n, 70);
  home.star = true;
  assert.ok(Math.abs(rate(g, home) - 3.72) < 1e-8);
  assert.equal(rate(g, enemy), 3);
  assert.equal(march(g, 1, home), 62 * 1.22);
  assert.equal(march(g, 2, enemy), 62);
  assert.equal(defenseBonus(g, home), 4);
  g.time = 1;
  g.factions[1].level = 2;
  useAbility(g, "freeze");
  assert.equal(g.cooldown.freeze, 1 + 36 * 0.85);
});

test("academies bank fractional XP and recaptures cannot generate coins", () => {
  const g = create();
  g.progress.ranks.academy = 1;
  for (const i of [4, 7, 4]) {
    const c = g.lands[i];
    c.owner = 0;
    c.n = 0;
    send(g, g.home, c, 10);
    Object.assign(g.units.at(-1), { x: c.x, y: c.y });
    step(g, 0.01);
  }
  assert.equal(g.factions[1].xp, 21);
  assert.equal(g.progress.coins, 2);
});

test("Fortune chooses the stronger rarity and keeps the selected reel stop", () => {
  const g = create();
  const draws = [0, 0, 0, 0.35, 0];
  const [offer] = rollRewards(g.factions[1], () => draws.shift() ?? 0, 1);
  assert.equal(offer.rank, 3);
  assert.equal(offer.table[offer.baseStop], 3);
});

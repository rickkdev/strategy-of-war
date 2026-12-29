import { serialize } from "node:v8";
import test from "node:test";
import assert from "node:assert/strict";
import { raceGame, raceOffers, raceRanks } from "./rules.js";
import { limits, rollRewards, step } from "../game.js";
import { previewRanks, purchases } from "../progression.js";
import { takeReward, timestep, progressAction } from "../gameplay.js";
import { makePlayer } from "../simulator/player.js";
import { stream } from "../simulator/run.js";
import { claimLegendary } from "../truce.js";
import { eventTick } from "../campaign.js";

test("room ranks resolve dependencies after sampling and enforce caps", () => {
  const ranks = raceRanks("custom", { box: 1, priority: 1 });
  assert.equal(ranks.command, 1);
  assert.equal(ranks.quartermaster, 1);
  assert.equal(previewRanks(ranks, "command", false).box, 0);
  assert.equal(previewRanks(ranks, "quartermaster", false).priority, 0);
  const all = raceRanks("all");
  for (const [k, v] of Object.entries(purchases))
    assert.equal(all[k], v.prices.length);
  assert.deepEqual(
    raceRanks("random", {}, () => 0.999),
    all,
  );
  assert.deepEqual(
    raceRanks("random", {}, () => 0),
    raceRanks("custom"),
  );
  let n = 0;
  assert.equal(raceRanks("random", {}, () => (++n === 2 ? 0.9 : 0)).command, 1);
  for (const ranks of [
    { army: 6 },
    { army: -1 },
    { army: 1.5 },
    { wallet: 1 },
    null,
  ])
    assert.throws(() => raceRanks("custom", ranks));
  assert.throws(() => raceRanks("other"));
});

test("seed 123 needs both a common draw and a common pool", () => {
  const a = raceGame({ seed: 123 });
  const b = raceGame({ seed: 123 });
  const f = a.factions[1];
  const keys = (random) => rollRewards(f, random).map((o) => o.key);
  assert.deepEqual(keys(stream(123)), ["frontline", "reinforcement", "empire"]);
  f.build.frontline = limits.frontline;
  const shifted = stream(123);
  shifted();
  assert.deepEqual(keys(shifted), ["fortress", "empire", "industry"]);
  assert.deepEqual(keys(stream(123)), ["rally", "scorched", "empire"]);
  Object.assign(f.build, limits);
  f.need = 120;
  const offers = raceOffers(a, 4);
  assert.deepEqual(offers, raceOffers(b, 4));
  assert.notDeepEqual(offers, raceOffers(b, 4, 1));
  assert.deepEqual(offers, raceOffers(a, 4));
  takeReward(a, offers[0].key, offers[0].rank);
  assert.equal(f.until.drill, offers[0].rank * 10);
});

test("race settings stay locked and extra turns cannot shift the next map or incident", () => {
  const config = { seed: 12, ranks: { army: 2 }, roundId: "r1" };
  const a = raceGame(config),
    b = raceGame(config);
  for (let i = 0; i < 400; i++) step(a, timestep);
  assert.ok(a.commanders[0].turn);
  config.ranks.army = 5;
  assert.equal(a.race.ranks.army, 2);
  assert.ok(Object.isFrozen(a.race));
  assert.ok(Object.isFrozen(a.race.ranks));
  a.progress.coins = 30;
  assert.equal(b.progress.coins, 0);
  const left = raceGame(config, a),
    right = raceGame(config, b);
  assert.equal(left.race, a.race);
  for (const game of [left, right]) {
    game.tick = 30;
    eventTick(game);
  }
  assert.deepEqual(serialize(left.lands), serialize(right.lands));
  assert.equal(left.notice, right.notice);
});

function play(build, skipReveals = false) {
  const config = { seed: 1, ranks: raceRanks("all") };
  const bot = makePlayer({ skill: "expert", build }, stream(72));
  const maps = [],
    offers = [],
    events = [],
    picks = [];
  let game = raceGame(config);
  for (let frame = 0; frame < 100000; frame++) {
    if (!game.time)
      maps.push([
        game.stage,
        game.phase,
        game.lands.map((c) => [c.name, c.x, c.y]),
      ]);
    bot.act(game, frame * timestep);
    step(game, timestep);
    game.impacts.length = 0;
    if (game.truce?.phase === "result") {
      const t = game.truce;
      events.push([game.stage, t.type]);
      if (t.chest && t.winner === 1) claimLegendary(game, t.chest[0]);
      game.truce = null;
    }
    if (game.ends === false) break;
    if (game.truce || (game.sweep && !game.ends)) continue;
    while (progressAction(game) === "reward") {
      const cards = raceOffers(game, offers.length);
      if (!skipReveals)
        assert.deepEqual(raceOffers(game, offers.length), cards);
      offers.push(cards.map(({ key, rank }) => [key, rank]));
      const { key, rank } = bot.choose(cards, game);
      picks.push(key);
      takeReward(game, key, rank);
    }
    if (game.ends) {
      if (game.stage === 10 && game.phase === 1)
        return { maps, offers, events, picks, state: serialize(game), frame };
      game = raceGame(config, game);
    }
  }
  assert.fail("Stopped on map " + game.stage + " phase " + game.phase);
}

test("independent simulator strategies see matching offers, truces and regions", () => {
  const a = play("offensive"),
    b = play("defensive");
  assert.notDeepEqual(a.picks, b.picks);
  assert.deepEqual(a.maps, b.maps);
  assert.equal(a.events.length, 3);
  assert.deepEqual(a.events, b.events);
  const count = Math.min(a.offers.length, b.offers.length);
  assert.ok(count >= 5);
  assert.deepEqual(a.offers.slice(0, count), b.offers.slice(0, count));
  assert.deepEqual(a, play("offensive", true));
});

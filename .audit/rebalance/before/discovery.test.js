import test from "node:test";
import assert from "node:assert/strict";
import { create, dispatch, step, upgrade, rollRewards } from "./game.js";
import { beginDiscovery, recordFeats, campaignOffers } from "./discovery.js";
import { profile } from "./progression.js";
import { candidates } from "./evolutions.js";
import { startTruce, beginTruce } from "./truce.js";

test("losing a battle preserves the free discovery once, for later runs only", () => {
  const g = create();
  g.commanders = [];
  beginDiscovery(g, [24]);
  const c = g.lands.find((c) => !c.owner);
  dispatch(g, g.home, c, 40);
  Object.assign(g.units[0], { x: c.x, y: c.y });
  step(g, 0.01);
  const coins = g.progress.coins;
  assert.ok(recordFeats(g));
  assert.deepEqual(g.discovery.found, [24]);
  const saved = structuredClone(g);
  assert.equal(recordFeats(saved), false);
  assert.deepEqual(saved.progress.recipes, [24]);
  upgrade(saved, 1, "reserve");
  upgrade(saved, 1, "march");
  assert.ok(!campaignOffers(saved).some((o) => o.evolution));
  const foe = saved.lands.find((c) => c.owner === 2);
  for (const to of saved.lands.filter((c) => c.owner === 1)) {
    to.capital = 0;
    saved.units.push({ owner: 2, n: 500, from: foe, to, x: to.x, y: to.y });
  }
  step(saved, 0.01);
  assert.equal(saved.ends, false);
  assert.equal(saved.progress.coins, coins);
  const next = create(null, {
    progress: profile(JSON.stringify(saved.progress)),
  });
  beginDiscovery(next, [24]);
  upgrade(next, 1, "reserve");
  assert.ok(!campaignOffers(next).some((o) => o.evolution));
  upgrade(next, 1, "march");
  assert.equal(campaignOffers(next)[2].evolution, 24);
  assert.equal(next.progress.coins, coins);
});
test("default pool excludes every prototype, including on legacy profiles", () => {
  const g = create(null, { progress: profile('{"coins":75}') });
  beginDiscovery(g);
  g.feats = candidates.map((c) => c.id);
  assert.equal(recordFeats(g), false);
  assert.deepEqual(g.discovery.found, []);
  assert.equal(g.progress.coins, 75);
  assert.deepEqual(
    campaignOffers(g, () => 0.4),
    rollRewards(g.factions[1], () => 0.4),
  );
});
test("eligible alternatives rotate across maps without rerolling normal ranks or repeating a pick", () => {
  const g = create();
  g.progress.recipes = [1, 2, 24];
  beginDiscovery(g, [1, 2, 24]);
  for (const key of ["bloodlust", "reinforcement", "rally", "reserve", "march"])
    upgrade(g, 1, key);
  const random = () => 0.1;
  const offers = campaignOffers(g, random);
  assert.deepEqual(
    offers.slice(0, 2),
    rollRewards(g.factions[1], random).slice(0, 2),
  );
  assert.equal(offers[2].evolution, 1);
  g.activeEvolutions.push(1);
  const next = create(g);
  assert.deepEqual(
    [1, 2, 3, 4].map(() => campaignOffers(next, random)[2].evolution),
    [2, 24, 2, 24],
  );
});
test("a full truce freezes the conquest window and Survival clock", () => {
  const g = create();
  g.time = g.tick = 81;
  g.objective = "survival";
  g.combo = { count: 4, last: 75, best: 4 };
  startTruce(g, "crownwatch");
  beginTruce(g, true);
  step(g, 40);
  assert.equal(g.combo.count, 4);
  assert.equal(g.time, 81);
  assert.equal(g.ends, null);
  g.truce = null;
  step(g, 0.01);
  assert.equal(g.combo.count, 4);
  g.time += 2;
  step(g, 0.01);
  assert.equal(g.combo.count, 0);
});

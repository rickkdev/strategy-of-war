import test from "node:test";
import assert from "node:assert/strict";
import {
  create,
  send,
  step,
  upgrade,
  levelUp,
  defenseStrength,
  march,
  rollRewards,
} from "./game.js";

test("sending a percentage leaves defenders and recruitment continues", () => {
  const g = create(),
    home = g.lands[3];
  send(g, home, g.lands[4], 30);
  assert.equal(home.n, 42);
  assert.equal(g.units[0].n, 18);
  step(g, 1);
  assert.equal(home.n, 45);
  assert.equal(g.lands[4].n, 12);
});
test("arrivals require a survivor to change ownership", () => {
  for (const [n, owner, left] of [
    [0, 1, 30],
    [12, 1, 18],
    [30, 2, 0],
    [40, 2, 10],
  ]) {
    const g = create(),
      home = g.lands[3],
      enemy = g.lands[2];
    Object.assign(enemy, { x: home.x + 10, y: home.y, n });
    send(g, home, enemy, 50);
    step(g, 0.2);
    assert.equal(g.impacts.length, 1);
    assert.equal(g.impacts[0].taken, owner === 1);
    assert.equal(g.impacts[0].previous, 2);
    assert.equal(g.impacts[0].remaining, owner === 1 ? 0 : left);
    assert.equal(enemy.owner, owner);
    assert.equal(enemy.n, left);
  }
});
test("simultaneous crossings cancel troops and the survivors reinforce", () => {
  const g = create(),
    [a, b, c, d] = g.lands;
  Object.assign(a, { x: 0, y: 50, n: 30, owner: 1 });
  Object.assign(b, { x: 100, y: 50, n: 5, owner: 1 });
  Object.assign(c, { x: 50, y: 0, n: 20, owner: 2 });
  Object.assign(d, { x: 50, y: 100, owner: 2 });
  send(g, a, b, 100);
  send(g, c, d, 100);
  for (let i = 0; i < 32; i++) step(g, 0.025);
  assert.equal(g.units.length, 1);
  assert.equal(g.units[0].n, 10);
  assert.equal(g.hits[0].survivor, g.units[0]);
  assert.equal(g.hits[0].loss, 20);
  for (let i = 0; i < 36; i++) step(g, 0.025);
  assert.equal(b.n, 17);
  assert.equal(g.impacts.length, 0);
});
test("the last army can reclaim a country after losing its base", () => {
  const g = create(),
    home = g.lands[3],
    target = g.lands[4];
  send(g, home, target, 100);
  home.owner = 2;
  step(g, 0.1);
  assert.equal(g.ends, null);
  for (let i = 0; i < 170; i++) step(g, 0.025);
  assert.equal(target.owner, 1);
});
test("NPCs combine forces against a stronger last defender", () => {
  const g = create();
  for (const c of g.lands) {
    c.owner = 2;
    c.n = 45;
  }
  g.lands[3].owner = 1;
  g.lands[3].n = 100;
  while (g.tick < 8) step(g, 0.025);
  assert.equal(g.units.length, 0);
  while (g.tick < 9) step(g, 0.025);
  assert.equal(g.units.length, 1);
  assert.ok(g.commanders[0].pending.length > 0);
  for (let i = 0; i < 70; i++) step(g, 0.025);
  assert.ok(g.units.length > 1);
  assert.ok(g.units.every((u) => u.to === g.lands[3]));
  for (let i = 0; i < 1200; i++) step(g, 0.025);
  assert.equal(g.ends, false);
});
test("first captures grant XP only once per country per map", () => {
  const g = create(),
    c = g.lands[4];
  for (let i = 0; i < 2; i++) {
    c.owner = 0;
    c.n = 0;
    g.units.push({ owner: 1, n: 5, to: c, x: c.x, y: c.y });
    step(g, 0.02);
    assert.equal(g.factions[1].xp, 10);
  }
});
test("frontline defense follows hostile land borders and stays behind on deployment", () => {
  const g = create(),
    home = g.lands[3],
    neighbor = g.lands[4];
  home.n = 50;
  assert.equal(defenseStrength(g, home), 50);
  neighbor.owner = 2;
  assert.equal(defenseStrength(g, home), 55);
  upgrade(g, 1, "frontline");
  assert.equal(defenseStrength(g, home), 59);
  send(g, home, neighbor, 100);
  assert.equal(g.units[0].n, 50);
  home.n = 50;
  neighbor.owner = 1;
  assert.equal(defenseStrength(g, home), 50);
});
test("a frontline tie holds the country, one extra attacker captures it", () => {
  for (const [attack, owner, left] of [
    [1, 1, 49],
    [54, 1, 1],
    [55, 1, 0],
    [56, 2, 1],
  ]) {
    const g = create(),
      c = g.lands[3];
    c.n = 50;
    g.lands[4].owner = 2;
    g.units.push({ owner: 2, n: attack, x: c.x, y: c.y, to: c });
    step(g, 0.02);
    assert.equal(c.owner, owner);
    assert.equal(c.n, left);
  }
});
test("campaign keeps perks, changes maps and allies do not fight", () => {
  const first = create();
  upgrade(first, 1, "march");
  const second = create(first),
    third = create(second),
    g = create(create(third));
  assert.equal(second.enemies, 2);
  assert.equal(second.allied, false);
  assert.equal(third.allied, false);
  assert.equal(third.enemies, 2);
  assert.equal(g.allied, true);
  assert.equal(march(g, 1), 62 * 1.2);

  assert.notDeepEqual(
    third.lands.map((c) => [c.x, c.y]),
    first.lands.map((c) => [c.x, c.y]),
  );
  const c = g.lands.find((c) => c.owner === 2),
    before = c.n;
  g.units.push(
    ...[2, 3].map((owner) => ({ owner, n: 9, x: c.x, y: c.y, to: c })),
  );
  step(g, 0.02);
  assert.equal(c.owner, 2);
  assert.equal(c.n, before + 18);
});
test("reward tiers grant multiple ranks but only one level", () => {
  const game = create(),
    f = game.factions[1];
  for (const [roll, rank] of [
    [0, 1],
    [0.5, 2],
    [0.95, 3],
    [0.35, 3],
  ]) {
    const rewards = rollRewards(f, () => roll);
    assert.equal(new Set(rewards.map((r) => r.key)).size, 3);
    assert.ok(rewards.every((r) => r.rank === rank));
  }
  upgrade(game, 1, "frontline", 4);
  assert.equal(f.build.frontline, 4);
  assert.equal(f.level, 2);
  assert.equal(create(game).factions[1].build.frontline, 4);
});
test("longer levels pay out stronger rewards without boosting rivals", () => {
  function rankCounts(f) {
    const counts = [0, 0, 0, 0, 0];
    for (let base = 0; base < 10; base++)
      for (let bonus = 0; bonus < 4; bonus++) {
        const draws = [0, base / 10, bonus / 4];
        const [reward] = rollRewards(f, () => draws.shift() ?? 0);
        counts[reward.rank]++;
      }
    return counts;
  }
  const game = create();
  const player = game.factions[1];
  assert.deepEqual(rankCounts(player), [0, 20, 12, 6, 2]);
  player.xp = 280;
  while (player.xp >= player.need) {
    levelUp(player);
    upgrade(game, 1, "muster");
  }
  assert.equal(player.need, 80);
  assert.deepEqual(rankCounts(player), [0, 8, 16, 12, 4]);
  assert.deepEqual(rankCounts(game.factions[2]), [0, 20, 12, 6, 2]);
});
test("NPCs earn perks from map four and start with perks from map five", () => {
  let g;
  for (let stage = 1; stage <= 5; stage++) {
    g = create(g);
    for (let id = 2; id <= g.enemies + 1; id++) {
      const f = g.factions[id];
      assert.equal(f.level, stage === 5 ? 6 : 1);
      const targets = g.lands.filter((c) => !c.owner).slice(0, 2);
      for (const c of targets)
        g.units.push({ owner: id, x: c.x, y: c.y, n: 100, to: c });
      step(g, 0.02);
      assert.ok(targets.every((c) => c.owner === id));
      assert.equal(f.level, stage < 4 ? 1 : stage === 4 ? 2 : 7);
    }
  }
});

function arrive(g, owner, c, n) {
  g.units.push({ owner, to: c, x: c.x, y: c.y, n });
  step(g, 0.02);
}
test("Bloodlust recruits from actual casualties and cannot revive a wiped army", () => {
  const g = create(),
    c = g.lands[4];
  upgrade(g, 1, "bloodlust", 2);
  c.n = 20;
  arrive(g, 1, c, 30);
  assert.equal(c.n, 14);
  arrive(g, 2, c, 10);
  assert.equal(c.n, 6);
  arrive(g, 2, c, 6);
  assert.equal(c.n, 0);
});
test("Fortress stacks with frontline defense only after 30 seconds of ownership", () => {
  const g = create(),
    c = g.lands[3];
  g.lands[4].owner = 2;
  upgrade(g, 1, "fortress");
  g.lands[7].owner = 1;
  g.time = 29.99;
  assert.equal(defenseStrength(g, c), 66);
  g.time = 30;
  assert.equal(defenseStrength(g, c), 72);
  arrive(g, 2, c, 80);
  arrive(g, 1, c, 80);
  assert.equal(defenseStrength(g, c, 60), 66);
});
test("Momentum ends on loss, while Reinforcement depends on the destination", () => {
  const g = create(),
    c = g.lands[4];
  upgrade(g, 1, "momentum", 2);
  upgrade(g, 1, "reinforcement");
  assert.equal(march(g, 1, c), 62);
  arrive(g, 1, c, 20);
  assert.equal(march(g, 1, c), 62 * 1.35);
  assert.equal(march(g, 1, g.lands[2]), 62 * 1.1);
  assert.equal(create(g).factions[1].streak, 0);
  arrive(g, 2, c, 40);
  assert.equal(march(g, 1, c), 62);
});
test("Empire accrues fractional production and Scorched Earth temporarily stops it", () => {
  const g = create(),
    c = g.lands[4];
  upgrade(g, 1, "empire", 3);
  upgrade(g, 1, "scorched");
  arrive(g, 1, c, 22);
  for (let i = 0; i < 120; i++) step(g, 0.025);
  assert.equal(c.n, 16);
  arrive(g, 2, c, 30);
  assert.equal(c.n, 14);
  for (let i = 0; i < 200; i++) step(g, 0.025);
  assert.equal(c.n, 14);
  for (let i = 0; i < 40; i++) step(g, 0.025);
  assert.equal(c.n, 16);
});
test("map five gives each allied commander a separate opening", () => {
  let g;
  for (let stage = 1; stage <= 5; stage++) g = create(g);
  const [first, second] = g.commanders;
  assert.ok(g.allied);
  assert.ok(first.next >= 1.8 && second.next - first.next >= 0.5);
  const opening = first.next;
  while (g.time < opening) step(g, 0.025);
  assert.ok(g.units.some((u) => u.owner === first.id));
  assert.ok(!g.units.some((u) => u.owner === second.id));
});
test("a commander cancels follow-up orders when the target changes hands", () => {
  const g = create(),
    ai = g.commanders[0],
    to = g.lands[4],
    from = g.lands[2];
  ai.pending.push({ from, to, owner: 0, percent: 70 });
  ai.next = 0;
  to.owner = 1;
  step(g, 0.025);
  assert.equal(g.units.length, 0);
  assert.equal(ai.pending.length, 0);
});
test("eliminating the last rival claims neutral lands one at a time with XP", () => {
  const g = create();
  arrive(g, 1, g.lands[2], 70);
  assert.equal(g.ends, null);
  assert.equal(g.sweep.remaining.length, 12);
  for (let left = 12; left > 0; left--) {
    const xp = g.factions[1].xp;
    for (let i = 0; i < 30 && g.sweep.remaining.length === left; i++)
      step(g, 0.025);
    assert.equal(g.sweep.remaining.length, left - 1);
    assert.equal(g.factions[1].xp, xp + 10);
    assert.equal(g.impacts.at(-1).sweep, true);
  }
  assert.equal(g.ends, true);
  assert.equal(g.factions[1].xp, 130);
  assert.ok(g.lands.every((c) => c.owner === 1));
  step(g, 1);
  assert.equal(g.factions[1].xp, 130);
});
test("a surviving enemy march prevents surrender until it is defeated", () => {
  const g = create();
  send(g, g.lands[2], g.lands[3], 50);
  step(g, 0.5);
  arrive(g, 1, g.lands[2], 50);
  assert.equal(g.sweep, null);
  assert.equal(g.ends, null);
  for (let i = 0; i < 500; i++) step(g, 0.025);
  assert.ok(g.sweep);
});

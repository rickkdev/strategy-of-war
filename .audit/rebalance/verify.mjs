import { simulate } from "../../simulator/run.js";
import { rivalArmy, rivalRanks } from "../../game.js";
import { writeFileSync } from "node:fs";
let rows = [];
for (const seed of Array.from({ length: 16 }, (_, i) => 801 + i))
  for (const coins of [0, "full"]) {
    const config = {
      commander: "Marshal",
      seed,
      skill: "regular",
      build: ["balanced", "economic", "defensive", "offensive"][seed % 4],
      coins,
      upgrades: "auto",
      spend: false,
      maxMap: 50,
      phaseSeconds: 300,
    };
    const r = simulate(config, { deadline: Date.now() + 10000 });
    if (!["cap", "defeat", "stalled"].includes(r.status))
      throw Error(r.cause ?? r.status);
    rows.push({
      config,
      reached: r.reached,
      cleared: r.cleared,
      status: r.status,
      cause: r.cause,
      events: r.events,
      buys: r.purchases.length,
      orders: r.orders,
      starts: r.maps.filter((m) => m.phase === 0).map((m) => m.start),
    });
  }
writeFileSync(new URL("results.json", import.meta.url), JSON.stringify(rows));
for (const coins of [0, "full"]) {
  const group = rows.filter((r) => r.config.coins === coins);
  console.log(
    coins,
    group.map((r) => r.reached + r.status[0]).join(" "),
    group.map((r) => r.buys),
  );
  for (const n of [3, 5, 10, 15, 20, 25, 30, 50])
    console.log(n, group.filter((r) => r.reached >= n).length);
  const events = group.flatMap((r) => r.events);
  for (const type of ["toll", "devourer", "crownwatch", null]) {
    let e = events.filter((e) => !type || e.type === type);
    console.log(
      type,
      e.filter((e) => e.won).length,
      e.length,
      e.filter((e) => e.winner === 0).length,
    );
  }
}
console.log(
  [1, 5, 10, 15, 20, 30, 50, 100, 295].map((n) => [
    n,
    rivalArmy(n, 0, 2),
    rivalRanks(n, 0, 2),
  ]),
);

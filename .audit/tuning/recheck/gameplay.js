import { amount, levelUp, step, upgrade } from "./game.js";
import { evolutions, notify } from "./campaign.js";
import { candidates } from "./evolutions.js";

export const timestep = 0.025;

export function advance(game, elapsed) {
  while (elapsed > 0) {
    const dt = Math.min(timestep, elapsed);
    step(game, dt);
    elapsed -= dt;
  }
}

export function takeReward(game, key, rank, evolution) {
  const f = game.factions[1];
  levelUp(f);
  const evolved = evolutions.find(
    ([, a, b]) =>
      ((key === a && f.build[b]) || (key === b && f.build[a])) && !f.build[key],
  );
  if (evolution) {
    game.activeEvolutions.push(evolution);
    f.level++;
    notify(
      game,
      "Evolution · " + candidates.find((c) => c.id === evolution).name,
    );
  } else upgrade(game, 1, key, rank);
  if (!evolution && evolved) notify(game, "Evolution · " + evolved[0]);
}

export function rotateHero(country) {
  if (country.owner !== 1 || !(country.heroes?.length > 1)) return false;
  country.heroes.push(country.heroes.shift());
  return true;
}

export function eventAmount(country, percent) {
  return Math.max(0, Math.min(country.n - 1, amount(country, percent)));
}

// A victory can owe multiple rewards before the next region or map.
export function progressAction(g) {
  const f = g.factions[1];
  if (f.xp >= f.need) return "reward";
  if (g.ends) return g.phase < g.regions ? "region" : "map";
  return null;
}

import { officers } from "../campaign.js";
import * as engine from "../game.js";
import { profile, purchase, purchases } from "../progression.js";
import { beginDiscovery } from "../discovery.js";
import { startTruce, events } from "../truce.js";
import { setup, setupRival } from "../lab.js";
import { tendencies } from "../heroes.js";

const priorities = {
  offensive: ["army", "speed", "cooldown"],
  defensive: ["defense", "quartermaster", "reinforcement"],
  economic: ["academy", "recruitment", "spoils", "industry"],
  balanced: ["army", "recruitment", "speed", "academy"],
};

export function shop(progress, config, stage, receipt) {
  const keys =
    config.upgrades === "auto"
      ? [...new Set([...priorities[config.build], ...Object.keys(purchases)])]
      : Object.keys(config.upgrades);
  // One rank per pass. Revisit prerequisites once the cheaper items are bought.
  let bought;
  do {
    bought = false;
    for (const key of keys) {
      if (
        config.upgrades !== "auto" &&
        progress.ranks[key] >= config.upgrades[key]
      )
        continue;
      const before = progress.coins;
      if (purchase(progress, key)) {
        receipt.push({
          stage,
          key,
          rank: progress.ranks[key],
          cost: before - progress.coins,
        });
        bought = true;
      }
    }
  } while (bought);
}

export function start(config, receipt) {
  const officer = officers.findIndex((o) => o.name === config.commander);
  const progress = profile();
  progress.coins =
    config.coins === "full"
      ? Object.values(purchases)
          .flatMap((p) => p.prices)
          .reduce((a, b) => a + b, 0)
      : config.coins;
  shop(progress, config, config.map ?? 1, receipt);
  let g = engine.create(null, { officer, progress });
  if (config.scenario) {
    // A practice predecessor uses create's normal map generator, even at high stages.
    g.practice = true;
    if (config.map > 1) {
      g.stage = config.map - 1;
      g = engine.create(g);
    }
    for (const [key, rank] of Object.entries(config.perks))
      engine.upgrade(g, 1, key, rank);
    if (config.evolution) g.activeEvolutions.push(config.evolution);
    if (Object.hasOwn(tendencies, config.scenario))
      setupRival(g, config.scenario);
    if (Object.hasOwn(events, config.scenario)) startTruce(g, config.scenario);
    if (["duel", "ward", "rescue", "chain", "defeat"].includes(config.scenario))
      setup(g, config.scenario);
  }
  engine.normalizeCampaign?.(g);
  beginDiscovery(g);
  return g;
}

// The archived pre-overhaul game predates capped perks and save normalization.
export function nextPhase(previous) {
  const g = engine.create(previous);
  engine.normalizeCampaign?.(g);
  return g;
}

export const limits = engine.limits ?? {};
export const cards = Object.keys({ ...engine.perks, ...engine.tactics });

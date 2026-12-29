import { advance, timestep, takeReward, progressAction } from "../gameplay.js";
import { campaignOffers, recordFeats } from "../discovery.js";
import { claimLegendary, events } from "../truce.js";
import { clearMap } from "../coins.js";
import { officers } from "../campaign.js";
import { makePlayer } from "./player.js";
import { phase, sample, outcome } from "./metrics.js";
import { start, shop, nextPhase } from "./setup.js";

// Mulberry32. Each synchronous run owns its worker's Math.random until finally.
export function stream(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), seed | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function simulate(
  config,
  { trace = false, deadline = Infinity, stop, strategy } = {},
) {
  const started = performance.now();
  const original = Math.random;
  const maps = stream(config.seed),
    battle = stream(config.seed ^ 0x8755311a);
  const draws = stream(config.seed ^ 0xdd106229);
  const r = {
    config,
    status: null,
    reached: 0,
    cleared: 0,
    seconds: 0,
    orders: 0,
    maps: [],
    rewards: {},
    events: [],
    purchases: [],
    actions: {},
  };
  if (trace) r.trace = [];
  let g,
    m,
    frames = 0,
    acting = false;
  function log(action) {
    r.trace?.push([frames, g.stage, g.phase, action]);
  }
  function reward(key, rank) {
    r.rewards[key] = (r.rewards[key] ?? 0) + 1;
    (m.cards ??= []).push([key, rank]);
    log({ type: "reward", key, rank });
  }
  function choose(offers) {
    acting = true;
    const card = bot.choose(offers, g);
    if (!offers.includes(card))
      throw Error("Player chose a card outside the offer");
    acting = false;
    return card;
  }
  let bot;
  try {
    bot = makePlayer(config, stream(config.seed ^ 0xabc123ab), strategy);
    let best = officers.find((o) => o.name === config.commander).unlock;
    Math.random = maps;
    g = start(config, r.purchases);
    while (!r.status) {
      Math.random = battle;
      m = phase(g);
      r.maps.push(m);
      r.reached = g.stage;
      const first = frames;
      let reveal = 0,
        participated = false;
      while (g.ends === null) {
        if (!(frames % 128)) {
          if (stop && Atomics.load(stop, 0)) r.status = "interrupted";
          else if (Date.now() >= deadline) r.status = "timeout";
          if (r.status) break;
        }
        if (g.time >= config.phaseSeconds) {
          r.status = "stalled";
          break;
        }
        acting = true;
        const action = bot.act(g, frames * timestep);
        if (action) {
          r.actions[action.type] = (r.actions[action.type] ?? 0) + 1;
          if (action.type === "event") participated = true;
          if (action.type === "order" || action.type === "event") {
            r.orders++;
            m.orders++;
          }
          log(action);
        }
        acting = false;
        if (frames === first && !config.scenario && action?.type !== "order") {
          r.status = "ai-failure";
          r.cause = "No opening order";
          break;
        }
        advance(g, timestep);
        frames++;
        recordFeats(g);
        if (g.tick !== m.tick) {
          sample(g, m);
          if (trace)
            log({
              type: "forces",
              army: m.army,
              enemy: m.enemy,
              home: g.home.n,
              notice: g.noticeUntil > g.time ? g.notice : undefined,
            });
        }
        for (const hit of g.impacts) {
          if (hit.taken && hit.owner === 1) reveal = frames + 1;
          if (trace)
            log({
              type: "impact",
              land: hit.country.name,
              owner: hit.owner,
              taken: hit.taken,
            });
        }
        g.impacts.length = 0;
        if (g.ends === false) break;
        const t = g.truce;
        if (t) {
          if (t.phase !== "result") continue;
          if (t.winner === 1) {
            if (t.chest && !t.reward) {
              const card = choose(t.chest.map((key) => ({ key, rank: 4 })));
              if (!claimLegendary(g, card.key))
                throw Error("Legendary claim rejected");
            }
            reward(t.reward, 4);
          }
          r.events.push({
            stage: g.stage,
            type: t.type,
            participated,
            won: t.winner === 1,
            winner: t.winner,
            prize: t.reward,
            losses: t.scores.find((s) => s.id === 1)?.losses,
          });
          g.truce = null;
          if (Object.hasOwn(events, config.scenario)) {
            r.status = "scenario";
            break;
          }
          continue;
        }
        // During a capture reveal the UI freezes pending XP, then advances
        // one frame before opening the chest. Terminal steps are no-ops.
        if (!g.ends && (g.sweep || frames < reveal)) continue;
        while (progressAction(g) === "reward") {
          const offers = campaignOffers(g, draws);
          if (trace)
            log({ type: "offers", cards: offers.map((o) => [o.key, o.rank]) });
          const { key, rank, evolution } = choose(offers);
          takeReward(g, key, rank, evolution);
          reward(evolution ? "evolution-" + evolution : key, rank);
        }
      }
      sample(g, m);
      m.seconds = (frames - first) * timestep;
      m.level = g.factions[1].level;
      m.waves = g.waves;
      if (r.status) break;
      if (g.ends === false) {
        m.method = r.status = "defeat";
        r.cause = outcome(g);
        break;
      }
      m.method = outcome(g);
      if (progressAction(g) === "map") {
        clearMap(g, best);
        best = Math.max(best, g.stage);
        r.cleared++;
        if (config.scenario || (config.maxMap && g.stage >= config.maxMap)) {
          r.status = config.scenario ? "scenario" : "cap";
          break;
        }
        if (config.spend) shop(g.progress, config, g.stage + 1, r.purchases);
      }
      Math.random = maps;
      g = nextPhase(g);
    }
  } catch (error) {
    r.status = acting ? "ai-failure" : "error";
    r.cause = error.stack;
  } finally {
    Math.random = original;
  }
  r.seconds = frames * timestep;
  r.level = g?.factions[1].level;
  r.coins = g?.progress.coins;
  r.income = g?.income;
  r.build = g?.factions[1].build;
  r.ms = Math.round(performance.now() - started);
  return r;
}

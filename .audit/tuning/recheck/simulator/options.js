import { parseArgs } from "node:util";
import { availableParallelism } from "node:os";
import { officers } from "../campaign.js";
import { purchases } from "../progression.js";
import { cards, limits } from "./setup.js";
import { events } from "../truce.js";
import { tendencies } from "../heroes.js";
import { profiles } from "./player.js";

const fixtures = {
  conquest: 1,
  hill: 3,
  survival: 4,
  boss: 5,
  regional: 10,
  duel: 1,
  ward: 1,
  rescue: 1,
  chain: 1,
  defeat: 1,
  map: 1,
  ...Object.fromEntries(Object.keys(tendencies).map((k) => [k, 1])),
  ...Object.fromEntries(Object.keys(events).map((k) => [k, 3])),
};
const commanders = officers.map((o) => o.name);
const builds = ["balanced", "offensive", "defensive", "economic"];

export const help = `npm run simulate -- [options]    Node 22+, no browser or saves
  --quick             3 seeds x casual,regular,expert through map 5
  --balance           12 seeds x three skills through map 15
  --endurance         one regular through map 300
  --until-defeat      no map cap (default 180s deadline, --seconds 0 removes it)
  --benchmark         time 1, 15, 300 maps and 100 x 5 maps
Default without mode: one regular through map 5. All caps count clears.
  --runs N            seeds per combination (1-10000)
  --seed N            first uint32 seed, default 48291, increments per run
  --skills LIST       ${Object.keys(profiles)}
  --coins LIST        initial investment budgets, e.g. 0,250,1000,full
  --upgrades SPEC     auto (default), none, or army:2,speed:1 (include prerequisites)
                      specified ranks get their exact budget if --coins omitted
  --spend             spend earned coins at subsequent map briefings too
  --commander LIST    ${commanders} or all (assumes required best clear)
  --build LIST        ${builds}
  --priority LIST     prefer these cards in order: ${cards}
  --max-map N         last numbered map, including all regions
  --seconds N         wall limit for entire batch (default 180)
  --phase-seconds N   simulated battle limit per phase (default 600)
  --workers N         worker threads, default up to 4
  --milestones LIST   report reach bounds, default 3,5,10,15 up to cap
  --scenario NAME     single practice fixture: ${Object.keys(fixtures)}
  --map N             construct one numbered map, no earlier XP
  --perks SPEC        fixture grants, e.g. rally:3,muster:2
  --evolution ID      fixture only, experimental 1-30
  --out FILE          save JSON (.gz for compression), configs, metrics and fingerprints
  --compare FILE      replay saved conditions on current game, compare pairs
  --resume FILE       retry unfinished seeds on identical game, keep completed results
  --index N           replay one 1-based row with --compare
  --trace             include decision log (defaults to simulator-trace.json)
  --help              show options. Lists are comma separated. Ctrl-C saves partial work.
Examples:
  npm run simulate -- --balance --coins 0,250,full --out before.json
  npm run simulate -- --compare before.json --out after.json
  npm run simulate -- --scenario devourer --runs 100`;

function number(name, raw, min = 1, max = 1000000) {
  if (!/^\d+$/.test(raw) || +raw < min || +raw > max)
    throw Error(`${name} must be an integer from ${min} to ${max}`);
  return +raw;
}
function list(value, valid) {
  const values = value.split(",");
  if (
    new Set(values).size !== values.length ||
    values.some((v) => !valid.includes(v))
  )
    throw Error(
      `Expected unique choices from ${valid.join(", ")}. Got "${value}"`,
    );
  return values;
}
function ranks(value, catalog) {
  const out = {};
  for (const pair of value.split(",")) {
    const [key, rank, ...rest] = pair.split(":");
    if (!Object.hasOwn(catalog, key) || key in out || rest.length)
      throw Error("Invalid or repeated upgrade " + pair);
    out[key] = number(
      key,
      rank,
      1,
      catalog[key].prices?.length ?? catalog[key],
    );
  }
  return out;
}

export function options(args) {
  const flags = [
    "quick",
    "balance",
    "endurance",
    "until-defeat",
    "benchmark",
    "spend",
    "trace",
    "help",
  ];
  const strings = [
    "runs",
    "seed",
    "skills",
    "coins",
    "upgrades",
    "commander",
    "build",
    "priority",
    "max-map",
    "seconds",
    "phase-seconds",
    "workers",
    "milestones",
    "scenario",
    "map",
    "perks",
    "evolution",
    "out",
    "compare",
    "resume",
    "index",
  ];
  const { values: v } = parseArgs({
    args,
    options: Object.fromEntries(
      [...flags, ...strings].map((k) => [
        k,
        { type: flags.includes(k) ? "boolean" : "string" },
      ]),
    ),
  });
  if (v.help) return { help };
  for (const k of strings)
    if (v[k] === "") throw Error("--" + k + " cannot be empty");
  const modes = [
    "quick",
    "balance",
    "endurance",
    "until-defeat",
    "benchmark",
    "resume",
    "compare",
  ];
  if (modes.filter((k) => v[k] !== undefined).length > 1)
    throw Error("Choose one mode");
  const runtime = {
    workers: number(
      "workers",
      v.workers ?? Math.min(4, availableParallelism()),
      1,
      64,
    ),
    seconds: number("seconds", v.seconds ?? 180, v["until-defeat"] ? 0 : 1),
    milestones: v.milestones?.split(",").map((n) => number("milestone", n)),
    trace: !!v.trace,
    out: v.out ?? (v.trace ? "simulator-trace.json" : undefined),
    compare: v.compare,
    resume: v.resume,
  };
  if (v.index && !v.compare) throw Error("--index needs --compare");
  if (v.compare || v.resume || v.benchmark) {
    for (const k of Object.keys(v))
      if (
        ![
          "compare",
          "resume",
          "benchmark",
          "out",
          "workers",
          "seconds",
          "trace",
          "index",
          "milestones",
        ].includes(k)
      )
        throw Error(
          "Saved or benchmark conditions cannot be overridden with --" + k,
        );
    if (v.benchmark && (v.trace || v.out))
      throw Error("Benchmark prints timings only");
    return {
      ...runtime,
      benchmark: v.benchmark,
      index: v.index && number("index", v.index),
    };
  }
  const scenario =
    v.scenario ?? (v.map || v.perks || v.evolution ? "map" : null);
  if (scenario !== null && !Object.hasOwn(fixtures, scenario))
    throw Error("Unknown scenario " + scenario);
  if (scenario && (v["max-map"] || v["until-defeat"] || v.endurance || v.spend))
    throw Error(
      "A scenario runs one practice map. Remove campaign limits and --spend",
    );
  if (v.map && scenario !== "map" && !Object.hasOwn(events, scenario))
    throw Error("Use --map alone or with a world event");
  if (v["until-defeat"] && v["max-map"])
    throw Error("Remove --max-map for --until-defeat");
  const map = scenario ? number("map", v.map ?? fixtures[scenario]) : null;
  const maxMap = v["until-defeat"]
    ? null
    : (map ??
      number(
        "max-map",
        v["max-map"] ?? (v.endurance ? 300 : v.balance ? 15 : 5),
      ));
  const runs = number(
    "runs",
    v.runs ?? (v.balance ? 12 : v.quick ? 3 : 1),
    1,
    10000,
  );
  const seed = number("seed", v.seed ?? 48291, 0, 2 ** 32 - runs);
  const skills = list(
    v.skills ??
      (v.balance || v.quick ? Object.keys(profiles).join(",") : "regular"),
    Object.keys(profiles),
  );
  const upgrades =
    !v.upgrades || v.upgrades === "auto"
      ? "auto"
      : v.upgrades === "none"
        ? {}
        : ranks(v.upgrades, purchases);
  let cost = 0;
  if (upgrades !== "auto")
    for (const [k, n] of Object.entries(upgrades)) {
      const { prices, requires } = purchases[k];
      if (requires && !upgrades[requires])
        throw Error(k + " requires " + requires);
      cost += prices.slice(0, n).reduce((a, b) => a + b, 0);
    }
  const budgets = (v.coins ?? String(cost))
    .split(",")
    .map((c) => (c === "full" ? c : number("coins", c, 0)));
  if (new Set(budgets).size !== budgets.length)
    throw Error("Repeated coin budget");
  const common = {
    scenario,
    map,
    maxMap,
    upgrades,
    spend: !!v.spend,
    priority: v.priority ? list(v.priority, cards) : [],
    perks: v.perks ? ranks(v.perks, limits) : {},
    evolution: v.evolution ? number("evolution", v.evolution, 1, 30) : null,
    phaseSeconds: number("phase-seconds", v["phase-seconds"] ?? 600),
  };
  const configs = [];
  for (const skill of skills)
    for (const coins of budgets)
      for (const commander of v.commander === "all"
        ? commanders
        : list(v.commander ?? commanders[0], commanders))
        for (const build of list(v.build ?? "balanced", builds))
          for (let i = 0; i < runs; i++) {
            if (configs.length >= 10000)
              throw Error("Limit batches to 10000 campaigns");
            configs.push({
              ...common,
              skill,
              coins,
              commander,
              build,
              seed: seed + i,
            });
          }
  return { ...runtime, configs };
}

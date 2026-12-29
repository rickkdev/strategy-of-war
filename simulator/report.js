import { isDeepStrictEqual } from "node:util";
import { events } from "../truce.js";

const count = (rows, predicate) => rows.filter(predicate).length;
const rounded = (x) => Number(x.toFixed(2));
const percent = (n, total) =>
  total ? rounded((100 * n) / total) + "%" : "n/a";
const complete = (r) => ["cap", "defeat", "scenario"].includes(r.status);
const eventOnly = (r) => Object.hasOwn(events, r.config.scenario);

function median(values) {
  const sorted = values.toSorted((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// Stops may depend on difficulty. Bound reach without assuming random censoring.
export function reach(runs, stage) {
  const observed = count(runs, (r) => r.reached >= stage);
  const unknown = count(
    runs,
    (r) => !(r.reached >= stage) && r.status !== "defeat",
  );
  return unknown
    ? percent(observed, runs.length) +
        " to " +
        percent(observed + unknown, runs.length)
    : percent(observed, runs.length);
}

function label({
  skill,
  coins,
  commander,
  build,
  spend,
  scenario,
  map,
  upgrades,
  priority,
  perks,
  evolution,
  maxMap,
}) {
  return [
    scenario && "fixture " + scenario,
    map && "map " + map,
    skill,
    commander,
    coins === "full" ? "full" : coins + "c",
    spend && "+earned",
    build,
    upgrades !== "auto" &&
      (Object.keys(upgrades ?? {}).length ? JSON.stringify(upgrades) : "none"),
    priority?.join("+"),
    perks && Object.keys(perks).length && JSON.stringify(perks),
    evolution && "evo " + evolution,
    maxMap && "≤" + maxMap,
  ]
    .filter(Boolean)
    .join(" ");
}

function summary(runs, milestones) {
  const observed = runs.filter(
    (r) =>
      r.reached > 0 && Number.isFinite(r.seconds) && Number.isFinite(r.cleared),
  );
  const stages = observed.map((r) => r.reached).sort((a, b) => a - b);
  const row = {
    n: runs.length,
    "reached min/med/max": stages.length
      ? [stages[0], median(stages), stages.at(-1)].join("/")
      : "-",
    defeats: count(runs, (r) => r.status === "defeat"),
    capped: count(runs, (r) => r.status === "cap"),
    stopped: count(runs, (r) => !complete(r)),
    "med clears": observed.length
      ? median(observed.map((r) => r.cleared))
      : "-",
    "med sim s": observed.length
      ? rounded(median(observed.map((r) => r.seconds)))
      : "-",
  };
  if (eventOnly(runs[0])) {
    const played = observed.flatMap((r) => r.events ?? []);
    return {
      n: runs.length,
      stopped: row.stopped,
      "won %": percent(
        count(played, (e) => e.won),
        played.length,
      ),
      "med sim s": row["med sim s"],
    };
  }
  if (!runs[0].config.scenario)
    for (const stage of milestones) row["M" + stage] = reach(runs, stage);
  return row;
}

function signals(runs) {
  const maps = runs.filter((r) => !eventOnly(r)).flatMap((r) => r.maps);
  const timed = maps.filter((m) => ["hill", "survival"].includes(m.objective));
  const bypass = count(timed, (m) => m.method === "conquest");
  if (timed.length)
    console.log(
      `Timed objectives cleared by conquest ${bypass}/${timed.length} attempts.`,
    );
  const dominance = count(
    runs,
    (r) =>
      r.status === "cap" &&
      r.cleared >= 15 &&
      r.maps.length >= 10 &&
      r.maps.slice(-10).every((m) => m.peak > 3 * m.enemyPeak && !m.near),
  );
  if (dominance)
    console.log(
      `Check scaling in ${dominance} capped runs. Player peaks exceeded 3× enemy peaks without near defeat for the last ten phases.`,
    );
  const busy = count(
    maps,
    (m) => m.seconds >= 30 && m.orders > m.seconds * 1.5,
  );
  if (busy)
    console.log(`Check player pace in ${busy} phases above 90 orders/min.`);
  // Use only opening picks to avoid crediting perks obtained by surviving longer.
  const openings = runs.filter(
    (r) => r.status === "cap" && r.maps[0]?.cards?.length >= 2,
  );
  if (openings.length >= 10) {
    const pairs = Object.groupBy(openings, (r) =>
      r.maps[0].cards
        .slice(0, 2)
        .map(([key]) => key)
        .sort()
        .join(" + "),
    );
    for (const [pair, rows] of Object.entries(pairs))
      if (rows.length >= openings.length / 2)
        console.log(
          `Check opening strategy. ${rows.length}/${openings.length} capped runs with two opening picks chose ${pair}. Selection frequency alone cannot establish strength.`,
        );
  }
  const picks = {};
  for (const r of runs)
    for (const [key, n] of Object.entries(r.rewards ?? {}))
      picks[key] = (picks[key] ?? 0) + n;
  const top = Object.entries(picks)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  if (top.length)
    console.log("Most selected", top.map(([k, n]) => k + " ×" + n).join(", "));
}

const similarTime = (a, b) =>
  Math.max(a.seconds, b.seconds) <= 1.05 * Math.min(a.seconds, b.seconds);

// Prefer genuine progress. Use speed only for pairs completing the same course.
function direction(a, b) {
  if (eventOnly(a)) return Number(b.events[0].won) - Number(a.events[0].won);
  if (a.cleared !== b.cleared) return Math.sign(b.cleared - a.cleared);
  if (a.status !== b.status) return a.status === "defeat" ? 1 : -1;
  if (a.status === "defeat" || similarTime(a, b)) return 0;
  return Math.sign(a.seconds - b.seconds);
}

// Two-sided exact binomial sign test. Recurrence in log space avoids 2^-n underflow.
function signP(wins, losses) {
  const n = wins + losses;
  let log = -n * Math.LN2,
    sum = 0;
  for (let k = 0; k <= Math.min(wins, losses); k++) {
    sum += Math.exp(log);
    log += Math.log((n - k) / (k + 1));
  }
  return Math.min(1, 2 * sum);
}

export function compare(results, before) {
  if (
    results.length !== before.length ||
    results.some((r, i) => !isDeepStrictEqual(r.config, before[i].config))
  )
    throw new Error(
      "Comparison requires identical ordered seeds and conditions",
    );
  const pairs = results
    .map((r, i) => [before[i], r])
    .filter((pair) =>
      pair.every((r) => complete(r) && (!eventOnly(r) || r.events?.length)),
    );
  const rows = {};
  function metric(name, sample, value) {
    if (!sample.length) return;
    const mean = (i) =>
      sample.reduce((sum, pair) => sum + value(pair[i]), 0) / sample.length;
    const old = mean(0),
      now = mean(1);
    rows[name] = {
      previous: rounded(old),
      new: rounded(now),
      change: rounded(now - old),
      relative: percent(now - old, old),
      pairs: sample.length,
    };
  }
  const battles = pairs.filter(([a]) => !eventOnly(a));
  metric("clears", battles, (r) => r.cleared);
  metric("defeat %", battles, (r) => 100 * (r.status === "defeat"));
  metric(
    "loss seconds",
    battles.filter((pair) => pair.every((r) => r.status === "defeat")),
    (r) => r.seconds,
  );
  const cleared = battles.filter((pair) =>
    pair.every((r) => r.status !== "defeat"),
  );
  metric("clear seconds", cleared, (r) => r.seconds);
  metric("threat seconds on clears", cleared, (r) =>
    r.maps.reduce((n, m) => n + m.threats, 0),
  );
  metric(
    "event win % per run",
    pairs.filter((pair) => pair.every((r) => r.events.length)),
    (r) => (100 * count(r.events, (e) => e.won)) / r.events.length,
  );

  // The same map seed can occur in many build/profile cells. Give it one vote.
  const seeds = Object.values(Object.groupBy(pairs, ([a]) => a.config.seed));
  const votes = seeds.map((group) =>
    group.reduce((n, [a, b]) => n + direction(a, b), 0),
  );
  const easier = count(votes, (v) => v > 0),
    harder = count(votes, (v) => v < 0);
  const p = signP(easier, harder);
  let verdict = "inconclusive";
  if (seeds.length >= 10 && pairs.length === results.length) {
    if (
      pairs.every(
        ([a, b]) =>
          !direction(a, b) &&
          similarTime(a, b) &&
          a.cause === b.cause &&
          a.reached === b.reached &&
          a.maps.length === b.maps.length &&
          a.maps.every(
            (m, i) =>
              m.method === b.maps[i].method &&
              m.near === b.maps[i].near &&
              m.threats === b.maps[i].threats,
          ) &&
          a.events.length === b.events.length &&
          a.events.every(
            (e, i) => e.won === b.events[i].won && e.type === b.events[i].type,
          ),
      )
    )
      verdict = "unchanged";
    else if (p < 0.05 && easier + harder >= seeds.length / 2)
      verdict = easier > harder ? "easier" : "harder";
  }
  return {
    rows,
    verdict,
    easier,
    harder,
    p,
    seeds: seeds.length,
    excluded: results.length - pairs.length,
  };
}

export function report(results, milestones = [], before) {
  if (!results.length) return;
  const groups = Object.groupBy(results, (r) => label(r.config));
  console.table(
    Object.fromEntries(
      Object.entries(groups).map(([name, runs]) => [
        name,
        summary(runs, milestones),
      ]),
    ),
  );
  if (milestones.length && results.some((r) => !r.config.scenario))
    console.log(
      "M = observed reach %. Ranges include possible progress after stops or caps.",
    );
  const stops = Object.groupBy(
    results.filter((r) => !complete(r) || r.status === "defeat"),
    (r) => [r.status, r.cause].filter(Boolean).join(" "),
  );
  for (const [reason, rows] of Object.entries(stops))
    console.log(reason, rows.length);
  const observed = results.filter((r) => r.maps && r.events);
  const byType = Object.groupBy(
    observed.flatMap((r) => r.events),
    (e) => e.type,
  );
  for (const [type, encounters] of Object.entries(byType)) {
    const entered = encounters.filter((e) => e.participated);
    console.log(
      type,
      `entered ${entered.length}/${encounters.length}, won ${percent(
        count(entered, (e) => e.won),
        entered.length,
      )} of entries`,
    );
  }
  signals(observed);
  if (before) {
    const { rows, verdict, easier, harder, p, seeds, excluded } = compare(
      results,
      before,
    );
    console.table(rows);
    console.log(
      `${verdict} across ${seeds} seeds. ${easier} easier, ${harder} harder, ${excluded} incomplete pairs excluded. Sign test p=${p.toPrecision(2)}.`,
    );
    console.log(
      "Votes use clears, then >5% faster wins, or event wins in event fixtures. Means above use matched pairs only.",
    );
  }
}

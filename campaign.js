import { mapRandom } from "./world.js";
export const officers = [
  {
    name: "Marshal",
    unlock: 0,
    effect: "Standard army · Freeze and Rally unlock at levels 2 and 3.",
  },
  {
    name: "Ranger",
    unlock: 1,
    effect:
      "Start with Forced march and Reinforcement. +20% speed, another +25% on friendly marches.",
    perk: "march",
    second: "reinforcement",
  },
  {
    name: "Castellan",
    unlock: 3,
    effect: "Start with Fortress and Vanguard (+16 troops).",
    perk: "fortress",
    second: "reserve",
  },
  {
    name: "Reaver",
    unlock: 5,
    effect: "Start with two Bloodlust ranks.",
    perk: "bloodlust",
  },
  {
    name: "Sovereign",
    unlock: 10,
    effect:
      "Start with Empire and Foundries. +2% production per country and +1 troop/s at stars.",
    perk: "empire",
    second: "industry",
  },
];
export const evolutions = [
  [
    "Berserker",
    "bloodlust",
    "momentum",
    "Up to four conquests add 5% speed and 5% recovery each until you lose land. Recovery caps at 60%.",
  ],
  [
    "Citadel",
    "fortress",
    "empire",
    "One or more fortified neighbors supply one extra soldier per second.",
  ],
  [
    "Phoenix",
    "scorched",
    "reinforcement",
    "The first evacuation per country sends 12 troops to its weakest friendly neighbor.",
  ],
];
export function objectiveFor(stage) {
  if (stage === 2) return "conquest";
  if (stage === 3) return "hill";
  switch (stage % 5) {
    case 2:
      return "hill";
    case 4:
      return "survival";
    default:
      return "conquest";
  }
}
export function owned(g) {
  return g.lands.filter((c) => c.owner === 1);
}
export function notify(g, text) {
  g.notice = text;
  g.noticeUntil = g.time + 4;
}
export function useAbility(g, key) {
  if (g.truce) return false;
  if (g.ends !== null || g.sweep || !g.time || g.cooldown[key] > g.time)
    return false;
  const level = g.factions[1].level;
  if (key === "freeze" && level >= 2) {
    g.freezeUntil = g.time + 4;
    g.cooldown.freeze = g.time + 36 * (1 - 0.03 * g.progress.ranks.cooldown);
    notify(g, "Enemy marches frozen · 4s");
  } else if (key === "rally" && level >= 3) {
    const target = owned(g).sort((a, b) => a.n - b.n)[0];
    if (!target) return false;
    target.n += 30;
    g.cooldown.rally = g.time + 32 * (1 - 0.03 * g.progress.ranks.cooldown);
    notify(g, "+30 troops · " + target.name);
  } else return false;
  return true;
}
export function eventTick(g) {
  if (g.stage < 2 || g.tick % 30 || g.tick === 0) return;
  const pool = g.lands.filter((c) => !c.capital && !c.core && c !== g.beacon);
  const c = pool[Math.floor(mapRandom(g, "incident", g.tick)() * pool.length)];
  if (!c) return;
  switch ((g.stage + g.tick / 30 + g.phase) % 3) {
    case 0:
      c.n = Math.ceil(c.n * 0.66);
      c.blockedUntil = g.time + 6;
      notify(g, "Eruption · " + c.name + " lost a third of its troops");
      break;
    case 1:
      g.boomUntil = g.time + 10;
      notify(g, "Golden age · Double recruitment for 10s");
      break;
    case 2:
      if (c.owner) {
        const prev = c.owner;
        c.owner = 0;
        c.n = Math.max(8, Math.floor(c.n * 0.45));
        g.factions[prev].streak = 0;
        notify(g, "Rebellion · " + c.name + " broke away");
      } else {
        c.star = true;
        c.rate = 3;
        c.n += 8;
        notify(g, "Gold rush · " + c.name + " became a foundry");
      }
  }
}
export function wave(g, final = false) {
  if (
    !final &&
    (g.objective !== "survival" || g.tick % 15 !== 1 || g.tick >= 90)
  )
    return;
  const enemies = g.lands.filter((c) => c.owner > 1);
  if (!final && !enemies.length) return;
  const i = g.waves++;
  const from = final
    ? g.lands.reduce((a, b) =>
        Math.hypot(a.x - g.home.x, a.y - g.home.y) >
        Math.hypot(b.x - g.home.x, b.y - g.home.y)
          ? a
          : b,
      )
    : enemies[i % enemies.length];
  const n = 20 + Math.min(90, 2 * g.stage) + i * 11;
  if (final) g.lastWave = true;
  g.units.push({
    owner: final ? 2 : from.owner,
    x: from.x,
    y: from.y,
    from,
    to: g.home,
    n,
  });
  notify(
    g,
    (final ? "Final wave · " : "Wave " + (i + 1) + "/6 · ") +
      n +
      " troops approaching",
  );
}
export function checkObjective(g) {
  if (g.objective === "hill") {
    const holder = g.beacon.owner;
    if (holder !== g.holder) {
      g.holder = holder;
      g.holdStart = g.time;
    }
    if (holder && g.time - g.holdStart >= 60) g.ends = holder === 1;
  }
  if (g.objective === "survival") {
    if (g.home.owner !== 1) g.ends = false;
    else if (g.time >= 90) g.ends = true;
  }
  return g.ends !== null;
}
export function objectiveWarning(g) {
  if (g.sweep || g.ends !== null) return null;
  if (g.objective === "survival") {
    const city = g.home;
    const incoming = g.units.some((u) => u.owner > 1 && u.to === city);
    return {
      city,
      danger: incoming,
      title:
        (incoming ? city.name + " under attack" : "Defend " + city.name) +
        " · " +
        Math.ceil(90 - g.time) +
        "s to win",
      message: "If " + city.name + " falls, your run ends immediately.",
    };
  }
  if (g.objective !== "hill") return null;
  const city = g.beacon;
  const seconds = Math.ceil(60 - (g.time - g.holdStart));
  if (g.holder > 1)
    return {
      city,
      danger: true,
      title: "Retake " + city.name + " · " + seconds + "s left",
      message: "Break the enemy hold before time runs out or your run ends.",
    };
  return {
    city,
    danger: false,
    title:
      g.holder === 1
        ? "Hold " + city.name + " · " + seconds + "s to win"
        : "Capture " + city.name + " · Hold for 60s",
    message:
      g.holder === 1
        ? "Losing the beacon resets your timer. A rival can win it too."
        : "If a rival holds the beacon for 60 seconds, your run ends.",
  };
}
export function objectiveText(g) {
  if (g.lastWave) return "Survival · Final wave";
  if (g.objective === "survival") return "Survival · Wave " + g.waves + "/6";
  if (g.objective === "hill") return "King of the Hill";
  return g.regions
    ? g.phase === g.regions
      ? "Outer realm"
      : "Region " + (g.phase + 1) + " / " + g.regions
    : "Conquest";
}
export function eventDescription(g) {
  const inbound = g.units.find((u) => u.raid);
  if (inbound)
    return (
      "Outer raid · " +
      inbound.n +
      " troops heading to " +
      inbound.to.name +
      " · View World"
    );
  if (!g.lands.some((c) => c.owner > 1)) {
    const last = g.units.find((u) => u.owner > 1);
    if (last) return "Enemy troops still marching to " + last.to.name;
  }
  return g.noticeUntil > g.time ? g.notice : "";
}

export function readBestRun(value) {
  try {
    const best = JSON.parse(value);
    if (
      Number.isSafeInteger(best?.stage) && best.stage > 0 &&
      (best.seconds === null ||
        (Number.isSafeInteger(best.seconds) && best.seconds >= 0))
    ) return best;
  } catch {
    return null;
  }
  return null;
}

export function newBestRun(game, best) {
  const { stage, mapArrival } = game;
  const seconds = stage === 1 ? 0 : mapArrival == null ? null : Math.round(mapArrival);
  if (
    !best || stage > best.stage ||
    (stage === best.stage && seconds !== null &&
      (best.seconds === null || seconds < best.seconds))
  ) return { stage, seconds };
  return null;
}

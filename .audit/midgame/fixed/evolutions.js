export const candidates = [
  [
    1,
    "Second Wind",
    ["bloodlust", "reinforcement"],
    "Win a defense with 5 or fewer left",
    "After a successful defense, return 25% of friendly losses there after 3s if still owned.",
  ],
  [
    2,
    "Turncoats",
    ["bloodlust", "rally"],
    "Capture 3 enemy countries",
    "Send 20% of defeated defenders to your weakest border, capped at 12 per capture.",
  ],
  [
    3,
    "Siege Engineers",
    ["march", "fortress"],
    "Take an enemy capital",
    "A march lasting at least 5s ignores half the target’s positive defense bonus.",
  ],
  [
    4,
    "Blitz",
    ["march", "momentum"],
    "Capture 3 countries in 8s",
    "At combo 3, double outgoing march speed for 5s, once per chain.",
  ],
  [
    5,
    "Pincer",
    ["march", "frontline"],
    "Hit one target from 2 sources within 2s",
    "The second distinct source gains 25% attack, once per target per 8s.",
  ],
  [
    6,
    "Breakthrough",
    ["momentum", "rally"],
    "Capture 2 neighboring enemy countries in 6s",
    "The next attack from a freshly taken country within 5s leaves 6 bonus defenders behind.",
  ],
  [
    7,
    "Field Hospital",
    ["fortress", "reinforcement"],
    "Reinforce 3 threatened countries",
    "A fortified country recovers 20% of friendly troops lost in nearby march collisions, up to 10 every 5s.",
  ],
  [
    8,
    "Iron Curtain",
    ["fortress", "frontline"],
    "Hold 3 border countries for 30s",
    "Before a lethal hit, one adjacent fortified ally sends up to 10 surplus troops instantly, keeping 10. Cooldown 15s.",
  ],
  [
    9,
    "Redoubt",
    ["fortress", "reserve"],
    "Survive a capital attack",
    "First lethal hit on your capital per map summons 25 defenders before resolution.",
  ],
  [
    10,
    "Entrenchment",
    ["fortress", "rally"],
    "Hold a captured star for 30s",
    "A first capture starts halfway through the Fortress timer.",
  ],
  [
    11,
    "Countermarch",
    ["reinforcement", "momentum"],
    "Retake a loss within 10s",
    "For 8s after losing land, marches to retake it travel at triple speed.",
  ],
  [
    12,
    "Lifeline",
    ["reinforcement", "reserve"],
    "Save a country with reinforcements arriving within 3s before impact",
    "The first reinforcement into a threatened country adds 8 troops, once per country per map.",
  ],
  [
    13,
    "Relief Column",
    ["reinforcement", "muster"],
    "Send 60 troops to allies",
    "Every third recruitment pulse directs its bonus recruits to the most threatened friendly country if one exists.",
  ],
  [
    14,
    "Evacuation",
    ["scorched", "reserve"],
    "Lose a star and still win",
    "On losing a star, recover up to 15 actual defender casualties at your nearest remaining country.",
  ],
  [
    15,
    "Firebreak",
    ["scorched", "frontline"],
    "Repel 3 attacks",
    "Enemies departing a country you scorched move at half speed for their first 3s.",
  ],
  [
    16,
    "Ambush",
    ["scorched", "march"],
    "Recapture 2 different countries",
    "Attacking your own scorched land removes up to 8 defenders before combat, once per loss.",
  ],
  [
    17,
    "Partisans",
    ["scorched", "empire"],
    "Win after losing 3 countries",
    "When a scorch expires under enemy control, 5 troops desert to your nearest country, leaving at least 1 behind.",
  ],
  [
    18,
    "War Bonds",
    ["industry", "empire"],
    "Own 3 stars at once",
    "Each collected map coin gives 4 troops to each owned star, up to 3 stars.",
  ],
  [
    19,
    "Arsenal",
    ["industry", "reserve"],
    "Send 50 troops in one order from a star",
    "Each star stores 1 charge per 10s, max 3. Its next attack spends them for 5 extra troops each.",
  ],
  [
    20,
    "Caravan",
    ["industry", "reinforcement"],
    "Reinforce 2 different stars",
    "Every 12s each safe star sends 5 real surplus troops to the weakest border, retaining 15.",
  ],
  [
    21,
    "Golden Age",
    ["industry", "momentum"],
    "Capture 2 stars within 20s",
    "Taking a new star doubles star recruitment for 8s. Refresh duration only.",
  ],
  [
    22,
    "Conscription",
    ["muster", "empire"],
    "Own 8 countries",
    "Every fourth recruitment pulse grants 1 extra troop per owned country, distributed among the 3 weakest.",
  ],
  [
    23,
    "Militia",
    ["muster", "frontline"],
    "Defend 2 countries below 10 troops",
    "Recruitment pulses add 3 extra troops to border garrisons below 10.",
  ],
  [
    24,
    "Expedition",
    ["reserve", "march"],
    "Capture a country in the opening 10s",
    "The first 2 attacks each map leave a free 8-troop reserve at their source.",
  ],
  [
    25,
    "Standard Bearer",
    ["reserve", "rally"],
    "Capture a star before any other country",
    "Each newly claimed star grants its first departing hero an escort of 10 troops.",
  ],
  [
    26,
    "Mage Ward",
    ["fortress", "industry"],
    "Defeat a Mage with an Archer",
    "A fortified star cancels the opposing hero’s matchup advantage while defending.",
  ],
  [
    27,
    "Extraction",
    ["reinforcement", "rally"],
    "Capture an enemy hero",
    "Once per map, rescue one stationed hero from a falling castle to your nearest surviving castle.",
  ],
  [
    28,
    "Duelist",
    ["bloodlust", "reserve"],
    "Win 3 favorable hero matchups",
    "Winning a favorable matchup restores up to 10 troops lost in that fight to the victorious army.",
  ],
  [
    29,
    "Spoils of Battle",
    ["bloodlust", "empire"],
    "Win a world event",
    "After an event, return 20% of your own event casualties to your capital or strongest surviving country, capped at 30.",
  ],
  [
    30,
    "Last Push",
    ["momentum", "frontline"],
    "Reach a 5-capture combo",
    "At combo 5, reset the timed Rally ability if learned, once per chain.",
  ],
].map(([id, name, ingredients, feat, effect]) => ({
  id,
  name,
  ingredients,
  feat,
  effect,
}));

export const comboWindow = 8;
const chainRecruits = { 3: 5, 5: 10 };
const hospital = { radius: 150, capacity: 10, seconds: 5, share: 0.2 };
const scorchSeconds = 5;
const chargeSeconds = 10;
export const active = (g, id) =>
  !g.background && g.activeEvolutions?.includes(id);
export function feat(g, id) {
  if (g.background || (g.sweep && !g.ends)) return;
  g.feats ??= [];
  if (!g.feats.includes(id)) g.feats.push(id);
}
export function trigger(g, id, message) {
  g.lastTrigger = candidates[id - 1].name + " " + message;
}
export const fortified = (g, c) => c.owner === 1 && g.time - c.heldSince >= 30;
const mine = (g) => g.lands.filter((c) => c.owner === 1);
const border = (c) => [...c.neighbors.values()].some((n) => n.owner > 1);
const weakest = (lands) => lands.sort((a, b) => a.n - b.n)[0];
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const nearest = (lands, c) =>
  lands.sort((a, b) => distance(a, c) - distance(b, c))[0];
const incoming = (g, c) =>
  g.units.reduce((n, u) => n + (u.owner > 1 && u.to === c ? u.n : 0), 0);
function add(g, id, c, n) {
  if (!c || !n) return;
  c.n += n;
  trigger(g, id, "added " + n + " troops at " + (c.name ?? "the army"));
}
function tally(g, key, n = 1) {
  g.stats ??= {};
  return (g.stats[key] = (g.stats[key] ?? 0) + n);
}

export function depart(g, u) {
  if (g.background) return;
  const { from, to, n, owner } = u;
  u.departed = g.time;
  if (owner !== 1) {
    if (active(g, 15) && from.scorchedByPlayer > g.time) {
      u.slowUntil = g.time + 3;
      trigger(g, 15, "halved march speed for 3s");
    }
    return;
  }
  if (from.star && n >= 50 && !g.caravanOrder) feat(g, 19);
  if (to.owner === 1) {
    if (!g.caravanOrder && tally(g, "sent", n) >= 60) feat(g, 13);
    return;
  }
  if (active(g, 6) && g.time <= from.breakthroughUntil) {
    delete from.breakthroughUntil;
    add(g, 6, from, 6);
  }
  if (tally(g, "expeditions") <= 2 && active(g, 24)) add(g, 24, from, 8);
  if (active(g, 19) && from.star && from.charges) {
    add(g, 19, u, 5 * from.charges);
    from.charges = 0;
  }
  if (from.escort && u.hero) {
    if (active(g, 25)) add(g, 25, u, 10);
    from.escort = false;
  }
}
export function speedFactor(g, u) {
  if (u.owner !== 1) return u.slowUntil > g.time ? 0.5 : 1;
  if (active(g, 11) && u.to.owner !== 1 && g.time - u.to.lostAt < 8) {
    if (!u.counter) {
      trigger(g, 11, "tripled march speed toward " + u.to.name);
      u.counter = true;
    }
    return 3;
  }
  return active(g, 4) && g.blitzUntil > g.time ? 2 : 1;
}
export function intercept(g, u, loss) {
  if (!active(g, 7) || !loss || u.owner !== 1) return;
  const c = nearest(
    mine(g).filter((c) => fortified(g, c)),
    u,
  );
  if (!c || distance(c, u) > hospital.radius) return;
  if (!(c.hospitalUntil > g.time)) {
    c.hospitalUntil = g.time + hospital.seconds;
    c.saved = 0;
  }
  const saved = Math.min(
    hospital.capacity - c.saved,
    Math.floor(loss * hospital.share),
  );
  c.saved += saved;
  add(g, 7, c, saved);
}
export function beforeCombat(g, u, c) {
  let power = u.power ?? 100;
  if (g.background || u.owner !== 1) return power;
  if (active(g, 16) && c.scorchedByPlayer > g.time && !c.ambushed) {
    const n = Math.min(8, c.n);
    c.n -= n;
    c.ambushed = true;
    trigger(g, 16, "removed " + n + " defenders");
  }
  if (u.from) {
    if (c.hitFrom && c.hitFrom !== u.from && g.time - c.hitAt <= 2) {
      feat(g, 5);
      if (active(g, 5) && !(c.pincerUntil > g.time)) {
        c.pincerUntil = g.time + 8;
        power *= 1.25;
        trigger(g, 5, "increased attack by 25%");
      }
    }
    c.hitAt = g.time;
    c.hitFrom = u.from;
  }
  return power;
}
export function siege(g, u, bonus) {
  if (
    active(g, 3) &&
    u.owner === 1 &&
    bonus > 0 &&
    (u.arrivedAt ?? g.time) - u.departed >= 5
  ) {
    trigger(g, 3, "ignored " + bonus / 2 + "% defense");
    return bonus / 2;
  }
  return bonus;
}
export function guard(g, c, attack, strength) {
  if (c.owner !== 1 || attack <= strength) return;
  if (active(g, 9) && c.capital && !g.redoubt) {
    g.redoubt = true;
    add(g, 9, c, 25);
    return;
  }
  if (active(g, 8) && !(g.curtainUntil > g.time)) {
    const ally = [...c.neighbors.values()].find(
      (n) => fortified(g, n) && n.n > 10,
    );
    if (!ally) return;
    const n = Math.min(10, ally.n - 10);
    ally.n -= n;
    add(g, 8, c, n);
    g.curtainUntil = g.time + 15;
  }
}
export function reinforceArrival(g, u, c) {
  if (g.background || u.owner !== 1 || c.owner !== 1 || u.caravan) return;
  if (c.star && !c.reinforcedStar) {
    c.reinforcedStar = true;
    if (tally(g, "starsHelped") >= 2) feat(g, 20);
  }
  c.reliefAt = g.time;
  c.reliefSize = u.n;
  if (incoming(g, c) && !c.helped) {
    c.helped = true;
    if (tally(g, "helped") >= 3) feat(g, 7);
    if (active(g, 12)) add(g, 12, c, 8);
  }
}
export function defended(g, c, loss, attack, strength, initial) {
  if (g.background || c.owner !== 1) return;
  if (c.n <= 5) feat(g, 1);
  if (c.capital) feat(g, 9);
  if (tally(g, "defenses") >= 3) feat(g, 15);
  if (c.n < 10 && !c.lowDefense) {
    c.lowDefense = true;
    if (tally(g, "low") >= 2) feat(g, 23);
  }
  if (
    g.time - c.reliefAt <= 3 &&
    attack >
      Math.floor((strength * Math.max(0, initial - c.reliefSize)) / initial)
  )
    feat(g, 12);
  c.reliefSize = 0;
  if (active(g, 1) && loss >= 4) {
    (c.returns ??= []).push({ at: g.time + 3, n: Math.floor(loss / 4) });
  }
}
function chain(g, c) {
  const combo = (g.combo ??= { count: 0, best: 0 });
  if (g.time - combo.last > comboWindow) combo.count = 0;
  combo.last = g.time;
  combo.count++;
  combo.best = Math.max(combo.best, combo.count);
  c.n += chainRecruits[combo.count] ?? 0;
  if (combo.count === 3) {
    if (active(g, 4)) {
      g.blitzUntil = g.time + 5;
      trigger(g, 4, "doubled speed for 5s");
    }
  }
  if (combo.count === 5) {
    feat(g, 30);
    if (active(g, 30) && g.factions[1].level >= 3) {
      g.cooldown.rally = 0;
      trigger(g, 30, "readied Rally");
    }
  }
}
function territory(g) {
  const lands = mine(g);
  if (lands.length >= 8) feat(g, 22);
  if (lands.filter((c) => c.star).length >= 3) feat(g, 18);
}
export function conquered(g, c, previous, wasCapital, defenders, first) {
  if (g.background || g.sweep) return;
  if (previous === 1) {
    c.lostAt = g.time;
    delete c.borderSince;
    delete c.reliefAt;
    c.charges = 0;
    delete c.nextCharge;
    delete c.returns;
    delete c.breakthroughUntil;
    c.escort = false;
    c.scorchedByPlayer = Math.max(c.blockedUntil, g.time + scorchSeconds);
    c.ambushed = false;
    tally(g, "losses");
    if (c.star) {
      g.lostStar = true;
      if (active(g, 14))
        add(g, 14, nearest(mine(g), c), Math.min(15, defenders));
    }
  }
  if (c.owner !== 1) return;
  c.takenAt = g.time;
  c.scorchedByPlayer = 0;
  c.breakthroughUntil = g.time + 5;
  if (g.time <= 10) feat(g, 24);
  if (g.time - c.lostAt <= 10) feat(g, 11);
  if (c.lostAt != null && !c.retaken) {
    c.retaken = true;
    if (tally(g, "retakes") >= 2) feat(g, 16);
  }
  if (previous > 1) {
    if (tally(g, "enemy") >= 3) feat(g, 2);
    if (wasCapital) feat(g, 3);
    if ([...c.neighbors.values()].some((n) => g.time - n.enemyTakenAt <= 6))
      feat(g, 6);
    c.enemyTakenAt = g.time;
    if (active(g, 2))
      add(
        g,
        2,
        weakest(mine(g).filter(border)),
        Math.min(12, Math.floor(defenders / 5)),
      );
  }
  if (tally(g, "captures") === 1 && c.star) feat(g, 25);
  territory(g);
  if (!first) return;
  if (previous > 1 || defenders > 0) chain(g, c);
  (g.captureTimes ??= []).push(g.time);
  if (g.time - g.captureTimes.at(-3) <= 8) feat(g, 4);
  if (active(g, 10)) {
    c.heldSince -= 15;
    trigger(g, 10, "advanced fortification by 15s");
  }
  if (c.star) {
    c.escort = true;
    if (g.time - g.lastStar <= 20) feat(g, 21);
    g.lastStar = g.time;
    if (active(g, 21)) {
      g.goldenUntil = g.time + 8;
      trigger(g, 21, "doubled star recruitment for 8s");
    }
  }
}
export function winFeats(g) {
  if (g.lostStar) feat(g, 14);
  if (g.stats?.losses >= 3) feat(g, 17);
}
export function coinBonus(g) {
  if (!active(g, 18)) return;
  const stars = mine(g)
    .filter((c) => c.star)
    .slice(0, 3);
  for (const c of stars) c.n += 4;
  if (stars.length)
    trigger(
      g,
      18,
      "added " + 4 * stars.length + " troops across " + stars.length + " stars",
    );
}
export function eventOutcome(g, won, losses) {
  if (won) feat(g, 29);
  if (active(g, 29)) {
    const lands = mine(g);
    add(
      g,
      29,
      lands.find((c) => c.capital) ?? lands.sort((a, b) => b.n - a.n)[0],
      Math.min(30, Math.floor(losses / 5)),
    );
  }
}
export function evolutionTime(g) {
  if (g.background) return;
  if (g.combo && g.time - g.combo.last > comboWindow) g.combo.count = 0;
  for (const c of g.lands) {
    if (c.scorchedByPlayer && g.time >= c.scorchedByPlayer) {
      delete c.scorchedByPlayer;
      if (active(g, 17) && c.owner > 1) {
        const target = nearest(mine(g), c);
        if (target) {
          const n = Math.max(0, Math.min(5, c.n - 1));
          c.n -= n;
          add(g, 17, target, n);
        }
      }
    }
    if (c.owner !== 1) continue;
    while (c.returns?.[0]?.at <= g.time) {
      const { n } = c.returns.shift();
      if (active(g, 1)) add(g, 1, c, n);
    }
    if (c.star && g.time - c.takenAt >= 30) feat(g, 10);
  }
}
export function pulse(g, dispatch) {
  if (g.background) return;
  territory(g);
  const lands = mine(g);
  const borders = lands.filter(border);
  if (
    borders.filter((c) => g.time - (c.borderSince ??= g.time) >= 30).length >= 3
  )
    feat(g, 8);
  for (const c of lands) {
    if (!border(c)) delete c.borderSince;
    if (c.blockedUntil > g.time) continue;
    if (active(g, 23) && c.n < 10 && border(c)) add(g, 23, c, 3);
    if (!c.star) continue;
    if (
      active(g, 19) &&
      g.time >= (c.nextCharge ?? (c.takenAt ?? 0) + chargeSeconds)
    ) {
      c.nextCharge = g.time + chargeSeconds;
      if ((c.charges ?? 0) < 3) {
        c.charges = (c.charges ?? 0) + 1;
        trigger(
          g,
          19,
          "stored charge " + c.charges + " at " + (c.name ?? "the army"),
        );
      }
    }
    if (
      active(g, 20) &&
      g.tick % 12 === 0 &&
      !border(c) &&
      !incoming(g, c) &&
      c.n >= 20
    ) {
      const to = weakest(borders);
      if (to) {
        g.caravanOrder = true;
        dispatch(g, c, to, 5);
        delete g.caravanOrder;
        g.units.at(-1).caravan = true;
        trigger(g, 20, "sent 5 to " + to.name);
      }
    }
  }
  if (active(g, 22) && g.tick % 4 === 0) {
    const targets = lands.sort((a, b) => a.n - b.n).slice(0, 3);
    for (let i = 0; i < lands.length; i++) targets[i % targets.length].n++;
    if (lands.length) trigger(g, 22, "distributed " + lands.length + " troops");
  }
  if (active(g, 13) && g.tick % 3 === 0) {
    const target = lands
      .filter((c) => incoming(g, c))
      .sort((a, b) => incoming(g, b) - b.n - (incoming(g, a) - a.n))[0];
    if (target) add(g, 13, target, lands.length);
  }
}

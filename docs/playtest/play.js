import { beginTruce } from "./truce.js";
import { purchases, purchase } from "./progression.js";
window.play = (v, seed, cap) => {
  let state = seed;
  const reset = (n) => (state = (seed * 17389 + n * 2654435761) >>> 0);
  Math.random = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  dialog.close();
  board.setPointerCapture = () => {};
  draw();
  for (const key of [
    "drawImage",
    "fill",
    "stroke",
    "fillRect",
    "clearRect",
    "strokeRect",
    "fillText",
    "strokeText",
  ])
    ctx[key] = () => {};
  const challenge = v.startsWith("bare") || v === "abilities";
  const mode = v.replace(/^bare/, "").toLowerCase() || v;
  const ranks = {};
  if (mode === "army1") ranks.army = 1;
  if (mode === "army5" || mode === "training") ranks.army = 5;
  if (mode === "training") Object.assign(ranks, { speed: 5, recruitment: 5 });
  if (mode === "full" || v === "casualfull")
    for (const k of [
      ...groups.Military,
      ...groups.Logistics,
      ...groups.Command,
    ])
      ranks[k] = purchases[k].prices.length;
  if (v.startsWith("shop-")) {
    const k = v.slice(5);
    ranks[k] = purchases[k].prices.length;
  }
  progress = profile(JSON.stringify({ ranks }));
  const officer = Math.max(
    0,
    officers.findIndex((o) => o.name === v),
  );
  reset(1);
  loadMap(
    v === "jump" ? createMap10Campaign() : create(null, { progress, officer }),
  );

  if (v.startsWith("event")) {
    const [, name, share, delay] = v.split("-");
    setup(game, name);
    const t = game.truce;
    beginTruce(game);
    slider.value = share;
    draw();
    const pledges = [];
    for (let i = 0; t.phase === "active"; i++) {
      if (
        i === Number(delay) * 40 ||
        (name === "toll" && (i === 440 || i === 840))
      ) {
        const before = game.home.n;
        gesture(game.home, t.site);
        pledges.push(before - game.home.n);
      }
      step(game, 0.025);
    }
    return [
      {
        map: 1,
        phase: 0,
        outcome: t.winner === 1 ? "win" : "lost or tied",
        pledges,
        history: t.history,
        scores: t.scores,
        winner: t.winner,
        hp: t.hp,
        time: t.time,
      },
    ];
  }
  const rows = [];
  const priority = (
    v === "defense"
      ? "frontline fortress empire reinforcement scorched"
      : v === "economy"
        ? "muster empire industry fortress rally"
        : "rally reserve muster bloodlust march empire frontline industry momentum fortress reinforcement scorched"
  ).split(" ");
  if (v.startsWith("pick-")) priority.unshift(...v.split("-").slice(1));
  const weight = (k) =>
    v.startsWith("pick-") && v.split("-").includes(k)
      ? 30
      : priority.includes(k)
        ? 14 - priority.indexOf(k)
        : 3;
  function point(c) {
    const r = board.getBoundingClientRect();
    return [r.left + x0 + c.x * scale, r.top + y0 + c.y * scaleY];
  }
  function gesture(a, b) {
    let [x, y] = point(a),
      [u, w] = point(b);
    if (v.toLowerCase().includes("casual")) {
      const jitter = () => Math.random() * 36 - 18;
      x += jitter();
      y += jitter();
      u += jitter();
      w += jitter();
    }
    if (document.elementFromPoint(x, y) !== board) return;
    for (const [type, l] of [
      ["down", 0],
      ["move", 0.5],
      ["move", 1],
      ["up", 1],
    ])
      board.dispatchEvent(
        new PointerEvent("pointer" + type, {
          isPrimary: true,
          pointerId: 1,
          button: 0,
          buttons: type === "up" ? 0 : 1,
          clientX: x + (u - x) * l,
          clientY: y + (w - y) * l,
          bubbles: true,
        }),
      );
  }
  while (game.stage <= cap) {
    if (v.startsWith("evo")) game.activeEvolutions = [+v.slice(3)];
    const g = game,
      f = g.factions[1],
      mine = () =>
        g.lands.filter((c) => c.owner === 1).sort((a, b) => b.n - a.n);
    map.paint = () => {};
    if (outerMap) outerMap.paint = () => {};
    const row = {
      map: g.stage,
      phase: g.phase,
      mode: g.objective,
      rule: g.rule,
      start: g.home.n,
      orders: 0,
      miss: 0,
      abilities: 0,
      picks: [],
      low: 99,
      peak: 0,
    };
    rows.push(row);
    slider.value = g.objective === "survival" && v !== "greedy" ? 50 : 75;
    draw();
    let next = 0,
      stuck = 0;
    const incidents = new Set(),
      initial = g.income.pickups;
    function advance(n) {
      for (let i = 0; i < n; i++) {
        step(g, 0.025);
        if (
          /^(Eruption|Golden age|Gold rush|Rebellion|Outer raid)/.test(g.notice)
        )
          incidents.add(g.notice);
        g.impacts.length = 0;
        if (
          g.ends !== null ||
          g.truce?.phase === "briefing" ||
          g.truce?.phase === "result"
        )
          break;
      }
    }
    function dragOrder(a, b) {
      draw();
      const before = a.n;
      gesture(a, b);
      if (a.n === before) row.miss++;
      else row.orders++;
    }
    while (true) {
      if (g.truce) {
        const t = g.truce;
        const abstain =
          challenge || (g.objective === "survival" && v !== "greedy");
        beginTruce(g, abstain);
        draw();
        let gate = -1;
        while (t.phase === "active") {
          if (
            !abstain &&
            mine()[0]?.n >= 8 &&
            (t.type === "toll" ? Math.floor(t.time / 10) > gate : t.time < 8)
          ) {
            gate = Math.floor(t.time / 10);
            dragOrder(mine()[0], t.site);
          }
          advance(52);
        }
        if (t.winner === 1 && t.chest)
          claimLegendary(g, t.chest.sort((a, b) => weight(b) - weight(a))[0]);
        row.event = [
          t.type,
          t.winner,
          t.reward,
          t.scores.find((s) => s.id === 1)?.losses,
        ];
        g.truce = null;
        draw();
      }
      while (f.xp >= f.need && (!g.sweep || g.ends) && g.ends !== false) {
        const offers = campaignOffers(g);
        levelUp(f);
        if (v === "abilities") f.level++;
        if (!challenge) {
          const { key, rank } = offers.sort(
            (a, b) =>
              weight(b.key) * Math.sqrt(b.rank) -
              weight(a.key) * Math.sqrt(a.rank),
          )[0];
          upgrade(g, 1, key, rank);
          row.picks.push(key + "+" + rank);
        }
      }
      if (g.ends !== null || g.time > 300 || stuck > 8) break;
      if (g.sweep) {
        advance(40);
        continue;
      }
      if (g.time + 0.001 >= next) {
        const ours = mine(),
          foes = g.lands.filter((c) => c.owner !== 1),
          a = ours[stuck % ours.length] || ours[0];
        row.peak = Math.max(row.peak, ours.length);
        row.low = Math.min(row.low, ours.length);
        const hostile = g.units.filter((u) => u.owner > 1 && u.to.owner === 1);
        if (
          (!challenge || v === "abilities") &&
          v !== "cards" &&
          (useAbility(g, "rally") ||
            (hostile.length && useAbility(g, "freeze")))
        )
          row.abilities++;
        else if (a && a.n >= 10) {
          const guard =
            g.objective === "survival"
              ? g.home
              : g.objective === "hill"
                ? g.beacon
                : null;
          const threats = hostile
            .filter((u) => u.n >= u.to.n - 3)
            .sort((a, b) => b.n - a.n);
          const target = threats.find(
            (u) => u.to !== a && (u.to === guard || u.n > 15),
          )?.to;
          let best = -Infinity,
            b = target;
          if (!b)
            for (const c of foes) {
              if (
                g.units.some(
                  (u) => u.owner === 1 && u.to === c && u.n > c.n + 3,
                )
              )
                continue;
              const d = Math.hypot(a.x - c.x, a.y - c.y);
              const score =
                (c.owner ? 29 : 0) +
                (c.star ? 13 : 0) +
                (c === guard ? 42 : 0) -
                d * 0.085 -
                c.n -
                (c.n + 3 > a.n * 0.75 ? 65 : 0);
              if (score > best) {
                best = score;
                b = c;
              }
            }
          if (
            guard?.owner === 1 &&
            a !== guard &&
            guard.n < (g.objective === "survival" ? 85 : 45)
          )
            b = guard;
          if (
            g.objective === "survival" &&
            v !== "greedy" &&
            a === guard &&
            g.time &&
            a.n < 125
          ) {
            if (ours[1]?.n > 9) dragOrder(ours[1], a);
          } else if (
            a === guard &&
            a.n < 50 &&
            ours.length > 1 &&
            ours[1].n > 10
          )
            dragOrder(ours[1], a);
          else if (
            b &&
            (!g.time ||
              target ||
              b.owner === 1 ||
              a.n >= 22 ||
              a.n * 0.75 > b.n + 2)
          )
            dragOrder(a, b);
        }
        next =
          g.time +
          (v.toLowerCase().includes("casual")
            ? 2 + Math.random() * 1.7
            : v === "slow"
              ? 2.4
              : 1.15) +
          Math.random() * 0.55;
      }
      if (!running && !g.time) {
        stuck++;
        next = 0;
        continue;
      }
      advance(8);
    }
    Object.assign(row, {
      incidents: [...incidents],
      cacheCoins: g.income.pickups - initial,
      trigger: g.lastTrigger,
      waves: g.waves,
      seconds: +g.time.toFixed(1),
      level: f.level,
      build: { ...f.build },
      outcome:
        g.ends === true
          ? "win"
          : g.ends === false
            ? "loss"
            : stuck > 8
              ? "blocked"
              : "timeout",
      hold: g.holder === 1 ? Math.round(g.time - g.holdStart) : 0,
      blue: mine().length,
      enemies: g.lands.filter((c) => c.owner > 1).length,
    });
    if (
      !g.ends ||
      (g.stage === cap && g.phase === g.regions) ||
      (v === "jump" && g.phase === g.regions)
    )
      break;
    if (g.phase === g.regions) clearMap(g, g.stage - 1);
    if (v === "earned" && g.phase === g.regions) {
      row.bought = [];
      for (const key of [
        "army",
        "recruitment",
        "speed",
        "academy",
        "quartermaster",
        "defense",
        "fortune",
        "industry",
        "reinforcement",
        "cooldown",
        "spoils",
      ]) {
        while (purchase(progress, key)) row.bought.push(key);
      }
      row.bank = progress.coins;
    }
    reset(
      (g.stage + (g.phase === g.regions ? 1 : 0)) * 100 +
        (g.phase === g.regions ? 0 : g.phase + 1),
    );
    loadMap(create(g));
  }
  return rows;
};

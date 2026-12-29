function unlock(name, cost, detail, requires = "quartermaster") {
  return { name, prices: [cost], detail, requires };
}

export const logisticsPurchases = {
  reserveDoctrine: unlock(
    "Reserve doctrine",
    100,
    "Set the minimum garrison held back by automatic orders.",
  ),
  network: unlock(
    "Intelligence network",
    125,
    "Direct spare troops toward incoming attacks before quiet borders.",
  ),
  balance: unlock(
    "Balanced distribution",
    225,
    "Supply the weakest front first, counting troops already on the way.",
  ),
  protected: unlock(
    "Protected territory",
    90,
    "Exclude chosen countries from automatic withdrawals.",
  ),
  regions: unlock(
    "Regional command",
    400,
    "Assign countries to three regions with independent dispatch rates.",
  ),
  emergency: unlock(
    "Emergency mobilization",
    275,
    "Send the entire surplus when defenders would be overrun. Overrides pins and routes.",
  ),
  doctrines: unlock(
    "Field doctrines",
    300,
    "Choose balanced, defensive, aggressive, industrial or objective priorities.",
  ),
  rallyPoint: unlock(
    "Rally point",
    180,
    "Collect fresh recruits at a friendly country while keeping existing garrisons.",
  ),
  routes: unlock(
    "Supply routes",
    160,
    "Link friendly countries into supply chains. Each stop forwards surplus every five seconds.",
  ),
  advance: unlock(
    "Frontline advance",
    250,
    "Extend a supply line when its endpoint captures a country. Pinned targets advance too.",
    "routes",
  ),
  standing: unlock(
    "Standing orders",
    150,
    "Tell each country to hold, accumulate reinforcements, or reinforce the front.",
  ),
  strategic: unlock(
    "Strategic reserves",
    240,
    "Build a reserve at one country that releases surplus only when allies are attacked.",
  ),
};

export function logistics(g) {
  return (g.logistics ??= {
    reserve: 15,
    doctrine: "Standard",
    groups: [25, 50, 75],
    orders: new Map(),
    rally: null,
    depot: null,
    baseline: new Map(),
  });
}

export function logisticsCapture(g, c, id, from) {
  if (!g.logistics && !g.progress.ranks.advance) return;
  const plan = logistics(g);
  if (c.owner === 1) {
    plan.orders.delete(c);
    plan.baseline.delete(c);
    if (plan.rally === c) plan.rally = null;
    if (plan.depot === c) plan.depot = null;
    for (const order of plan.orders.values())
      if (order.route === c) order.route = null;
  }
  const { ranks } = g.progress;
  if (
    id !== 1 ||
    from?.owner !== 1 ||
    !ranks.advance ||
    !ranks.routes ||
    g.sweep
  )
    return;
  if (ranks.priority && g.priority === from) g.priority = c;
  if (
    [...plan.orders.values()].some((order) => order.route === from) &&
    !plan.orders.get(from)?.route
  )
    plan.orders.set(from, { ...plan.orders.get(from), route: c });
}

export function reinforce(g, dispatch) {
  const { auto, ranks } = g.progress;
  if (!auto || !ranks.quartermaster || g.background) return;
  const plan = logistics(g);
  const reserve = ranks.reserveDoctrine ? plan.reserve : 15;
  const doctrine = ranks.doctrines ? plan.doctrine : "Standard";
  const pin = ranks.priority && g.priority?.owner === 1 ? g.priority : null;
  const rally = ranks.rallyPoint && plan.rally?.owner === 1 ? plan.rally : null;
  const depot = ranks.strategic && plan.depot?.owner === 1 ? plan.depot : null;
  const objective =
    g.objective === "hill"
      ? g.beacon
      : g.objective === "survival"
        ? g.home
        : null;
  const inbound = new Map(),
    hostile = new Map();
  for (const u of g.units) {
    const totals = u.owner === 1 ? inbound : hostile;
    totals.set(u.to, (totals.get(u.to) ?? 0) + u.n);
  }
  const friendly = g.lands.filter((c) => c.owner === 1);
  const borders = new Set(
    friendly.filter((c) => [...c.neighbors.values()].some((n) => n.owner > 1)),
  );
  const threats = friendly.filter((c) => hostile.has(c));
  const strength = (c) => c.n + (inbound.get(c) ?? 0) - (hostile.get(c) ?? 0);
  const posture = (c) => ranks.standing && plan.orders.get(c)?.posture;
  const fronts = friendly.filter(
    (c) => borders.has(c) || hostile.has(c) || posture(c) === "Accumulate",
  );
  const industry = friendly.filter((c) => c.star);
  for (const from of friendly) {
    const order = plan.orders.get(from);
    const group = ranks.regions && order?.group;
    const percent = group ? plan.groups[group - 1] : auto;
    if (
      !percent ||
      hostile.has(from) ||
      (ranks.protected && order?.protected) ||
      ["Hold", "Accumulate"].includes(posture(from))
    )
      continue;
    const route =
      ranks.routes && order?.route?.owner === 1 ? order.route : null;
    if (!route && (borders.has(from) || inbound.has(from)) && from !== depot)
      continue;
    const urgent = ranks.emergency && threats.filter((c) => strength(c) < 0);
    const crisis = urgent?.length > 0;
    let targets = fronts;
    let floor = reserve;
    if (crisis) targets = urgent;
    else if (from === depot) targets = threats;
    else if (route) targets = [route];
    else if (from === pin || from === rally) continue;
    else if (pin) targets = [pin];
    else if ((ranks.network || doctrine === "Defensive") && threats.length)
      targets = threats;
    else if (rally && posture(from) !== "Reinforce") {
      targets = [rally];
      floor = Math.max(reserve, plan.baseline.get(from) ?? reserve);
    } else if (depot && !threats.length && posture(from) !== "Reinforce")
      targets = [depot];
    else if (doctrine === "Objective" && objective?.owner === 1)
      targets = [objective];
    else if (doctrine === "Industrial" && industry.length) targets = industry;
    else if (doctrine === "Aggressive" && fronts.length)
      targets = [fronts.reduce((a, b) => (a.n >= b.n ? a : b))];
    if (!targets.length || targets.includes(from)) continue;
    const n = Math.floor(((from.n - floor) * (crisis ? 100 : percent)) / 100);
    if (n <= 0) continue;
    const score = (c) => {
      if (
        crisis ||
        ranks.balance ||
        ["Balanced", "Defensive"].includes(doctrine)
      )
        return strength(c);
      return Math.hypot(c.x - from.x, c.y - from.y) + (inbound.get(c) ?? 0) * 5;
    };
    const to = targets.reduce((a, b) => (score(a) <= score(b) ? a : b));
    dispatch(g, from, to, n);
    inbound.set(to, (inbound.get(to) ?? 0) + n);
  }
}

export function mountLogistics(g, send) {
  document.getElementById("logistics-button")?.remove();
  document.getElementById("logistics-panel")?.remove();
  const { ranks } = g.progress;
  if (
    !ranks.quartermaster ||
    (!send && !Object.keys(logisticsPurchases).some((key) => ranks[key]))
  )
    return;
  const plan = logistics(g);
  const opener = document.createElement("button");
  opener.id = "logistics-button";
  opener.textContent = "Logistics";
  const panel = document.createElement("dialog");
  panel.id = "logistics-panel";
  panel.setAttribute("aria-label", "Logistics");
  document.getElementById("zoom").append(opener);
  document.body.append(panel);
  opener.onclick = () => {
    const lands = g.lands.filter((c) => c.owner === 1);
    if (!lands.length) return;
    panel.innerHTML =
      '<strong>Logistics</strong><p></p><div class="settings"></div><div class="district"></div><button>Return to map</button>';
    panel.querySelector("button").onclick = () => panel.close();
    const settings = panel.querySelector(".settings");
    const district = panel.querySelector(".district");
    const hints = [
      g.progress.auto
        ? "Dispatch every 5s · " + g.progress.auto + "%"
        : "Automatic dispatch off",
    ];
    if (ranks.priority && g.priority)
      hints.push("Pinned to " + g.priority.name);
    for (const key of ["network", "balance", "emergency", "advance"])
      if (ranks[key]) hints.push(logisticsPurchases[key].name);
    panel.querySelector("p").textContent = hints.join(" · ");
    function field(parent, title, input) {
      const label = document.createElement("label");
      label.append(title, input);
      parent.append(label);
    }
    function select(parent, title, choices, value, change) {
      const input = document.createElement("select");
      input.setAttribute("aria-label", title);
      for (const [index, item] of choices.entries())
        input.add(
          new Option(
            item?.name ?? item ?? "None",
            String(index),
            false,
            item === value,
          ),
        );
      input.onchange = () => change(choices[input.selectedIndex]);
      field(parent, title, input);
    }
    function slider(title, value, change) {
      const input = document.createElement("input");
      input.type = "range";
      input.step = 5;
      input.value = value;
      const text = document.createTextNode(title + value);
      input.oninput = () => {
        text.data = title + input.value;
        change(+input.value);
      };
      field(settings, text, input);
    }
    const id = (c) => (c ? g.lands.indexOf(c) : null);
    function change(key, value, c) {
      if (!send) return false;
      send({ type: "logistics", key, value, index: id(c) });
      return true;
    }
    if (send)
      slider("Dispatch % · ", g.progress.auto, (n) => change("auto", n));
    if (ranks.reserveDoctrine)
      slider(
        "Keep troops · ",
        plan.reserve,
        (n) => change("reserve", n) || (plan.reserve = n),
      );
    if (ranks.doctrines)
      select(
        settings,
        "Doctrine",
        [
          "Standard",
          "Balanced",
          "Defensive",
          "Aggressive",
          "Industrial",
          "Objective",
        ],
        plan.doctrine,
        (value) => change("doctrine", value) || (plan.doctrine = value),
      );
    if (ranks.rallyPoint)
      select(
        settings,
        "Rally recruits",
        [null, ...lands],
        plan.rally,
        (value) => {
          if (change("rally", id(value))) return;
          plan.rally = value;
          plan.baseline = new Map(lands.map((c) => [c, c.n]));
        },
      );
    if (ranks.strategic)
      select(
        settings,
        "Reserve depot",
        [null, ...lands],
        plan.depot,
        (value) => change("depot", id(value)) || (plan.depot = value),
      );
    if (ranks.regions)
      plan.groups.forEach((value, i) =>
        slider(
          "Region " + (i + 1) + " % · ",
          value,
          (n) => change("region" + i, n) || (plan.groups[i] = n),
        ),
      );
    function edit(c) {
      district.replaceChildren();
      const order = plan.orders.get(c) ?? {};
      plan.orders.set(c, order);
      if (ranks.regions)
        select(
          district,
          "Region",
          ["Default", "1", "2", "3"],
          String(order.group || "Default"),
          (value) =>
            change("group", Number(value) || 0, c) ||
            (order.group = Number(value) || 0),
        );
      if (ranks.protected) {
        const input = document.createElement("input");
        input.type = "checkbox";
        input.checked = !!order.protected;
        input.onchange = () =>
          change("protected", input.checked, c) ||
          (order.protected = input.checked);
        field(district, "Protect garrison", input);
      }
      if (ranks.standing)
        select(
          district,
          "Standing order",
          ["Default", "Hold", "Accumulate", "Reinforce"],
          order.posture ?? "Default",
          (value) => change("posture", value, c) || (order.posture = value),
        );
      if (ranks.routes) {
        const destinations = lands.filter((target) => {
          for (let next = target; next; next = plan.orders.get(next)?.route)
            if (next === c) return false;
          return true;
        });
        select(
          district,
          "Supply to",
          [null, ...destinations],
          order.route,
          (value) => change("route", id(value), c) || (order.route = value),
        );
      }
    }
    if (ranks.regions || ranks.protected || ranks.standing || ranks.routes) {
      select(settings, "Country", lands, lands[0], edit);
      edit(lands[0]);
    }
    panel.showModal();
  };
}

import { candidates } from "./evolutions.js";
import { recipe, status } from "./discovery.js";
import { dispatch, upgrade } from "./game.js";
import { startTruce } from "./truce.js";

export function setup(g, mode) {
  const home = g.lands.find((c) => c.owner === 1);
  const foe = g.lands.find((c) => c.owner > 1);
  if (!home || !foe || g.truce || g.sweep) return false;
  if (mode === "duel") {
    home.star = home.doubleStar = true;
    home.heldSince = g.time - 31;
    home.heroes = [
      { id: "lab-a", type: "archer" },
      { id: "lab-s", type: "soldier" },
    ];
    foe.heroes = [{ id: "lab-m", type: "mage" }];
    home.escort = true;
    home.n = 120;
    foe.n = 32;
  } else if (mode === "ward" || mode === "rescue") {
    const refuge = g.lands.find((c) => !c.owner);
    if (!refuge) return false;
    refuge.owner = 1;
    refuge.claimed.add(1);
    refuge.n = 40;
    home.star = true;
    home.doubleStar = false;
    home.heldSince = g.time - 31;
    home.heroes = [{ id: "lab-guard", type: "soldier" }];
    home.n = 30;
    foe.heroes = [{ id: "lab-invader", type: "mage" }];
    const troops = mode === "ward" ? 29 : 75;
    foe.n += troops;
    dispatch(g, foe, home, troops);
    Object.assign(g.units.at(-1), { x: home.x + 30, y: home.y });
  } else if (mode === "chain") {
    const targets = g.lands
      .filter((c) => !c.owner && !c.claimed.has(1))
      .slice(0, 5);
    if (targets.length < 5) return false;
    home.n += 250;
    g.factions[1].level = Math.max(3, g.factions[1].level);
    g.cooldown.rally = g.time + 30;
    for (const c of targets) {
      c.n = 5;
      dispatch(g, home, c, 50);
      Object.assign(g.units.at(-1), { x: c.x - 20, y: c.y });
    }
  } else if (mode === "defeat") {
    for (const c of g.lands.filter((c) => c.owner === 1)) {
      foe.n += c.n * 5 + 500;
      dispatch(g, foe, c, c.n * 5 + 500);
      Object.assign(g.units.at(-1), { x: c.x - 1, y: c.y });
    }
  } else startTruce(g, mode, true);
  return true;
}

export function openLab({ g, pool, action }) {
  const panel = document.createElement("dialog");
  panel.id = "lab";
  panel.innerHTML = `
    <div class="lab-row"><strong>Test upgrades</strong><button data-action="store">Permanent upgrades</button><button data-action="exit">Exit sandbox</button><button data-action="close" aria-label="Close tests">×</button></div>
    <div class="lab-row"><input type="search" placeholder="Search 30 evolutions" aria-label="Search evolutions" autofocus><button data-action="fresh">Start pool</button><button data-action="copy">Copy names</button><button data-action="resume">Load test save</button></div>
    <div class="lab-row"><select aria-label="Battle setup"><option value="duel">Hero duel</option><option value="ward">Mage attacks fortified star</option><option value="rescue">Falling star + refuge</option><option value="chain">Five captures</option><option value="devourer">The Devourer</option><option value="crownwatch">Crownwatch</option><option value="toll">The Toll Gate</option><option value="defeat">Enemy assault</option></select><button data-action="setup">Run setup</button><button data-action="replay">Replay</button><button data-action="reset">Reset</button></div>
    <small>Grant now bypasses locks. Pool changes apply next run. Reset restores the starting battle. Replay keeps grants.</small>
    <output aria-live="polite"></output><div class="lab-list"></div>`;
  const list = panel.querySelector(".lab-list"),
    search = panel.querySelector("input"),
    output = panel.querySelector("output");
  const count = () =>
    (panel.querySelector('[data-action="fresh"]').textContent =
      "Start pool · " + pool.size);
  function render() {
    count();
    output.textContent = g.lastTrigger || "Sandbox · Real progress suspended";
    list.innerHTML =
      candidates
        .filter((c) =>
          [c.name, c.feat, c.effect, recipe(c), status(g, c)]
            .join(" ")
            .toLowerCase()
            .includes(search.value.trim().toLowerCase()),
        )
        .map((c) => {
          const active = g.activeEvolutions.includes(c.id);
          return `<article><button data-grant="${c.id}" aria-pressed="${active}"><b>${c.name} · ${active ? "Remove" : "Grant now"}</b><span>${c.effect}</span><small>${recipe(c)} · ${status(g, c)} · ${g.progress.recipes?.includes(c.id) ? "Discovered" : "Locked"}</small><small>Feat · ${c.feat}</small></button>
      <div class="lab-row"><label><input type="checkbox" data-pool="${c.id}" ${pool.has(c.id) ? "checked" : ""}> In pool</label><button data-trial="${c.id}">Give ingredients + level</button></div></article>`;
        })
        .join("") || "No matching evolutions";
  }
  search.oninput = render;
  panel.onchange = (e) => {
    const id = +e.target.dataset.pool;
    if (id) {
      if (e.target.checked) pool.add(id);
      else pool.delete(id);
      count();
      action("pool");
    }
  };
  panel.onclick = async (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const { grant, trial, action: key } = btn.dataset;
    if (grant) {
      const ids = g.activeEvolutions,
        id = +grant;
      if (ids.includes(id)) ids.splice(ids.indexOf(id), 1);
      else ids.push(id);
      render();
    } else if (trial) {
      const c = candidates.find((c) => c.id === +trial);
      for (const k of c.ingredients)
        if (!g.factions[1].build[k]) upgrade(g, 1, k);
      g.factions[1].xp = g.factions[1].need;
      panel.close();
      action("level");
    } else if (key === "copy") {
      const names = candidates
        .filter((c) => pool.has(c.id))
        .map((c) => c.name)
        .join(", ");
      try {
        await navigator.clipboard.writeText(names);
        output.textContent = "Copied " + pool.size + " names";
      } catch {
        output.textContent = names;
      }
    } else {
      const mode = panel.querySelector("select").value;
      if (key === "setup" && !setup(g, mode)) {
        output.textContent = "Start a fresh pool for this setup.";
        return;
      }
      panel.close();
      action(key, mode);
    }
  };
  panel.onclose = () => panel.remove();
  render();
  document.body.append(panel);
  panel.showModal();
}

// These scenarios start on the opening board so each rival faces the same choice.
export function setupRival(g, personality) {
  const [mage, archer, fort] = g.lands;
  const ai = g.commanders[0];
  ai.personality = personality;
  ai.next = 0;
  for (const c of g.lands) {
    if (!c.owner) c.n = 160;
  }
  for (const [castle, type, n] of [
    [mage, "mage", 5],
    [archer, "archer", 25],
    [fort, "soldier", 150],
  ]) {
    castle.n = n;
    castle.star = true;
    castle.doubleStar = false;
    castle.heroes = [{ id: "test-" + type, type }];
    if (castle !== fort) {
      castle.owner = 1;
      castle.claimed.add(1);
    }
  }
  g.home.heroes = [{ id: "test-scout", type: "archer" }];
  dispatch(g, g.home, fort, 5);
}

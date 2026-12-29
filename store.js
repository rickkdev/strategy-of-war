import {
  perks,
  startingArmyBonus,
  trainingPerks,
  trainingShare,
} from "./game.js";
import { purchases, purchase, refundTraining } from "./progression.js";

const glyph = {
  command: "M5 26 16 15 27 26M16 25V6m-5 5 5-5 5 5",
  box: "M6 12V6h6m8 0h6v6m0 8v6h-6m-8 0H6v-6m6-4 4-4 4 4-4 4z",
  smart: "M8 6v19l5-5 4 7 4-2-4-7h8zM19 9l4-4m0 7h4M16 5v2",
  groups: "M6 19h6v6H6zM20 19h6v6h-6zM13 6h6v6h-6zM16 12v4M9 19v-3h14v3",
  sync: "M16 9a9 9 0 1 1-1 0zM13 5h6m-3 0v4m0 4v5l5 2m3-9 2-2",
  repeat:
    "M6 16v-2a5 5 0 0 1 5-5h12m-4-4 4 4-4 4m7 3v2a5 5 0 0 1-5 5H9m4 4-4-4 4-4",
  planning: "M6 7h15v5M6 7v19h15v-3M10 12h6m-6 4h3m2 6 1-4 9-9 2 2-9 10z",
  tactics: "M9 7h4v18H9zM19 7h4v18h-4z",
  regional: "M5 9l7-3 8 3 7-3v17l-7 3-8-3-7 3zM12 6v17m8 3V9",
  war: "M5 23 9 10l6 3 8-5 4 14-9 4zM12 20l5-6 6 4m-6-4v5",
  mobilize:
    "M6 7l7 7H8m5 0V9m13-2-7 7h5m-5 0V9M6 25l7-7H8m5 0v5m13 2-7-7h5m-5 0v5",
  intel: "M4 16q12-16 24 0-12 16-24 0zM16 12a4 4 0 1 0 .1 0z",
  presets: "M6 10h5m4 0h11M11 7h4v6h-4zM6 22h12m4 0h4m-8-3h4v6h-4z",
  quartermaster:
    "M5 9h15v12H5zM20 13h4l3 5v3h-7M9 21a2 2 0 1 0 4 0m7 0a2 2 0 1 0 4 0M9 15h7m-3-3v6",
  priority: "M9 27V5m0 3q5-4 9-1t7 0v11q-5 3-9 0t-7 0",
  reserveDoctrine:
    "M6 13h20v12H6zM7 13V9l3-3h12l3 3v4M14 13v5h4v-5M10 20v4m12-4v4",
  network:
    "M14 14h4v4h-4zM6 6h5v5H6zm15 0h5v5h-5zM6 21h5v5H6zm15 0h5v5h-5zM11 11l3 3m4 4 3 3m0-10-3 3m-4 4-3 3",
  balance: "M16 6v20m-5 0h10M6 10h20M9 10l-4 9h8zm14 0-4 9h8z",
  protected: "M8 14h16v12H8zM11 14V9a5 5 0 0 1 10 0v5m-5 5v3",
  regions: "M5 13 16 6l11 7-11 7zM6 18l10 6 10-6M6 22l10 6 10-6",
  emergency: "M12 5h8v7h7v8h-7v7h-8v-7H5v-8h7z",
  doctrines:
    "M16 10Q11 6 5 8v15q6-2 11 2 5-4 11-2V8q-6-2-11 2v15M9 13l3 1m8 0 3-1",
  rallyPoint: "M16 27Q7 17 8 12a8 8 0 0 1 16 0q1 5-8 15zM16 9a3 3 0 1 0 .1 0z",
  routes:
    "M5 7h5v5H5zM22 20h5v5h-5zM10 9h11a4 4 0 0 1 0 8H11a3 3 0 0 0 0 6h7m-3-3 3 3-3 3",
  advance: "M6 26l10-9 10 9m-20-10 10-9 10 9M16 17v10",
  standing: "M10 7h12l2 19H8zM6 6v6h20V6m-10 12v7",
  strategic: "M7 8h18v16H7zM10 8V5m12 3V5M11 16h10m-5-5v10",
  recruitment: "M6 25v-3q6-9 13 0v3M12 7a4 4 0 1 0 .1 0zM19 13h8m-4-4v8",
  speed: "M5 11h7l-4 5h6l-4 5h6l-4 6 15-15h-9l4-6H10",
  army: "M7 22h18l-1-12-5 5-3-9-3 9-5-5zm2 4h14",
  defense: "M16 5l10 4q0 12-10 18Q6 21 6 9zM11 15l4 4 6-7",
  reinforcement: "M6 8l10 8L6 24m10-16 10 8-10 8",
  academy: "M4 12l12-6 12 6-12 6zM9 15v7q7 5 14 0v-7m4-2v8",
  industry: "M6 25V7h5v9l7-5v5l8-5v14zM10 21h1m5 0h1m5 0h1",
  cooldown:
    "M8 6h16M8 26h16M10 6q0 8 6 10-6 2-6 10M22 6q0 8-6 10 6 2 6 10m-8-16h4m-4 12h4",
  fortune: "M16 5l3 7 8 1-6 6 2 8-7-4-7 4 2-8-6-6 8-1z",
  spoils: "M16 6a10 10 0 1 0 .1 0zM16 10l5 6-5 6-5-6z",
};

export function badge(key) {
  return `<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor"
    stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="${glyph[key] ?? glyph.fortune}"/></svg>`;
}

export function openStore({ game, progress, debug, onChange, groups }) {
  const panel = document.createElement("dialog");
  panel.id = "meta-store";
  panel.setAttribute("aria-labelledby", "store-title");
  const tabs = Object.keys(groups);
  let group = tabs[0];
  panel.innerHTML = `
    <div class="store-titlebar">
      <strong id="store-title">${debug ? "Test upgrades" : "Armory"}</strong>
      <output aria-live="polite"></output>
      <button aria-label="Close armory" autofocus>×</button>
    </div>
    <div class="store-note">${
      debug
        ? "Test upgrades at full rank. Your purchases stay unchanged."
        : "Spend coins on permanent upgrades for every campaign."
    }</div>
    <nav>${tabs.map((name) => `<button>${name}</button>`).join("")}</nav>
    <div class="store-items"></div>
    <div class="store-actions">
      <label>Reinforce <b></b><input type="range" min="0" max="100" step="5" id="auto"></label>
      <button></button>
    </div>`;
  const list = panel.querySelector(".store-items");
  const action = panel.querySelector(".store-actions button");
  const auto = panel.querySelector("#auto");
  auto.value = progress.auto;
  auto.oninput = () => {
    progress.auto = +auto.value;
    panel.querySelector("label b").textContent = auto.value + "%";
    onChange();
  };
  panel.querySelector("button").onclick = () => panel.close();
  panel.onclose = () => panel.remove();
  for (const button of panel.querySelectorAll("nav button")) {
    button.onclick = () => {
      group = button.textContent;
      list.scrollTop = 0;
      render();
    };
  }
  action.onclick = () => {
    if (debug) onChange("reset");
    else {
      refundTraining(progress);
      onChange();
    }
    render();
  };
  function render() {
    panel.dataset.group = group;
    panel.querySelector("output").textContent = debug
      ? "Sandbox"
      : progress.coins + " coins";
    for (const b of panel.querySelectorAll("nav button"))
      b.setAttribute("aria-pressed", b.textContent === group);
    auto.parentElement.hidden = !game.progress.ranks.quartermaster;
    panel.querySelector("label b").textContent = auto.value + "%";
    action.textContent = debug ? "Reset tests" : "Refund military";
    action.hidden =
      !debug &&
      (group !== "Military" ||
        !groups.Military.some((key) => progress.ranks[key]));
    list.innerHTML = groups[group]
      .map((key) => {
        const { name, prices, detail, requires } = purchases[key];
        const rank = (debug ? game.progress : progress).ranks[key];
        const perk = trainingPerks[key];
        const price = prices[rank];
        let overlap = "";
        if (perk) {
          const border = key === "defense" ? " on hostile borders" : "";
          const share = trainingShare(game, key);
          let effect = "";
          if (share < 1) {
            if (key === "army" || key === "defense") {
              const amount = (n) =>
                key === "army"
                  ? startingArmyBonus(game, n)
                  : Math.ceil(n * share);
              const value = (n) =>
                key === "army"
                  ? n + (n === 1 ? " troop" : " troops")
                  : n + "% defense";
              effect = ` Now +${value(amount(rank))}.`;
              if (price)
                effect += ` Next rank +${value(amount(rank + 1))} total.`;
            } else effect = ` Retains ${+(100 * share).toFixed(2)}% now.`;
          }
          overlap = `<em>From map 10, ${perks[perk][0]} reduces this bonus${border}.${effect}</em>`;
        }
        const locked = requires && !progress.ranks[requires];
        const canBuy = !locked && price && price <= progress.coins;
        const label = price
          ? price + " coins"
          : prices.length > 1
            ? "Max"
            : "Owned";
        const control = debug
          ? `<input type="checkbox" aria-label="${name}" data-debug="${key}" ${rank ? "checked" : ""}>`
          : `<button data-buy="${key}" aria-label="${name}, ${label}" ${canBuy ? "" : "disabled"}>${label}</button>`;
        return `<article>
        <div class="store-badge">${badge(key)}</div>
        <div class="store-name">${name}${prices.length > 1 ? ` <small>${rank}/${prices.length}</small>` : ""}</div>
        ${control}
        <div class="store-detail">${detail}${overlap}${!debug && locked ? `<em>Requires ${purchases[requires].name}</em>` : ""}</div>
      </article>`;
      })
      .join("");
  }
  list.onclick = (e) => {
    const key = e.target.dataset.buy;
    if (!debug && key && purchase(progress, key)) {
      onChange();
      render();
      list
        .querySelector(`[data-buy="${key}"]:enabled`)
        ?.focus({ preventScroll: true });
    }
  };
  list.onchange = (e) => {
    const key = e.target.dataset.debug;
    if (key) {
      onChange(key, e.target.checked);
      render();
      list
        .querySelector(`[data-debug="${key}"]`)
        .focus({ preventScroll: true });
    }
  };
  render();
  document.body.append(panel);
  panel.showModal();
  return panel;
}

import { orders, region, resumeOrders } from "./commands.js";

export function commandPanel({
  current,
  selection,
  raceAction,
  start,
  pause,
  save,
  update,
}) {
  const panel = document.createElement("details");
  panel.id = "command-panel";
  panel.innerHTML = "<summary>Orders</summary><div></div>";
  document.querySelector("main").append(panel);
  const menu = panel.lastElementChild;
  const presets = [...document.querySelectorAll("#presets button")];
  const summary = panel.firstElementChild;
  function select(countries) {
    selection.clear();
    for (const c of countries) if (c.owner === 1) selection.add(c);
    panel.open = false;
  }
  function slot(key, store) {
    const { groups } = orders(current());
    if (store && selection.size) groups.set(key, [...selection]);
    else if (!store && groups.has(key)) select(groups.get(key));
    update();
  }
  window.addEventListener("keydown", (e) => {
    if (document.querySelector("dialog[open]")) return;
    if (e.key === "Escape" && panel.open) {
      panel.open = false;
      e.preventDefault();
      return;
    }
    if (
      e.repeat ||
      e.altKey ||
      e.metaKey ||
      !current().progress.ranks.groups ||
      !/^[1-9]$/.test(e.key)
    )
      return;
    e.preventDefault();
    slot(e.key, e.ctrlKey);
  });
  document.addEventListener("pointerdown", (e) => {
    if (!panel.contains(e.target)) panel.open = false;
  });
  function render() {
    const g = current(),
      state = orders(g),
      { ranks } = g.progress;
    presets.forEach((b, i) => {
      b.value = ranks.presets ? g.progress.presets[i] : (i + 1) * 25;
      b.textContent = b.value + "%";
    });
    summary.textContent = state.tactics
      ? "Queued · " + state.queue.length
      : "Orders";
    const buttons = [];
    function button(label, action, pressed, disabled = false) {
      const b =
        menu.children[buttons.length] ?? document.createElement("button");
      b.textContent = label;
      if (pressed !== undefined) b.setAttribute("aria-pressed", pressed);
      else b.removeAttribute("aria-pressed");
      b.disabled = disabled;
      b.onclick = () => {
        action();
        update();
      };
      buttons.push(b);
    }
    for (const [key, label] of [
      ["sync", "Sync arrivals"],
      ["repeat", "Repeat orders"],
      ["war", "War room"],
      ["intel", "Intelligence"],
    ]) {
      if (ranks[key])
        button(
          label,
          () => {
            if (
              ["sync", "repeat"].includes(key) &&
              raceAction?.({ type: "toggle", key })
            )
              return;
            state[key] = !state[key];
          },
          state[key],
        );
    }
    if (ranks.tactics)
      button(
        state.tactics ? "Resume" : "Plan orders",
        () => {
          if (raceAction?.({ type: "toggle", key: "tactics" })) {
            panel.open = false;
            return;
          }
          if (state.tactics) {
            resumeOrders(g);
            start();
          } else {
            pause();
            state.tactics = true;
          }
          panel.open = false;
        },
        state.tactics,
      );
    if (ranks.mobilize)
      button(
        "Mobilize",
        () => {
          state.mobilize = !state.mobilize;
          select([]);
        },
        state.mobilize,
      );
    if (ranks.regional) {
      button("Frontline", () => select(region(g, true)));
      button("Interior", () => select(region(g, false)));
    }
    if (state.repeats.size || state.pending.length || state.queue.length) {
      button("Clear orders", () => {
        if (raceAction?.({ type: "clear" })) return;
        state.pending.length = 0;
        state.queue.length = 0;
        state.repeats.clear();
        state.repeat = false;
      });
    }
    if (ranks.groups) {
      for (let i = 1; i <= 3; i++) {
        const key = String(i);
        button(
          "Save " + key,
          () => slot(key, true),
          undefined,
          !selection.size,
        );
        button(
          "Recall " + key,
          () => slot(key, false),
          undefined,
          !state.groups.has(key),
        );
      }
    }
    if (ranks.presets)
      presets.forEach((b, i) => {
        button("Replace " + b.value + "%", () => {
          const values = presets.map((p) => +p.value);
          values[i] = +document.querySelector("#range").value;
          g.progress.presets = values;
          save();
        });
      });
    panel.hidden = !buttons.length || !!g.sweep;
    while (menu.children.length > buttons.length) menu.lastChild.remove();
    for (const b of buttons) if (!b.parentNode) menu.append(b);
  }
  return render;
}

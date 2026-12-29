import { colors, names, perks, tactics } from "./game.js";
import { events, prepareSite, standings } from "./truce.js";

export function eventHint(t) {
  if (t.phase === "result")
    return t.type === "devourer" && !t.hp
      ? "The Devourer has fallen"
      : "Truce ended";
  if (t.survival && t.phase === "briefing")
    return "Keep defenders at your capital · Spent troops are gone when attacks resume";
  if (t.phase === "briefing") return "Truce · The ground is breaking open";
  if (t.abstain) return "Abstaining · Your armies are safe";
  const rule =
    t.type === "devourer"
      ? "1 troop dies per damage · Every 8s the boss takes up to 5 more from participants"
      : t.type === "toll"
        ? "Secret bids are spent even if the gate fails · Largest bid earns a seal if funded"
        : "Trade one for one · Survivors return when time runs out";
  return (
    (t.survival
      ? "Leave capital defenders · "
      : "Drag blue castles to the center · ") + rule
  );
}

function status(t) {
  if (t.type === "devourer") return t.hp ? t.hp + " health remaining" : "Slain";
  if (t.type === "crownwatch")
    return t.holder
      ? names[t.holder] + " · " + t.guard + " guards"
      : "Keep undefended";
  const round = t.history.length;
  return round === 3
    ? "Gates closed"
    : "Gate " +
        (round + 1) +
        " · " +
        Math.ceil(10 * (round + 1) - t.time) +
        "s · Costs " +
        t.costs.join(" / ") +
        " · Your bid " +
        (t.scores.find((s) => s.id === 1)?.pledge ?? 0);
}

function contribution(t) {
  const total = t.scores.reduce((n, s) => n + s.score, 0);
  return t.scores
    .filter((s) => s.score)
    .map(
      (s) =>
        `<span style="width:${(100 * s.score) / total}%;background:${colors[s.id]}" title="${names[s.id]} · ${s.score} damage"></span>`,
    )
    .join("");
}

function scores(t) {
  const ranked = standings(t);
  const total = t.scores.reduce((n, s) => n + s.score, 0);
  const visible =
    t.type === "devourer" && t.phase !== "result"
      ? t.scores
      : t.phase === "result"
        ? ranked
        : ranked.filter((s, i) => i < 2 || s.id === 1);
  return visible
    .map((s) => {
      const score =
        t.type === "crownwatch"
          ? s.score.toFixed(1) + "s"
          : t.type === "toll"
            ? s.score + " seals · " + s.successful + " paid"
            : Math.round((100 * s.score) / (total || 1)) +
              "% · " +
              s.score +
              " damage";
      const losses =
        t.type === "toll" && s.id !== 1 ? s.losses - s.pledge : s.losses;
      return (
        `<div><b style="color:${colors[s.id]}">` +
        names[s.id] +
        "</b><span>" +
        score +
        "</span><span>" +
        (t.type === "devourer" && t.scores.length > 2 && t.phase !== "result"
          ? ""
          : losses + " lost") +
        "</span></div>"
      );
    })
    .join("");
}

export function trucePanel(enter, leave, openChest, raceAction) {
  const box = document.createElement("article");
  box.id = "truce";
  box.hidden = true;
  document.querySelector("main").append(box);
  const find = (id) => box.querySelector("#" + id);
  let current, phase, lastRows;
  return (g) => {
    const t = g.truce;
    if (!t && !current) return;
    if (t !== current) {
      if (g.race && !t && current?.camera) leave(current);
      current = t;
      phase = null;
      box.hidden = !t;
      box.dataset.event = t?.type ?? "";
      for (const el of document.querySelectorAll("#debug")) el.inert = !!t;
      if (!t) return;
      prepareSite(g);
      enter(t);
    }
    const event = events[t.type];
    const done = t.phase === "result";
    const brief = t.phase === "briefing";
    if (phase !== t.phase) {
      phase = t.phase;
      lastRows = null;
      const boss = t.type === "devourer";
      const pending = t.chest && !t.reward && t.winner === 1;
      const key = t.reward ?? event.prize ?? "frontline";
      const [name, effect] = perks[key] ?? tactics[key];
      const prize = boss
        ? "Legendary chest · Ties earn nothing"
        : "Legendary " + name + " IV";
      box.classList.toggle("result", done);
      delete box.dataset.hp;
      box.dataset.phase = t.phase;
      lastRows = null;
      box.classList.toggle("alarm", brief && !t.alerted);
      t.alerted = true;
      box.innerHTML = `
        <div class="truce-top"><b>${event.name}</b><strong id="truce-status"></strong><time></time></div>
        <div class="truce-prize">Most ${t.type === "devourer" ? "damage" : t.type === "toll" ? "seals" : "time in control"} wins · ${prize}</div>
        ${boss ? '<div id="contribution" aria-label="Damage contribution"></div>' : ""}
        <div id="truce-scores"></div>
        <div id="truce-history"></div>
        <div id="truce-controls"></div>`;
      const controls = find("truce-controls");
      if (done) {
        const result = t.failed
          ? "Hunt failed · No prize"
          : pending
            ? "You won the legendary chest"
            : t.winner
              ? names[t.winner] + " won " + name + " IV"
              : "Draw · No prize";
        controls.innerHTML = `<strong>${result}</strong><button>${pending ? "Open legendary chest" : "Resume battle"}</button>`;
        const resume = () => {
          if (g.truce !== t) return;
          g.truce = null;
          leave(t);
        };
        controls.querySelector("button").onclick = () => {
          if (pending) openChest(t, resume);
          else if (!raceAction?.({ type: "resume" })) resume();
        };
        box.querySelector(".truce-prize").textContent = pending
          ? "Choose one of three legendary upgrades"
          : t.winner
            ? (boss ? "Legendary chest · " : "") +
              name +
              " IV · " +
              (t.effect ?? effect(4))
            : "";
      }
    }
    box.querySelector("time").textContent =
      Math.ceil(event.seconds - t.time) + "s";
    find("truce-status").textContent = status(t);
    const table = find("truce-scores");
    const rows = scores(t);
    if (lastRows !== rows) {
      table.innerHTML = rows;
      lastRows = rows;
    }
    if (t.type === "devourer" && box.dataset.hp !== String(t.hp)) {
      box.dataset.hp = t.hp;
      find("contribution").innerHTML = contribution(t);
    }
    const history = find("truce-history");
    if (history.childElementCount !== t.history.length)
      history.innerHTML = t.history
        .map(
          ({ paid, seal, bids }, i) =>
            "<p>Gate " +
            (i + 1) +
            " · " +
            (paid ? (seal ? names[seal] + " seal" : "Draw") : "Failed") +
            " · " +
            bids.map((b) => names[b.id] + " " + b.score).join(", ") +
            "</p>",
        )
        .join("");
  };
}

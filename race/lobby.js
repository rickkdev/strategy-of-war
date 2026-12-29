import { badge } from "../store.js";
import { groups, purchases, previewRanks } from "../progression.js";
import { canFinish, progress, verdict } from "./standings.js";

function element(tag, text = "", className = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function button(label, click, primary = false) {
  const node = element("button", label, primary ? "race-primary" : "");
  node.type = "button";
  node.onclick = click;
  return node;
}

function row(...children) {
  const node = element("div", "", "race-row");
  node.append(...children);
  return node;
}

function invite(code) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("room", code);
  const copy = button("Copy invite", async () => {
    try {
      await navigator.clipboard.writeText(url.href);
      copy.textContent = "Copied!";
    } catch {
      const field = element("input");
      field.readOnly = true;
      field.value = url.href;
      copy.replaceWith(field);
      field.select();
    }
  });
  return row(element("strong", "Room " + code), copy);
}

const medium = [
  "command",
  "box",
  "smart",
  "groups",
  "planning",
  "regional",
  "quartermaster",
  "priority",
  "network",
  "balance",
  "protected",
  "reserveDoctrine",
  "army",
  "recruitment",
  "speed",
  "defense",
  "reinforcement",
  "academy",
].reduce((ranks, key) => previewRanks(ranks, key, true), {});

function upgrades(room, host, send) {
  const panel = element("div", "", "race-upgrades");
  const presets = row();
  const grid = element("div", "", "race-ranks");
  const info = element("div", "", "race-info");
  const count = Object.values(room.ranks).filter(Boolean).length;
  function settings(mode, ranks = {}) {
    panel.style.pointerEvents = "none";
    send({ type: "settings", mode, ranks });
  }
  const matches = (ranks) =>
    Object.keys(purchases).every(
      (key) => (room.ranks[key] || 0) === (ranks[key] || 0),
    );
  for (const [label, mode, ranks] of [
    ["No upgrades", "custom", {}],
    ["Medium", "custom", medium],
    ["All in", "all"],
    ["Random", "random"],
  ]) {
    const active = ranks
      ? matches(ranks)
      : mode === "all"
        ? Object.entries(purchases).every(
            ([key, item]) => room.ranks[key] === item.prices.length,
          )
        : room.mode === "random";
    const choice = button(label, () => settings(mode, ranks));
    choice.name = label;
    choice.setAttribute("aria-pressed", active);
    choice.disabled = !host || (active && mode !== "random");
    presets.append(choice);
  }
  const title = row(
    element("strong", "Starting upgrades"),
    element(
      "span",
      count + " / " + Object.keys(purchases).length + " selected",
    ),
  );
  info.textContent = host
    ? "Hover for details. Click to switch an upgrade on or off. Random rolls a new mix."
    : "The host chooses upgrades for both players. Hover or tap an icon for details.";
  for (const [group, keys] of Object.entries(groups)) {
    const line = element("div", "", "race-icons");
    line.setAttribute("role", "group");
    line.setAttribute("aria-label", group);
    for (const key of keys) {
      const item = purchases[key];
      const rank = room.ranks[key] || 0;
      const name = key === "tactics" ? "Queue orders" : item.name;
      const detail =
        key === "tactics"
          ? "Queue orders while the battle continues."
          : key === "spoils"
            ? "+5% coins per rank. Race coins expire with the run."
            : item.detail;
      const requires = item.requires
        ? " Requires " + purchases[item.requires].name + "."
        : "";
      const tile = button("", () => {
        describe();
        if (host) settings("custom", previewRanks(room.ranks, key, !rank));
      });
      tile.name = key;
      tile.innerHTML = badge(key);
      tile.setAttribute("aria-label", name);
      tile.setAttribute("aria-description", detail + requires);
      tile.setAttribute("aria-pressed", !!rank);
      tile.setAttribute("aria-disabled", !host);
      if (rank && item.prices.length > 1) tile.append(element("span", rank));
      function describe() {
        const status = rank
          ? "Rank " + rank + " / " + item.prices.length
          : "Off";
        info.replaceChildren(
          element("b", name + " · " + status),
          element("div", detail + requires),
        );
      }
      tile.onmouseenter = tile.onfocus = describe;
      line.append(tile);
    }
    grid.append(element("span", group), line);
  }
  panel.append(title, presets, grid, info);
  return panel;
}

export function lobby({ connect, send, leave }) {
  const dialog = element("dialog");
  dialog.id = "race-lobby";
  dialog.setAttribute("aria-labelledby", "race-title");
  dialog.oncancel = (event) => event.preventDefault();
  const notice = element("div", "", "race-error");
  notice.setAttribute("role", "alert");
  const strip = element("details");
  strip.id = "race-strip";
  const wide = matchMedia("(min-width: 1000px)");
  const resize = () => {
    strip.open = wide.matches;
  };
  wide.addEventListener("change", resize);
  const badge = element("summary");
  const info = element("div");
  const finish = button(
    "Finish and return",
    () => send({ type: "finish" }),
    true,
  );
  finish.hidden = true;
  const exit = button("Leave race", () => {
    if (confirm("Leave the room and end your run?")) leave();
  });
  strip.append(badge, info, finish, exit);
  document.body.append(dialog);

  // Modal briefings make the rest of the board inert.
  function placeStrip() {
    const parent =
      document.querySelector("dialog:modal") || document.querySelector("main");
    if (strip.parentNode !== parent) parent.append(strip);
  }
  const observer = new MutationObserver(placeStrip);

  function close() {
    observer.disconnect();
    strip.remove();
    dialog.close();
    wide.removeEventListener("change", resize);
    dialog.remove();
  }

  function show(title, ...content) {
    observer.disconnect();
    strip.remove();
    notice.textContent = "";
    const heading = element("h2", title);
    heading.id = "race-title";
    dialog.replaceChildren(heading, ...content, notice);
    if (!dialog.open) dialog.showModal();
  }

  function entry(code = "", name = "", message = "") {
    const form = element("form");
    const player = element("input");
    player.maxLength = 24;
    player.required = true;
    player.value = name;
    const room = element("input");
    room.placeholder = "Invite code";
    room.value = code;
    const create = button(
      "Create room",
      () => {
        if (form.reportValidity())
          connect({ type: "create", name: player.value.trim() });
      },
      !code,
    );
    const join = button("Join room", null, !!code);
    join.type = "submit";
    form.onsubmit = (event) => {
      event.preventDefault();
      if (!room.value.trim()) return room.focus();
      connect({
        type: "join",
        code: room.value.trim().toUpperCase(),
        name: player.value.trim(),
      });
    };
    const label = element("label", "Display name");
    label.append(player);
    room.setAttribute("aria-label", "Room code");
    form.append(label, row(room, join), create);
    show(
      "Multiplayer",
      element(
        "div",
        "Race through the same maps. Farthest wins. Ties go to the first arrival.",
      ),
      form,
      button("Back to menu", leave),
    );
    notice.textContent = message;
    player.focus();
  }

  function update(room, seat) {
    const me = room.players[seat],
      other = room.players[1 - seat];
    if (room.state === "playing" && !me.dead) {
      dialog.close();
      if (!strip.isConnected) {
        resize();
        placeStrip();
        observer.observe(document.body, {
          subtree: true,
          attributes: true,
          attributeFilter: ["open"],
        });
      }
      badge.replaceChildren(
        document.createTextNode(other.name),
        element("span", " · Map " + other.stage),
      );
      info.textContent =
        progress(other) + (other.connected ? "" : " · disconnected");
      const won = canFinish(room, seat);
      if (won && finish.hidden) strip.open = true;
      finish.hidden = !won;
      return;
    }
    const host = room.host === seat;
    const lobby = room.state === "lobby";
    const results = room.state === "results";
    const players = element("div", "", "race-players");
    room.players.forEach((p, i) => {
      const card = element("div");
      if (p) {
        card.append(element("strong", p.name + (i === seat ? " (you)" : "")));
        if (!p.connected) card.append(element("small", "Disconnected"));
        if (p.stage) card.append(element("small", progress(p)));
        else if (p.connected)
          card.append(
            element(
              "small",
              (i === room.host ? "Host · " : "") +
                (p.ready ? "Ready" : "Not ready"),
            ),
          );
      } else card.textContent = "Waiting for a friend…";
      players.append(card);
    });
    const controls = row(button("Leave room", leave));
    const content = [invite(room.code), players];
    let title = "Race room";
    if (lobby) {
      content.push(upgrades(room, host, send));
      controls.append(
        button(
          me.ready ? "Unready" : "Ready",
          () =>
            send({ type: "ready", ready: !me.ready, revision: room.revision }),
          !me.ready,
        ),
      );
      if (host) {
        const start = button("Start race", () => send({ type: "start" }), true);
        start.disabled = !room.players.every((p) => p?.connected && p.ready);
        controls.append(start);
      }
    } else if (results) {
      title = "Race results";
      content.push(element("div", verdict(room)));
      if (host)
        controls.append(
          button("Rematch", () => send({ type: "rematch" }), true),
        );
      else
        content.push(
          element("small", "Waiting for the host to start a rematch."),
        );
    } else if (room.state === "countdown")
      title = "Starting in " + room.countdown;
    else {
      title = "Run complete";
      content.push(element("div", other.name + " is still racing."));
    }
    const scroll = dialog.querySelector(".race-ranks")?.scrollTop || 0;
    const focus = dialog.querySelector(".race-upgrades button:focus")?.name;
    show(title, ...content, controls);
    if (lobby) {
      dialog.querySelector(".race-ranks").scrollTop = scroll;
      if (focus)
        dialog
          .querySelector(`button[name="${focus}"]`)
          ?.focus({ preventScroll: true });
    }
  }
  return {
    entry,
    update,
    close,
    wait: (message) =>
      show(
        "Multiplayer",
        element("div", message),
        button("Back to menu", leave),
      ),
    error: (message) => (notice.textContent = message),
  };
}

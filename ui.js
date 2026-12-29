import { readTicket } from "./race/session.js";
import { advance, takeReward, rotateHero, eventAmount, progressAction } from "./gameplay.js";
import { drawClearing, drawSite, siteScale } from "./eventSite.js";
import { claimLegendary, commitTroops, findSite, travelTime } from "./truce.js";
import { trucePanel, eventHint } from "./truceUI.js";
import {
  beginHeroes,
  drawRecruits,
  drawHeroes,
  heroHint,
  duelHint,
  markerAt,
} from "./heroUI.js";
import { tendencies, seedHeroes, matchup } from "./heroes.js";
import { candidates, comboWindow } from "./evolutions.js";
import {
  beginDiscovery,
  campaignOffers,
  recordFeats,
  recipe,
  status,
} from "./discovery.js";
import { openLab, setup, setupRival } from "./lab.js";

import { projection, zoomAt } from "./camera.js";
import { drawFormations } from "./closeup.js";
import { commandPanel } from "./commandPanel.js";
import {
  atRisk,
  frontline,
  issue,
  neighbors,
  orders,
  prediction,
  region,
  resumeOrders,
} from "./commands.js";
import { profile, groups, previewRanks } from "./progression.js";
import { openStore } from "./store.js";
import { mountLogistics } from "./logistics.js";
import { campaignIncome, clearMap, drawCoin, results } from "./coins.js";
import {
  officers,
  readBestRun,
  newBestRun,
  objectiveText,
  objectiveWarning,
  eventDescription,
  evolutions,
  useAbility,
  notify,
} from "./campaign.js";
import { paintVista } from "./vista.js";
import {
  rules,
  capital,
  boss,
  attackPercent,
  capitalDelay,
  lastStand,
} from "./handicaps.js";
import { sprite } from "./art.js";
import {
  setBackgroundStage,
  setupBackground,
  syncCombat,
} from "./background.js";
import { chooseTrack, setupMusic, chestMusic, stopMusic } from "./music.js";
import {
  applyPreferences,
  clearTreasure,
  treasure,
  impact,
  shake,
  drawBurst,
  clash,
} from "./effects.js";
import { drawCastle, drawClash, recordDamage } from "./battle.js";
let bursts = [],
  recruits = [],
  revealAt = 0;
import {
  create,
  createMap10Campaign,
  startingArmyBonus,
  trainingPerks,
  dispatch,
  outerScale,
  step,
  names,
  colors,
  amount,
  perks,
  tactics,
  rewardText,
  normalizeCampaign,
  limits,
  rollRewards,
  upgrade,
  march,
  rate,
  defenseBonus,
  defenseStrength,
  attackStrength,
} from "./game.js";
import {
  defaults,
  preferences,
  savePreferences,
  readSetting,
  storeSetting,
} from "./preferences.js";
import { readCampaign, writeCampaign } from "./saves.js";
import { terrain } from "./terrain.js";
const $ = (s) => document.querySelector(s);
const icons = {
  logo: "M12 1L22 4V12Q22 18 12 23Q2 18 2 12V4Z M6 6L18 18M6 18L18 6M6 9V6H9M15 6H18V9M5 14L10 19M14 19L19 14",
  time: "M12 7V12L16 14 M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12",
  help: "M9 9C9 5 16 5 15 10Q15 11 12 13V14M12 17V17.1 M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12",
  menu: "M3 5H21M3 12H21M3 19H21",
  settings: "M3 7H8M12 7H21M3 17H13M17 17H21M8 4H12V10H8ZM13 14H17V20H13Z",
  lock: "M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17",
  flag: "M5 22V3Q9 1 13 3T21 3V14Q17 16 13 14T5 14",
  fit: "M9 4H4V9M15 4H20V9M4 15V20H9M15 20H20V15",
  person:
    "M8 7A4 4 0 1 0 16 7A4 4 0 1 0 8 7M4 21V19Q4 13 12 13Q20 13 20 19V21Z",
  castle:
    "M2 21V7H5V10H8V5H11V8H14V5H17V10H20V7H22V21H15V17A3 3 0 0 0 9 17V21Z",
  play: "M6 4L20 12L6 20Z",
  pause: "M6 4H10V20H6ZM14 4H18V20H14Z",
  shield: "M12 1L22 4V12Q22 18 12 23Q2 18 2 12V4Z",
};
function svg(key) {
  return (
    '<svg viewBox="0 0 24 24" fill="' +
    (["shield", "play", "pause", "person", "castle"].includes(key)
      ? "currentColor"
      : "none") +
    '" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="' +
    icons[key] +
    '"/></svg>'
  );
}
document
  .querySelectorAll("[data-icon]")
  .forEach((i) => (i.innerHTML = svg(i.dataset.icon)));
const board = $("#board"),
  ctx = board.getContext("2d"),
  dialog = $("dialog"),
  slider = $("#range");
const raceUrl = document.querySelector('meta[name="race-server"]')?.content ||
  (["localhost", "127.0.0.1"].includes(location.hostname) ? "ws://" + location.hostname + ":8081" : "");
let race, raceBoard, shownOffers;
let ownedProfile = profile(readSetting("war-progress"));
let progress = { ...ownedProfile };
let testing = false;
const group = new Set();
let pinning = false;
function saveProgress() {
  if (race) return;
  ownedProfile.coins = progress.coins;
  ownedProfile.presets = progress.presets;
  ownedProfile.recipes = progress.recipes;
  if (!suspended?.demo)
    storeSetting(
      suspended ? "war-test-progress" : "war-progress",
      JSON.stringify(ownedProfile),
    );
  $("#balance").textContent = progress.coins;
}
let record = Number(readSetting("war-best")) || 0;
const bestRunKey = "war-best-run";
const storedRun = readSetting(bestRunKey);
let bestRun = readBestRun(storedRun);
if (storedRun === null) {
  if (Number.isSafeInteger(record) && record > 0)
    bestRun = { stage: record + 1, seconds: null };
  storeSetting(bestRunKey, JSON.stringify(bestRun));
}
let newRecord = null;
let officer = Number(readSetting("war-officer")) || 0;
if (!officers[officer] || officers[officer].unlock > record) officer = 0;
const alertButton = $("#objective-alert");
let warning;
let transition, outerMap, outerCache, clearing;
let game = create(null, { officer, progress }),
  map = terrain(game.lands),
  hover = -1,
  running = false,
  speed = 1,
  zoom = 1,
  dx = 0,
  dy = 0,
  scale,
  scaleY,
  x0,
  y0,
  drag,
  cache = "",
  last = performance.now();
const renderCommands = commandPanel({
  current: () => game,
  selection: group,
  raceAction,
  start: () => {
    running = true;
  },
  pause: () => {
    running = false;
  },
  save: saveProgress,
  update,
});
const source = () => game.lands[drag?.from];
function onSite() {
  if (!game.truce || !source()) return false;
  const { x, y } = game.truce.site;
  return (
    Math.hypot(drag.tipX - x0 - x * scale, drag.tipY - y0 - y * scaleY) <=
    (game.truce.type === "devourer" ? 55 : 76) * siteScale(scale)
  );
}
const dest = () =>
  source() && hover !== drag.from ? game.lands[hover] : undefined;
function orderSources() {
  const c = source();
  return c && !group.has(c) ? [c] : [...group];
}
function preview() {
  const s = source(),
    d = dest(),
    c = s ?? game.lands[hover];
  const hint = $("#hint");
  if (game.truce) {
    const t = game.truce;
    board.style.cursor = s ? "crosshair" : c?.owner === 1 ? "grab" : "default";
    if (!s) {
      const text = eventHint(t);
      if (hint.textContent !== text) hint.textContent = text;
      return;
    }
    const n = eventAmount(s, +slider.value);
    const incoming = game.units
      .filter((u) => u.to === s && u.owner > 1)
      .reduce((sum, u) => sum + u.n, 0);
    const cost =
      t.type === "devourer"
        ? Math.min(n, t.hp)
        : t.type === "toll"
          ? n
          : t.holder === 1
            ? 0
            : Math.min(t.guard, n);
    const travel =
      t.type === "toll" ? "" : " · " + travelTime(s, t.site).toFixed(1) + "s";
    hint.textContent =
      (onSite() ? "Release to attack" : "Drag to the center") +
      " · " +
      n +
      " sent · " +
      (s.n - n) +
      " left · " +
      cost +
      (t.type === "devourer" ? " max combat losses" : " expected losses") +
      travel +
      " · " +
      incoming +
      " incoming";
    return;
  }
  if (game.sweep) {
    hint.textContent =
      (game.ends
        ? "Map conquered"
        : "Enemies defeated · Claiming neutral countries") +
      " · +" +
      game.sweep.xp +
      " XP";
    board.style.cursor = "default";
    return;
  }
  if (orders(game).mobilize) {
    hint.textContent = "Mobilize · Click a blue destination · Escape to cancel";
    return;
  }
  if (
    progress.ranks.planning &&
    (d || (!s && group.size && c && c.owner !== 1))
  ) {
    const estimate = prediction(game, orderSources(), d || c, +slider.value);
    if (estimate) {
      hint.textContent = estimate + duelHint(game, orderSources(), d || c);
      board.style.cursor = "crosshair";
      return;
    }
  }
  if (pinning) {
    hint.textContent = "Click a blue country to pin · Escape to cancel";
    board.style.cursor = "crosshair";
    return;
  }
  if (group.size && (!s || group.has(s))) {
    const target = d ?? (!s && c?.owner !== 1 ? c : null);
    const total = orderSources().reduce(
      (n, from) => n + (from === target ? 0 : amount(from, +slider.value)),
      0,
    );
    hint.textContent =
      group.size +
      " selected · " +
      total +
      " troops · " +
      (target
        ? (target.owner === 1 ? "Reinforce " : "Attack ") + target.name
        : "Click to attack · Drag to reinforce") +
      duelHint(game, orderSources(), target);
    board.style.cursor = "crosshair";
    return;
  }
  if (d) {
    const travel = Math.hypot(s.x - d.x, s.y - d.y) / march(game, 1, d);
    const n = amount(s, +slider.value);
    const friendly = d.owner === 1;
    const delay = friendly ? 0 : capitalDelay(game, d, game.time + travel);
    const duel = matchup(
      game,
      s.heroes?.[0],
      d.owner ? d.heroes?.[0] : null,
      d,
    );
    const power = friendly
      ? 100
      : (attackPercent(game, 1, d) * (100 + duel.attack)) / 100;
    const strength = attackStrength(n, power);
    const details = [
      (friendly ? "Reinforce " : "Attack ") + d.name,
      power === 100
        ? n + " troops"
        : n + " sent → " + strength + (power < 100 ? " arrive" : " attack"),
      friendly
        ? d.n + " stationed"
        : Math.floor((defenseStrength(game, d) * (100 + duel.defense)) / 100) +
          " defense",
      travel.toFixed(1) + "s",
    ];
    if (delay > 0)
      details.push(
        "+" +
          delay.toFixed(1) +
          "s " +
          (game.rule === "siege" ? "siege" : "shield"),
      );
    if (lastStand(game, d)) details.push("2× recruits");
    if (boss(game, d) && !d.summoned) details.push("Reserves included");
    hint.textContent = details.join(" · ") + duelHint(game, [s], d);
  } else if (s && hover < 0) hint.textContent = "Release to cancel";
  else if (c?.owner === 1)
    hint.textContent =
      c.name +
      " · +" +
      Number(rate(game, c).toFixed(3)) +
      "/s · Send " +
      amount(c, +slider.value) +
      " of " +
      c.n +
      (defenseBonus(game, c) ? " · Defense " + defenseStrength(game, c) : "");
  else if (c?.owner)
    hint.textContent =
      c.name +
      " · " +
      defenseStrength(game, c) +
      " defense · +" +
      Number(rate(game, c).toFixed(2)) +
      "/s" +
      (boss(game, c) && !c.summoned ? " · 20 reserves included" : "");
  else
    hint.textContent =
      game.time && !running
        ? "Paused · Press play to resume"
        : "Drag from a blue country to attack or reinforce";
  if (!d && c?.heroes?.length) hint.textContent += " · " + heroHint(c);
  board.style.cursor = s
    ? "crosshair"
    : drag
      ? "grabbing"
      : c?.owner === 1
        ? "pointer"
        : "grab";
}
function update() {
  const p = +slider.value;
  $("#balance").textContent = progress.coins;
  $("#pin").hidden = !progress.ranks.priority;
  $("#pin").textContent = pinning
    ? "Cancel pin"
    : game.priority
      ? "Unpin"
      : "Pin";
  $("#pin").setAttribute("aria-pressed", !!game.priority || pinning);
  $("#timer").textContent = [Math.floor(game.tick / 60), game.tick % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  $("#pause").innerHTML = svg(running ? "pause" : "play");
  $("#speed").textContent = speed + "×";
  const f = game.factions[1];
  $("#realm").textContent = game.realm;
  $("#objective").textContent = objectiveText(game);
  warning = objectiveWarning(game);
  alertButton.hidden = !warning;
  if (warning) {
    alertButton.classList.toggle("danger", warning.danger);
    $("#objective-title").textContent = warning.title;
    $("#objective-risk").textContent = warning.message;
  }
  $("#officer").textContent = officers[game.officer].name + " · Commanders";
  $("#news").textContent = eventDescription(game);
  $("#news").hidden = !$("#news").textContent;
  for (const [key, min, title] of [
    ["freeze", 2, "Freeze"],
    ["rally", 3, "Rally"],
  ]) {
    const button = $("#" + key);
    const wait = Math.ceil(game.cooldown[key] - game.time);
    button.disabled = !!game.sweep || !game.time || f.level < min || wait > 0;
    button.textContent =
      title +
      (f.level < min ? " · Lv " + min : wait > 0 ? " · " + wait + "s" : "");
  }
  $("#rule").textContent = rules[game.rule][0];
  $("#stage").textContent =
    "Map " +
    game.stage +
    " · " +
    (game.allied
      ? "1 vs " + game.enemies
      : game.enemies === 1
        ? "Duel"
        : "Free-for-all");
  $("#xp").textContent =
    "Lv " + f.level + " · " + f.xp + " / " + f.need + " XP";
  $("#progress").max = f.need;
  $("#progress").value = f.xp;
  $("#rows").innerHTML = names
    .slice(1, game.enemies + 2)
    .map((name, i) => {
      const n = [...game.lands, ...game.units].reduce(
        (sum, c) => sum + (c.owner === i + 1 ? c.n : 0),
        0,
      );
      return (
        '<div class="row"><i style="color:' +
        colors[i + 1] +
        '">' +
        svg("shield") +
        "</i>" +
        name +
        "<b>" +
        n +
        "</b><i>" +
        svg("person") +
        "</i></div>"
      );
    })
    .join("");
  if (game.enemies >= 5) {
    const alive = new Set(
      [...game.lands, ...game.units].map((c) => c.owner).filter((id) => id > 1),
    );
    $("#rows").innerHTML =
      $("#rows").firstElementChild.outerHTML +
      '<div class="row">' +
      alive.size +
      " rivals left</div>";
  }
  $("#percent").textContent = p + "%";
  slider.style.background =
    "linear-gradient(to right,#438ffa " + p + "%,#35445a " + p + "%)";
  renderCommands();
  for (const button of document.querySelectorAll("#presets button"))
    button.setAttribute("aria-pressed", +button.value === p);
  preview();
}
const renderTruce = trucePanel(
  (t) => {
    cancelDrag();
    group.clear();
    pinning = false;
    t.camera ??= { zoom, dx, dy };
    $("#fit").click();
  },
  (t) => {
    autosave();
    ({ zoom, dx, dy } = t.camera);
    $("#world").textContent = zoom < 0.6 ? "Region" : "World";
    update();
  },
  (t, resume) => {
    autosave();
    modal("Legendary chest", "");
    const cards = t.chest.map((key) => ({
      key,
      rank: 4,
      rarity: "Legendary",
      name: tactics[key]?.[0],
      description: rewardText(game.factions[1], key, 4),
      table: Array(10).fill(4),
      baseStop: 0,
    }));
    treasure(
      cards,
      (key) => {
        if (raceAction({ type: "resume", key })) return;
        if (!claimLegendary(game, key)) return;
        clearTreasure();
        dialog.close();
        notify(game, "Legendary · " + (perks[key] ?? tactics[key])[0] + " IV");
        resume();
      },
      true,
    );
  },
  raceAction,
);
const sessionKey = "war-campaign-session";
const sessionId = crypto.getRandomValues(new Uint32Array(2)).join("-");
let campaignActive = false;
function activateCampaign() {
  campaignActive = true;
  storeSetting(sessionKey, sessionId);
}
function superseded() {
  const owner = readSetting(sessionKey);
  return campaignActive && owner && owner !== sessionId;
}
window.addEventListener("storage", (event) => {
  if (event.key === bestRunKey) bestRun = readBestRun(event.newValue);
  if (event.key === sessionKey && superseded()) {
    campaignActive = false;
    location.reload();
  }
});

function runLabel({ stage, seconds }) {
  if (seconds === null) return `Map ${stage} · Time unavailable`;
  const minutes = Math.floor(seconds / 60);
  return `Map ${stage} in ${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

let nextSave = 0;
function snapshot() {
  return { game, running, speed, percent: +slider.value };
}
function autosave() {
  if (race || !campaignActive || suspended || game.practice || superseded()) return;
  nextSave = performance.now() + 5000;
  if (game.ends === false) {
    campaignActive = false;
    newRecord = newBestRun(game, bestRun);
    if (newRecord) {
      bestRun = newRecord;
      if (!storeSetting(bestRunKey, JSON.stringify(bestRun)))
        newRecord = { ...bestRun, unsaved: true };
    }
  }
  const current = game;
  writeCampaign(campaignActive ? snapshot() : null).catch(() => {
    if (game === current) {
      notify(game, "Autosave failed · Check browser storage");
      update();
    }
  });
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) autosave();
});
window.addEventListener("pagehide", autosave);

function battleEffects(now, sweeping) {
  for (const c of group) if (c.owner !== 1) group.delete(c);
  if (!sweeping && game.sweep) {
    group.clear();
    pinning = false;
    cancelDrag();
    $("#fit").click();
  }
  for (const hit of game.hits) clash(hit);
  const impacted = game.impacts.length > 0;
  for (const event of game.impacts.splice(0)) {
    recordDamage(event, game.time);
    bursts = bursts.filter(
      (b) => b.country !== event.country || (!event.taken && b.taken),
    );
    bursts.push(impact(event, now));
    if (event.joined?.length)
      recruits.push({ country: event.country, types: event.joined, start: now });
    if (event.taken && (event.owner === 1 || game.ends === false))
      revealAt = now + (event.final ? 1150 : 800);
  }
  if (source() && source().owner !== 1) cancelDrag();
  return impacted;
}

function frame(now) {
  raceBoard?.draw(now);
  const sweeping = !!game.sweep;
  const previous = game.tick,
    units = game.units.length;
  if (!race && running && !document.querySelector("dialog[open]") && !transition) {
    const coins = progress.coins;
    let elapsed = Math.min(0.25, (now - last) / 1000) * speed;
    if (
      now < revealAt &&
      (game.ends ||
        (!game.sweep && game.factions[1].xp >= game.factions[1].need))
    )
      elapsed = 0;
    advance(game, elapsed);
    const earned = recordFeats(game) || coins !== progress.coins;
    if (earned) saveProgress();
    const impacted = battleEffects(now, sweeping);
    if (
      impacted ||
      sweeping !== !!game.sweep ||
      previous !== game.tick ||
      units !== game.units.length
    )
      update();
    if (earned || now >= nextSave || game.ends === false) autosave();
    if (game.ends === false && now >= revealAt) {
      modal(
        newRecord ? "New high score!" : "Run ended",
        (game.objective === "survival"
          ? game.home.name + " fell. "
          : game.objective === "hill" &&
              game.holder > 1 &&
              game.time - game.holdStart >= 60
            ? "A rival held the beacon for 60 seconds. "
            : "") +
          "You reached map " +
          game.stage +
          " at level " +
          game.factions[1].level +
          ". Start a new campaign?",
        true,
      );
      if (newRecord)
        $("#details").insertAdjacentHTML(
          "afterbegin",
          `<div class="award">${runLabel(newRecord)}${newRecord.unsaved ? "<br>Could not save this record" : ""}</div>`,
        );
      $("#details").insertAdjacentHTML(
        "beforeend",
        game.practice ? "<p>Practice run · No coins earned</p>" : results(game),
      );
      $("#details").insertAdjacentHTML(
        "beforeend",
        `<p>Best conquest chain · ${game.discovery.best}</p>`,
      );
      showFinds();
      if (suspended && saved && !game.practice) storeCampaign(null);
    } else if (!game.truce && (!game.sweep || game.ends) && now >= revealAt)
      checkProgress();
  }
  renderTruce(game);
  if (game.truce) {
    if (game.truce.phase === "result" && drag) cancelDrag();
    preview();
  }
  const combo = game.combo;
  const left = combo ? comboWindow - (game.time - combo.last) : 0;
  $("#chain").hidden =
    !combo?.count || left <= 0 || !!game.truce || dialog.open;
  if (!$("#chain").hidden) {
    $("#chain").textContent =
      "Conquest ×" + combo.count + " · " + left.toFixed(1) + "s";
    $("#chain").style.setProperty("--left", (100 * left) / comboWindow + "%");
  }
  $("#lab-status").hidden = !suspended || dialog.open || !!game.truce;
  if (suspended)
    $("#lab-status").textContent =
      "Sandbox · " + (game.lastTrigger || "Debug → Test upgrades");
  last = now;
  if (!dialog.open || !dialog.classList.contains("title-screen")) draw();
  requestAnimationFrame(frame);
}
function drawOuter() {
  const outer = game.outer;
  const key = outer.lands.map((c) => c.owner).join();
  if (key !== outerCache) {
    outerMap.paint(outer.lands);
    outerCache = key;
  }
  ctx.save();
  ctx.translate(550, 325);
  ctx.scale(outerScale, outerScale);
  ctx.translate(-550, -325);
  ctx.globalAlpha = 0.44;
  ctx.drawImage(outerMap.canvas, -50, -50, 1200, 750);
  ctx.globalAlpha = 0.72;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const size = Math.min(1, 1 / (scale * outerScale));
  for (const c of outer.lands) {
    if (c.core) continue;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(size, size);
    ctx.fillStyle = "#0b1728";
    ctx.strokeStyle = colors[c.owner];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-20, -12, 40, 24, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "white";
    ctx.font = "17px Barlow";
    ctx.fillText(c.n, 0, 0);
    ctx.font = "13px Pixel";
    ctx.fillText(c.name, 0, 23, 92);
    drawHeroes(ctx, c, 0, -26);
    ctx.restore();
  }
  drawFormations(ctx, outer, [], scale * outerScale, scaleY * outerScale);
  ctx.restore();
}
function draw() {
  beginHeroes();
  const w = board.clientWidth,
    h = board.clientHeight,
    r = devicePixelRatio;
  if (board.width !== Math.round(w * r) || board.height !== Math.round(h * r)) {
    board.width = w * r;
    board.height = h * r;
  }
  ctx.setTransform(r, 0, 0, r, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#9dcaff35";
  ctx.strokeStyle = "#9dcaff0b";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 24; x < w; x += 48) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    for (let y = 24; y < h; y += 48) ctx.fillRect(x, y, 1.4, 1.4);
  }
  for (let y = 24; y < h; y += 48) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
  const encounter = game.truce;
  const view = projection(w, h, game.objective, zoom);
  if (encounter) {
    const focus = preferences.motion ? 0 : Math.sin(Math.PI * encounter.rise);
    view.centerX = w / 2;
    view.centerY = h / 2 - (w < 700 ? 6 : 15);
    view.scale = view.scaleY =
      Math.max(0.2, Math.min((w - 18) / 1190, (h - 242) / 720)) *
      (1 + 0.26 * focus);
    view.close = false;
  }
  const close = view.close && !transition;
  scale = view.scale;
  scaleY = view.scaleY;
  if (transition) {
    const t = Math.min(1, (performance.now() - transition.start) / 1550);
    const z = 1 + (transition.zoom * outerScale - 1) * (1 - t) ** 3;
    scale *= z;
    scaleY *= z;
    if (t === 1) transition = null;
  }
  x0 = view.centerX - (encounter?.site.x ?? 550) * scale + dx;
  y0 = view.centerY - (encounter?.site.y ?? 325) * scaleY + dy;
  ctx.translate(x0, y0);
  ctx.scale(scale, scaleY);
  if (game.outer) drawOuter();
  const key = game.lands.map((c) => c.owner).join();
  if (key !== cache) {
    map.paint(game.lands);
    cache = key;
  }
  ctx.drawImage(map.canvas, -50, -50, 1200, 750);
  const offsets = new Map(),
    captures = new Map(),
    defenses = new Map(),
    sieges = new Map();
  for (const u of game.units) {
    if (u.breachAt && !sieges.has(u.to)) sieges.set(u.to, u);
  }
  for (const event of bursts) {
    if (!event.sweep)
      (event.taken ? captures : defenses).set(event.country, event);
    const offset = shake(event);
    if (!offset) continue;
    offsets.set(event.country, offset);
    map.recoil(
      ctx,
      game.lands.indexOf(event.country),
      offset,
      event.taken ? "#ffe79c" : "#ffb08d",
    );
  }
  if (!preferences.motion)
    for (const [country, event] of captures) {
      const t = (performance.now() - event.start) / 650;
      if (t < 1)
        map.spread(
          ctx,
          game.lands.indexOf(country),
          country,
          event.previous,
          t,
        );
    }
  const selected = drag?.from ?? (game.lands[hover]?.owner === 1 ? hover : -1);
  const target = !encounter && dest() ? hover : -1;
  const arrowColor = encounter
    ? onSite()
      ? "#ffbb58"
      : "#b9dfff"
    : dest()
      ? dest().owner === 1
        ? "#70ffca"
        : "#ffb16e"
      : "#cedbea";
  const alertColor = warning?.danger ? "#ff6552" : "#ffd462";
  if (encounter) drawClearing(ctx, encounter.site);
  else if (clearing && game.truceStage !== game.stage)
    drawClearing(ctx, clearing);
  if (encounter) {
    ctx.fillStyle = "#05091993";
    ctx.fillRect(-x0 / scale, -y0 / scaleY, w / scale, h / scaleY);
  }
  if (warning && !encounter) {
    ctx.save();
    ctx.shadowColor = alertColor;
    ctx.shadowBlur = 8;
    map.highlight(ctx, game.lands.indexOf(warning.city), alertColor);
    ctx.restore();
  }
  for (const c of group) map.highlight(ctx, game.lands.indexOf(c), "#7effee");
  if (!encounter && game.priority)
    map.highlight(ctx, game.lands.indexOf(game.priority), "#ffcc44");
  if (selected >= 0) map.highlight(ctx, selected, "#9eddff");
  if (target >= 0) map.highlight(ctx, target, arrowColor);
  function route(a, b, color) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 7]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const state = orders(game);
  if (!encounter) {
    for (const o of state.repeats.values()) route(o.from, o.to, "#69ffbd");
    for (const o of state.pending) route(o.from, o.to, "#ffdf89");
    for (const batch of state.queue)
      for (const o of batch) route(o.from, o.to, "#dbabff");
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  bursts = bursts.filter((b) =>
    drawBurst(
      ctx,
      b,
      !b.taken ? "#ffe58c" : b.owner === 1 ? "#ffde64" : colors[b.owner],
      close ? view : null,
    ),
  );
  for (const [i, c] of game.lands.entries()) {
    ctx.save();
    if (encounter && c.owner !== 1)
      ctx.globalAlpha = encounter.type === "toll" && c.owner ? 0 : 0.32;
    const offset = offsets.get(c);
    ctx.translate(c.x + (offset?.x ?? 0), c.y + (offset?.y ?? 0));
    const size =
      Math.max(1, Math.min(1.48, 0.93 / scale)) *
      Math.min(1, Math.sqrt(19 / game.lands.length));
    const active = group.has(c) || i === selected || i === target;
    if (state.war || state.intel) {
      const danger = c.owner === 1 && state.intel && atRisk(game, c);
      const border = c.owner === 1 && state.war && frontline(c);
      if (danger || border) {
        ctx.save();
        ctx.strokeStyle = danger ? "#ff5047" : "#ffd97a";
        ctx.lineWidth = 3 / scale;
        ctx.beginPath();
        ctx.arc(0, 0, 39 * size, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.restore();
      }
      if (danger || (state.war && c.owner)) {
        ctx.save();
        ctx.scale(1 / scale, 1 / scale);
        ctx.fillStyle = "#141625";
        ctx.fillRect(-28, -54, 56, 17);
        ctx.font = "13px Barlow";
        ctx.fillStyle = danger ? "#ff8e77" : "#aaffd7";
        ctx.fillText(
          danger ? "AT RISK" : "+" + Number(rate(game, c).toFixed(1)) + "/s",
          0,
          -46,
        );
        ctx.restore();
      }
    }
    if (game.outer && scale < 0.22) {
      ctx.fillStyle = colors[c.owner];
      ctx.strokeStyle = "#091322";
      ctx.lineWidth = 1 / scale;
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(25, 3 / scale), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      continue;
    }
    const compact = size * scale < 0.52;
    if (c === warning?.city) {
      ctx.save();
      ctx.scale(1 / scale, 1 / scale);
      const radius = compact ? 15 : 39 * size * scale;
      ctx.translate(0, compact ? 0 : -15 * size * scale);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.strokeStyle = "#25121b";
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = alertColor;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.translate(0, -radius - 3);
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(12, 9);
      ctx.lineTo(-12, 9);
      ctx.closePath();
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#241421";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = alertColor;
      ctx.fill();
      ctx.fillStyle = "#241421";
      ctx.font = "bold 15px Inter";
      ctx.fillText("!", 0, 2);
      ctx.restore();
    }
    if (compact) {
      // Keep miniature gates visible even when country names no longer fit.
      ctx.save();
      const fort = Math.max(0.42, size * scale);
      ctx.scale(fort / scale, fort / scaleY);
      ctx.translate(0, 14 - 8 / fort);
      drawCastle(
        ctx,
        c,
        game.time,
        captures.get(c),
        defenses.get(c),
        sieges.get(c),
      );
      ctx.restore();
      ctx.scale(1 / scale, 1 / scale);
      ctx.fillStyle = "#0b1728";
      ctx.strokeStyle = active ? "#fff" : colors[c.owner];
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-11, -7, 22, 14, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "white";
      ctx.font = "12px Barlow";
      ctx.fillText(c.n, 0, 0, 19);
      drawHeroes(ctx, c, 0, -21);
      if (c.core || boss(game, c)) {
        ctx.fillStyle = "#ffd865";
        ctx.fillText(boss(game, c) ? "♛" : "◆", 0, -13);
      }
      ctx.restore();
      continue;
    }
    ctx.scale(close ? 1 : size, close ? scale / scaleY : size);
    ctx.shadowColor = "#031222aa";
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = "#f6fbff";
    ctx.save();
    if (close) ctx.translate(0, 14);
    drawCastle(
      ctx,
      c,
      game.time,
      captures.get(c),
      defenses.get(c),
      sieges.get(c),
    );
    ctx.restore();
    if (close) {
      ctx.translate(0, -46);
      const label = Math.max(0.35, 1.35 / scale);
      ctx.scale(label, label);
    }
    ctx.fillStyle = i === selected ? "#1977ec" : "#0b1728";
    ctx.beginPath();
    ctx.roundRect(-29, -14, 58, 28, 4);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = active ? "white" : colors[c.owner];
    ctx.lineWidth = active ? 2.5 : 1.5;
    ctx.stroke();
    ctx.fillStyle = "white";
    ctx.save();
    ctx.translate(-21, -7);
    ctx.scale(0.58, 0.58);
    ctx.fill(new Path2D(icons.person));
    ctx.restore();
    ctx.font = "19px Barlow";
    ctx.fillText(c.n, 7, 1, 33);
    ctx.font = "14px Pixel";
    ctx.letterSpacing = "1px";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1;
    ctx.fillText(c.name.toUpperCase(), 0, close ? -24 : 29, 104);
    const bonus = defenseBonus(game, c);
    if (capital(c)) {
      ctx.fillStyle = boss(game, c) ? "#ffbb3c" : "#ffe7a2";
      ctx.font = "20px Inter";
      ctx.fillText("♛", close ? -41 : -28, close ? 0 : -30);
    }
    const shield = game.rule === "shield" && capital(c) && game.time < 20;
    const badge =
      c === game.beacon
        ? game.holder > 1
          ? "RETAKE"
          : game.holder === 1
            ? "HOLD"
            : "CAPTURE"
        : c.core
          ? "◆ REGION"
          : game.objective === "survival" && c === game.home
            ? shield
              ? "DEFEND · SHIELD " + Math.ceil(20 - game.time) + "s"
              : "DEFEND"
            : shield
              ? "SHIELD " + Math.ceil(20 - game.time) + "s"
              : lastStand(game, c)
                ? "2× RECRUITS"
                : boss(game, c)
                  ? c.summoned
                    ? "BOSS"
                    : "BOSS +20"
                  : "";
    if (badge) {
      ctx.font = "16px Barlow";
      ctx.fillStyle = "#ffdf86";
      ctx.fillText(badge, 0, close ? -42 : 47);
    }
    if (c.star) {
      ctx.fillStyle = "#ffda65";
      ctx.font = "bold 17px Inter";
      ctx.fillText(
        c.doubleStar ? "★★" : "★",
        close ? -52 : -26,
        close ? 0 : -28,
      );
    }
    drawHeroes(ctx, c, close ? 0 : 35, close ? 30 : bonus ? -58 : -30);
    if (c.blockedUntil > game.time) {
      ctx.fillStyle = "#ffae70";
      ctx.font = "16px Barlow";
      ctx.fillText(
        "NO RECRUITS " + Math.ceil(c.blockedUntil - game.time) + "s",
        0,
        47,
      );
    }
    if (bonus) {
      ctx.fillStyle = "#ffda65";
      ctx.translate(close ? 43 : 32, close ? 0 : -30);
      ctx.save();
      ctx.translate(-12, -12);
      ctx.fill(new Path2D(icons.shield));
      ctx.restore();
      ctx.fillStyle = "#071321";
      ctx.font = "bold 11px Inter";
      ctx.fillText((bonus > 0 ? "+" : "") + bonus + "%", 0, -1, 21);
    }
    ctx.restore();
  }
  drawCoin(ctx, game, scale);
  for (const hit of game.hits)
    drawClash(ctx, hit, game.time, close ? view : null);
  const fighting = drawFormations(ctx, game, bursts, scale, scaleY);
  syncCombat(
    fighting && running && !dialog.open && !transition && !encounter && !game.sweep,
  );
  if (encounter) drawSite(ctx, encounter, scale, scaleY, onSite());
  if (drag?.box) {
    ctx.fillStyle = "#69e9ff26";
    ctx.strokeStyle = "#89efff";
    ctx.lineWidth = 2 / scale;
    const rect = [
      drag.left,
      drag.top,
      drag.right - drag.left,
      drag.bottom - drag.top,
    ];
    ctx.fillRect(...rect);
    ctx.strokeRect(...rect);
  }
  const aimAt = game.lands[hover];
  const clickTarget =
    !source() && group.size && aimAt && aimAt.owner !== 1 && !drag?.box;
  if (source() || clickTarget)
    for (const s of orderSources()) {
      const x = clickTarget
          ? (aimAt.x - s.x) * scale
          : drag.tipX - x0 - s.x * scale,
        y = clickTarget
          ? (aimAt.y - s.y) * scaleY
          : drag.tipY - y0 - s.y * scaleY;
      const length = Math.hypot(x, y);
      if (length > 24) {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.scale(1 / scale, 1 / scaleY);
        ctx.rotate(Math.atan2(y, x));
        ctx.fillStyle = clickTarget ? "#ffb16e" : arrowColor;
        ctx.strokeStyle = "#091a2dcc";
        ctx.lineWidth = 2;
        ctx.lineJoin = "round";
        ctx.shadowColor = "#081528aa";
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.moveTo(16, -3);
        ctx.lineTo(length - 16, -4);
        ctx.lineTo(length - 19, -10);
        ctx.lineTo(length, 0);
        ctx.lineTo(length - 19, 10);
        ctx.lineTo(length - 16, 4);
        ctx.lineTo(16, 3);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        ctx.restore();
      }
    }
  if (recruits.length) drawRecruits(ctx, recruits, close);
  if (transition) {
    const t = Math.min(1, (performance.now() - transition.start) / 1550);
    const focus = game.home;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t * 1.35);
    ctx.translate(focus.x, focus.y);
    const extent = (1 - t * 0.55) / outerScale;
    ctx.scale(extent, extent);
    ctx.drawImage(transition.image, -600, -375, 1200, 750);
    ctx.restore();
  }
}
function aim(e) {
  const rect = board.getBoundingClientRect();
  const x = e.clientX - rect.left,
    y = e.clientY - rect.top;
  if (drag?.box) {
    drag.right = (x - x0) / scale;
    drag.bottom = (y - y0) / scaleY;
  }
  if (source()) {
    drag.tipX = x;
    drag.tipY = y;
  }
  hover =
    document.elementFromPoint(e.clientX, e.clientY) === board
      ? map.hit((x - x0) / scale, (y - y0) / scaleY)
      : -1;
  preview();
  const marker = !game.truce && !drag && markerAt(e, board);
  if (marker) {
    $("#hint").textContent = heroHint(marker);
    board.style.cursor =
      marker.owner === 1 && marker.heroes?.length > 1 ? "pointer" : "help";
  }
}
function cancelDrag() {
  const id = drag?.id;
  drag = null;
  hover = -1;
  if (id !== undefined && board.hasPointerCapture(id))
    board.releasePointerCapture(id);
  preview();
}
function order(sources, target) {
  if (raceAction({ type: "order", sources: sources.map(c => game.lands.indexOf(c)),
    index: game.lands.indexOf(target), value: +slider.value })) return;
  if (!issue(game, sources, target, +slider.value)) return;
  if (!game.time && !orders(game).tactics) running = true;
  autosave();
}
board.ondblclick = (e) => {
  if (game.truce || !progress.ranks.smart || game.sweep || transition) return;
  aim(e);
  const c = game.lands[hover];
  if (c?.owner !== 1) return;
  group.clear();
  for (const land of neighbors(c)) group.add(land);
  update();
};
board.onpointerdown = (e) => {
  if (
    transition ||
    game.sweep ||
    drag ||
    !e.isPrimary ||
    (e.button !== 0 && e.button !== 1)
  )
    return;
  if (game.truce) {
    const t = game.truce;
    if (t.phase !== "active" || t.abstain || e.button !== 0) return;
    aim(e);
    const c = game.lands[hover];
    if (c?.owner !== 1 || c.n <= 1) return;
    board.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, from: hover, x: e.clientX, y: e.clientY };
    aim(e);
    return;
  }
  if (e.button === 1 || e.altKey) {
    e.preventDefault();
    board.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx, dy, pan: true };
    return;
  }
  aim(e);
  const marker = markerAt(e, board);
  if (marker && !pinning && !orders(game).mobilize && !e.shiftKey) {
    if (!raceAction({ type: "hero", index: game.lands.indexOf(marker) })) rotateHero(marker);
    $("#hint").textContent = heroHint(marker);
    return;
  }
  if (orders(game).mobilize) {
    if (game.lands[hover]?.owner === 1 &&
        !raceAction({ type: "mobilize", index: hover, value: +slider.value }))
      order(region(game, false), game.lands[hover]);
    orders(game).mobilize = false;
    update();
    return;
  }
  if (pinning) {
    if (game.lands[hover]?.owner === 1 && !raceAction({ type: "pin", index: hover })) game.priority = game.lands[hover];
    pinning = false;
    update();
    return;
  }
  board.setPointerCapture(e.pointerId);
  if (e.shiftKey && progress.ranks.box) {
    drag = { id: e.pointerId, box: true };
    aim(e);
    drag.left = drag.right;
    drag.top = drag.bottom;
    return;
  }
  const from = game.lands[hover]?.owner === 1 ? hover : undefined;
  drag = { id: e.pointerId, from, x: e.clientX, y: e.clientY, dx, dy };
  aim(e);
};
board.onpointermove = (e) => {
  if (!e.isPrimary) return;
  if (drag && !drag.box && !source()) {
    dx = drag.dx + e.clientX - drag.x;
    dy = drag.dy + e.clientY - drag.y;
    return;
  }
  aim(e);
};
board.onpointerup = (e) => {
  if (drag?.id !== e.pointerId) return;
  if (game.truce) {
    aim(e);
    if (onSite() && source()?.owner === 1 &&
      !raceAction({ type: "commit", index: drag.from, value: +slider.value }))
      commitTroops(game, source(), eventAmount(source(), +slider.value));
    cancelDrag();
    update();
    return;
  }
  if (drag.pan) return cancelDrag();
  aim(e);
  const c = game.lands[hover];
  const click = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5;
  if (drag.box) {
    group.clear();
    const { left, top, right, bottom } = drag;
    for (const land of game.lands)
      if (
        land.owner === 1 &&
        land.x >= Math.min(left, right) &&
        land.x <= Math.max(left, right) &&
        land.y >= Math.min(top, bottom) &&
        land.y <= Math.max(top, bottom)
      )
        group.add(land);
  } else if (
    click &&
    progress.ranks.command &&
    c?.owner === 1 &&
    c === source()
  ) {
    if (!group.delete(c)) group.add(c);
  } else if (dest() || (click && group.size && c && c.owner !== 1)) {
    order(orderSources(), c);
    group.clear();
  } else if (click && !c) group.clear();
  cancelDrag();
  update();
};
board.onpointercancel = board.onlostpointercapture = (e) => {
  if (drag?.id === e.pointerId) cancelDrag();
};
board.onpointerleave = () => {
  if (!drag) {
    hover = -1;
    preview();
  }
};
window.addEventListener("blur", cancelDrag);
window.addEventListener("keydown", (e) => {
  if (
    e.defaultPrevented ||
    e.key !== "Escape" ||
    document.querySelector("dialog[open]")
  )
    return;
  e.preventDefault();
  if (e.repeat) return;
  if (group.size || pinning || drag || orders(game).mobilize) {
    orders(game).mobilize = false;
    group.clear();
    pinning = false;
    cancelDrag();
    update();
  } else {
    openPause();
  }
});
for (const button of document.querySelectorAll("#presets button")) {
  button.onclick = () => {
    slider.value = button.value;
    update();
    autosave();
  };
}
slider.oninput = update;
slider.onchange = autosave;
$("#pause").onclick = () => {
  if (!game.truce && orders(game).tactics) resumeOrders(game);
  running = !running;
  update();
  autosave();
};
$("#speed").onclick = () => {
  speed = speed === 1 ? 2 : 1;
  update();
  autosave();
};
function camera(value) {
  return projection(
    board.clientWidth,
    board.clientHeight,
    game.objective,
    value,
  );
}
function changeZoom(value, x, y) {
  const min = game.outer ? 1 / outerScale : 0.5;
  const next = Math.max(min, Math.min(Math.max(3, 5 / camera(1).scale), value));
  if (next === min) dx = dy = 0;
  else ({ dx, dy } = zoomAt(camera(zoom), camera(next), dx, dy, x, y));
  zoom = next;
  $("#world").textContent = zoom < 0.6 ? "Region" : "World";
}
alertButton.onclick = () => {
  if (!warning) return;
  const nextZoom = board.clientWidth <= 540 ? 2 : 1.25;
  const view = camera(nextZoom);
  changeZoom(nextZoom);
  dx = (550 - warning.city.x) * view.scale;
  dy = (325 - warning.city.y) * view.scaleY;
};
$("#plus").onclick = () => changeZoom(zoom * 1.35);
$("#minus").onclick = () => changeZoom(zoom / 1.35);
$("#world").onclick = () => {
  dx = dy = 0;
  changeZoom(zoom < 0.6 ? 1 : 1 / outerScale);
};
board.onwheel = (e) => {
  if (game.truce || drag || transition) return;
  e.preventDefault();
  const rect = board.getBoundingClientRect();
  changeZoom(
    zoom *
      Math.exp(
        -Math.max(-100, Math.min(100, e.deltaY)) * (e.ctrlKey ? 0.01 : 0.003),
      ),
    e.clientX - rect.left,
    e.clientY - rect.top,
  );
};
$("#fit").onclick = () => {
  dx = dy = 0;
  changeZoom(1);
};
const debug = $("#debug");
let currentRoll;
$("#jump-ten").onclick = () => {
  debug.open = false;
  enterLab();
  const practice = createMap10Campaign(game.officer);
  practice.home.n += startingArmyBonus(practice, progress.ranks.army);
  practice.progress = progress;
  loadMap(practice);
  baseline = structuredClone(game);
  notify(game, `Map 10 · Practice · No coins or records`);
  update();
};

function debugControls() {
  $("#replay").textContent = currentRoll ? "Restart roll" : "Test roll";
  $("#reroll").hidden = $("#exit-test").hidden = !currentRoll?.test;
  $("#debug-info").textContent =
    currentRoll && !currentRoll.test
      ? "Restart keeps your earned rewards."
      : "Test rolls leave your campaign unchanged.";
}
function replay() {
  const { offers, test } = currentRoll;
  if (matchMedia("(max-width:950px)").matches) debug.open = false;
  treasure(
    offers,
    test
      ? null
      : (key, rank, evolution) => {
          takeReward(game, key, rank, evolution);
          delete game.pendingOffers;
          closeRoll();
          update();
          if (progressAction(game)) checkProgress();
          else autosave();
        },
  );
}
function openRoll(test) {
  modal(test ? "Test chest" : "Level " + (game.factions[1].level + 1), "");
  currentRoll = {
    test,
    offers: test
      ? rollRewards(game.factions[1], Math.random, progress.ranks.fortune)
      : (game.pendingOffers ??= campaignOffers(game)),
  };
  if (!test) {
    autosave();
    chooseTrack();
  }
  dialog.append(debug);
  $("#leave-preview").hidden = !test;
  debugControls();
  replay();
}
function closeRoll() {
  clearTreasure();
  currentRoll = null;
  document.body.append(debug);
  $("#leave-preview").hidden = true;
  debugControls();
  dialog.close();
}
$("#replay").onclick = () => (currentRoll ? replay() : openRoll(true));
$("#reroll").onclick = () => {
  if (!currentRoll?.test) return;
  currentRoll.offers = rollRewards(
    game.factions[1],
    Math.random,
    progress.ranks.fortune,
  );
  chooseTrack();
  replay();
};
$("#exit-test").onclick = closeRoll;
$("#leave-preview").onclick = closeRoll;
$("#fold").onclick = () => (debug.open = false);
debug.ontoggle = () => {
  if (!debug.open && !currentRoll) stopMusic();
};
setupMusic(() => (currentRoll ? replay() : chestMusic()));
setupBackground($("#background-track"));
function checkProgress() {
  const action = progressAction(game);
  if (action === "reward") {
    openRoll(false);
  } else if (action) {
    if (action === "region") {
      const image = map.canvas,
        previousZoom = zoom;
      const next = create(game);
      loadMap(next);
      autosave();
      if (!preferences.motion)
        transition = { image, zoom: previousZoom, start: performance.now() };
      notify(
        game,
        "Region secured · " + next.cores.at(-1).name + " now fights as one",
      );
      update();
      return;
    }
    const before = progress.coins;
    clearMap(game, record);
    saveProgress();
    const unlocked =
      !game.practice &&
      game.stage > record &&
      officers.find((o) => o.unlock === game.stage);
    if (!game.practice && game.stage > record) {
      record = game.stage;
      if (!suspended) storeSetting("war-best", record);
    }
    const preview = candidates.filter(
      (c) =>
        game.discovery.found.includes(c.id) &&
        !game.discovery.previewed?.includes(c.id),
    );
    game.discovery.previewed = [...game.discovery.found];
    loadMap(create(game));
    autosave();
    briefing(unlocked);
    if (preview.length)
      $("#details").insertAdjacentHTML(
        "afterbegin",
        '<div class="award">New recipes · ' +
          preview.map((c) => c.name).join(", ") +
          "</div>",
      );
    if (!game.practice)
      $("#details").insertAdjacentHTML(
        "afterbegin",
        '<div class="victory-pay">Map ' +
          (game.stage - 1) +
          " cleared · +" +
          (progress.coins - before) +
          " coins</div>",
      );
  }
}
function briefing(unlocked) {
  const { stage, objective, regions, rule } = game;
  const mode = regions
    ? objectiveText(game)
    : objective === "hill"
      ? "King of the Hill"
      : objective === "survival"
        ? "Survival"
        : rule === "boss"
          ? "Boss battle"
          : "Conquest";
  const orders =
    stage === 1
      ? "Drag from your blue country to attack. Defeat Crimson and its marching armies to win."
      : regions && game.outer
        ? "Defeat the local rivals to unite this region. Use World to watch for raids from the surrounding lands."
        : objective === "survival"
          ? "Defend " +
            game.home.name +
            " for 90 seconds. Waves arrive every 15 seconds. Eliminate rivals early and repel one final wave."
          : objective === "hill"
            ? "Hold " +
              game.beacon.name +
              " for 60 seconds without interruption, or defeat all rivals and claim the beacon. Changing hands resets the timer."
            : game.allied
              ? "The rivals are allied. Defeat their countries and marching armies."
              : "Eliminate the rival countries and their marching armies.";
  const ruleArt = {
    support: "frontline",
    supply: "march",
    armor: "fortress",
    shield: "frontline",
    boss: "bloodlust",
    siege: "castle",
    stand: "reinforcement",
  };
  modal(game.realm, "");
  dialog.classList.add("briefing");
  paintVista($("#vista"), game);
  $("#chapter").textContent =
    "Map " +
    stage +
    "  ◆  " +
    (game.enemies === 1
      ? "Duel"
      : game.allied
        ? "Allied rivals"
        : "Free-for-all");
  const details = $("#details");
  details.replaceChildren();
  if (unlocked) {
    const award = document.createElement("div");
    award.className = "award";
    award.textContent = unlocked.name + " unlocked for your next run";
    details.append(award);
  }
  for (const [icon, title, description] of [
    [
      objective === "hill"
        ? "industry"
        : objective === "survival"
          ? "fortress"
          : "reserve",
      mode,
      orders,
    ],
    [ruleArt[rule], ...rules[rule]],
  ]) {
    const row = document.createElement("div");
    row.className = "order";
    row.append(sprite(icon, "#77bbff"));
    const copy = document.createElement("div");
    const heading = document.createElement("strong");
    heading.textContent = title;
    copy.append(heading, description);
    row.append(copy);
    details.append(row);
  }
  if (stage === 10 && !game.phase && Object.keys(trainingPerks).some(k => progress.ranks[k])) {
    const note = document.createElement("p");
    note.textContent = "From here on, matching campaign perks reduce military training bonuses. Check Upgrades in the main menu for current values.";
    details.append(note);
  }
  const risk = objectiveWarning(game);
  if (risk) {
    const caution = document.createElement("div");
    caution.className = "mission-risk";
    caution.innerHTML =
      '<span class="warning-icon" aria-hidden="true">!</span>';
    caution.append(
      objective === "survival"
        ? risk.message
        : "If a rival holds " +
            game.beacon.name +
            " for 60 seconds, your run ends.",
    );
    details.insertBefore(caution, details.lastElementChild);
  }
  $("#ok").textContent = game.time ? "Return to battle" : "Enter battle";
}
$("#objective").onclick = () => briefing();
for (const key of ["freeze", "rally"])
  $("#" + key).onclick = () => {
    if (!raceAction({ type: "ability", key })) useAbility(game, key);
    update();
  };
$("#officer").onclick = () => {
  modal(
    "Commanders",
    "Best map cleared · " + record + ". Choose a commander for your next run.",
  );
  for (const ai of game.commanders) {
    const row = document.createElement("p");
    row.textContent =
      names[ai.id] +
      " · " +
      ai.personality +
      " · " +
      tendencies[ai.personality];
    $("#details").append(row);
  }
  for (const c of candidates)
    if (progress.recipes?.includes(c.id))
      $("#details").insertAdjacentHTML("beforeend", discoveryCard(c));
  for (const [i, o] of officers.entries()) {
    const b = document.createElement("button");
    b.className = "officer";
    b.setAttribute("aria-pressed", i === officer);
    b.disabled = o.unlock > record;
    b.innerHTML =
      o.name +
      (b.disabled
        ? " · Clear map " + o.unlock
        : officer === i
          ? " · Selected"
          : "") +
      "<small>" +
      o.effect +
      "</small>";
    b.prepend(sprite(o.perk ?? "reserve"));
    b.onclick = () => {
      officer = i;
      if (!suspended) storeSetting("war-officer", i);
      if (!game.truce && game.stage === 1 && !game.time && !game.units.length) {
        loadMap(create(null, { officer, progress }));
        autosave();
      }
      dialog.close();
    };
    $("#details").append(b);
  }
};
function resetDisabledOrders() {
  if (!game.orders) return;
  for (const k of ["sync", "repeat", "war", "intel", "mobilize", "tactics"])
    if (!progress.ranks[k]) game.orders[k] = false;
  if (!progress.ranks.repeat) game.orders.repeats.clear();
  if (!progress.ranks.sync) game.orders.pending = [];
  if (!progress.ranks.tactics) game.orders.queue = [];
}
function loadMap(next) {
  newRecord = null;
  group.clear();
  pinning = false;
  cancelDrag();
  bursts = [];
  recruits = [];
  revealAt = 0;
  map =
    game.outer?.lands === next.lands
      ? outerMap
      : terrain(next.lands, next.stage, next.outline, !!next.race);
  normalizeCampaign(next);
  game = next;
  setBackgroundStage(game.stage);
  clearing =
    game.stage % 3 === 0 && game.truceStage !== game.stage
      ? findSite(game)
      : null;
  game.progress = progress;
  seedHeroes(game);
  game.activeEvolutions ??= [];
  if (!game.discovery) beginDiscovery(game, suspended ? pool : undefined);
  if (!progress.ranks.priority) game.priority = null;
  resetDisabledOrders();
  game.income ??= campaignIncome();
  game.nextCoin ??= game.time + 6;
  game.defeated ??= new Set();
  game.academyCredit ??= 0;
  if (game.outer) {
    game.outer.progress = progress;
    game.outer.defeated ??= new Set();
  }
  mountLogistics(game, race ? raceAction : null);
  outerMap = game.outer
    ? terrain(game.outer.lands, game.stage, game.outer.outline, !!game.race)
    : null;
  outerCache = "";
  $("#world").hidden = !game.outer;
  hover = -1;
  transition = null;
  cache = "";
  running = false;

  speed = preferences.speed;
  $("#fit").click();
  update();
}
$("#pin").onclick = () => {
  group.clear();
  if (game.priority) {
    if (!raceAction({ type: "pin", index: null })) game.priority = null;
  } else pinning = !pinning;
  update();
};
let suspended, baseline;
const selectedIds = readSetting("war-test-pool")?.split(",").map(Number) ?? [];
const pool = new Set(
  candidates.filter((c) => selectedIds.includes(c.id)).map((c) => c.id),
);
function enterLab() {
  if (suspended) return;
  autosave();
  suspended = {
    game,
    progress,
    ownedProfile,
    running,
    speed,
    percent: slider.value,
    record,
    officer,
    saved,
    saveError,
  };
  ownedProfile = structuredClone(ownedProfile);
  ownedProfile.recipes =
    profile(readSetting("war-test-progress")).recipes ?? [];
  progress = { ...ownedProfile };
  saved = null;
  const copy = structuredClone(game);
  copy.progress = progress;
  beginDiscovery(copy, pool);
  copy.feats = [];
  baseline = structuredClone(copy);
  loadMap(copy);
  running = suspended.running;
}
function exitLab() {
  const real = suspended;
  suspended = baseline = null;
  testing = false;
  ({ progress, ownedProfile, record, officer, saved, saveError } = real);
  loadMap(real.game);
  running = real.running;
  speed = real.speed;
  slider.value = real.percent;
  $("#debug-meta").textContent = "Test upgrades";
  update();
  if (real.fromTitle) showTitle();
}
async function labAction(key, mode) {
  if (key === "pool") storeSetting("war-test-pool", [...pool].join(","));
  if (key === "exit") exitLab();
  if (key === "fresh") {
    testing = false;
    progress = { ...ownedProfile };
    newCampaign();
  }
  if (key === "store") openShop(true);
  if (key === "setup") {
    running = mode !== "duel";
    update();
  }
  if (key === "level") {
    update();
    checkProgress();
  }
  if (key === "resume") {
    const session = suspended;
    const snapshot = await readCampaign("sandbox").catch(() => null);
    if (session !== suspended) return;
    if (!snapshot) {
      notify(game, "No saved test campaign");
      update();
      return;
    }
    progress = {
      ...ownedProfile,
      ...snapshot.game.progress,
      recipes: ownedProfile.recipes,
    };
    loadMap(snapshot.game);
    ownedProfile = { ...progress };
    baseline = structuredClone(game);
    slider.value = snapshot.percent;
    running = snapshot.running;
    speed = snapshot.speed;
    update();
  }
  if (key === "reset" || key === "replay") {
    const next = structuredClone(baseline);
    if (key === "replay") next.activeEvolutions = [...game.activeEvolutions];
    progress = next.progress;
    progress.recipes = ownedProfile.recipes;
    ownedProfile = { ...progress };
    testing = false;
    loadMap(next);
  }
  last = performance.now();
}
$("#debug-meta").onclick = () => {
  debug.open = false;
  enterLab();
  openLab({ g: game, pool, action: labAction });
};
function discoveryCard(c) {
  return `<div class="discovery"><b>${c.name}</b><br>${c.feat}<p>${c.effect}</p><small>${recipe(c)}<br>Available in future runs</small></div>`;
}
function showFinds() {
  const found = candidates.filter((c) => game.discovery.found.includes(c.id));
  if (!found.length) return;
  const detail = $("#details");
  const results = document.createDocumentFragment();
  results.append(...detail.childNodes);
  let i = 0;
  function show() {
    detail.innerHTML = `<b>Recipe discovered · ${i + 1} / ${found.length}</b>${discoveryCard(found[i])}<button id="next-find">${i + 1 === found.length ? "View results" : "Next discovery"}</button>`;
    $("#next-find").onclick = () => (++i < found.length ? show() : finish());
  }
  function finish() {
    detail.replaceChildren(results);
    $("#ok").textContent = "New game";
    $("#ok").onclick = newCampaign;
    if (suspended?.demo) {
      $("#ok").textContent = "Try next run’s choice";
      $("#ok").onclick = () => launchTest("pick");
    }
    $("#cancel").style.display = "flex";
  }
  $("#cancel").style.display = "none";
  $("#ok").textContent = "Skip to results";
  $("#ok").onclick = finish;
  show();
}
function openShop(sandbox = false) {
  const title = dialog.classList.contains("title-screen");
  if (!sandbox && !title) return;
  let startRank = progress.ranks.army;
  const panel = openStore({
    game,
    progress: ownedProfile,
    debug: sandbox,
    groups,
    onChange(key, enabled) {
      const previous = progress.ranks;
      if (key) {
        testing = key !== "reset";
        progress.ranks = testing
          ? previewRanks(previous, key, enabled)
          : ownedProfile.ranks;
        $("#debug-meta").textContent = testing
          ? "Upgrades · Testing"
          : "Test upgrades";
        if (!progress.ranks.priority) {
          game.priority = null;
          pinning = false;
        }
        if (!progress.ranks.command) group.clear();
        if (progress.ranks.cooldown !== previous.cooldown) {
          const ratio =
            (1 - 0.03 * progress.ranks.cooldown) /
            (1 - 0.03 * previous.cooldown);
          for (const ability of ["freeze", "rally"]) {
            const remaining = game.cooldown[ability] - game.time;
            if (remaining > 0)
              game.cooldown[ability] = game.time + remaining * ratio;
          }
        }
        const state = orders(game);
        if (enabled && ["sync", "repeat", "war", "intel"].includes(key))
          state[key] = true;
        resetDisabledOrders();
      } else {
        progress.auto = ownedProfile.auto;
        progress.coins = ownedProfile.coins;
        if (!testing) progress.ranks = ownedProfile.ranks;
        saveProgress();
      }
      if (sandbox && !title && game.ends === null && game.home.owner === 1) {
        const delta =
          startingArmyBonus(game, progress.ranks.army) -
          startingArmyBonus(game, startRank);
        game.home.n = Math.max(0, game.home.n + delta);
      }
      startRank = progress.ranks.army;
      mountLogistics(game);
      update();
      if ($("#title-shop small"))
        $("#title-shop small").textContent = progress.coins + " coins";
    },
  });
  panel.addEventListener(
    "close",
    () => {
      last = performance.now();
    },
    { once: true },
  );
}
$("#rule").onclick = () =>
  modal(
    rules[game.rule][0],
    rules[game.rule][1] +
      "</p><p>Crowns mark original capitals. Drag to preview the current attack and defense.",
  );
$("#campaign").onclick = () => {
  const summary = game.factions.slice(1, game.enemies + 2).map((f, i) => {
    const upgrades = Object.entries(f.build)
      .filter(([, n]) => n)
      .map(
        ([k, n]) =>
          perks[k][0] + " ×" + n + "/" + limits[k] + (i === 0 ? " — " + perks[k][1](n) : ""),
      );
    for (const [key, until] of Object.entries(f.until ?? {}))
      if (until > game.time) upgrades.push(tactics[key][0] + " · " + Math.ceil(until - game.time) + "s");
    return (
      "<b>" +
      names[i + 1] +
      " · Lv " +
      f.level +
      "</b><br>" +
      (upgrades.join(i === 0 ? "<br>" : ", ") || "No upgrades yet") +
      (i === 0 ? "<br>Base frontline defense +10%" : "") +
      (f.build.momentum
        ? "<br>Conquest streak " +
          f.streak +
          " · +" +
          5 * Math.min(f.streak, 4) * f.build.momentum +
          "% speed"
        : "")
    );
  });
  const build = game.factions[1].build;
  const recipes = evolutions.map(
    ([name, a, b, desc]) =>
      "<b>" +
      name +
      (build[a] && build[b] ? " · Active" : "") +
      "</b><br>" +
      perks[a][0] +
      " + " +
      perks[b][0] +
      " · " +
      desc,
  );
  modal(
    race ? "Race upgrades" : "Campaign",
    summary[0] +
      "</p><h3>Automatic evolutions</h3><p>" +
      recipes
        .concat(
          game.discovery.pool.length
            ? [
                "<h3>Level-up evolutions</h3>",
                ...candidates
                  .filter((c) => game.discovery.pool.includes(c.id))
                  .map(
                    (c) =>
                      `<b>${c.name} · ${status(game, c)}</b><br>${recipe(c)} · ${c.effect}`,
                  ),
              ]
            : [],
          summary.slice(1),
        )
        .join("</p><p>"),
  );
};
function modal(title, body, restart = false) {
  menuBack = null;
  dialog.classList.remove(
    "briefing",
    "title-screen",
    "menu-page",
    "from-title",
  );
  $("#chapter").textContent = "Map " + game.stage + "  ◆  " + game.realm;
  if (body) paintVista($("#vista"), game);
  stopMusic();
  cancelDrag();
  $("h2").textContent = title;
  $("#details").innerHTML = "<p>" + body + "</p>";
  $("#cancel").textContent = suspended ? "Exit sandbox" : "Main menu";
  $("#cancel").style.display = restart ? "flex" : "none";
  $("#ok").textContent = restart ? "New game" : "Return to map";
  $("#ok").onclick = () => {
    if (restart) {
      newCampaign();
      return;
    }
    dialog.close();
  };
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
dialog.oncancel = (e) => {
  if (menuBack || dialog.classList.contains("menu-page")) {
    e.preventDefault();
    if (!dialog.hasAttribute("aria-busy")) menuBack?.();
    return;
  }
  if (currentRoll?.test) {
    e.preventDefault();
    closeRoll();
    return;
  }
  if (game.ends !== null || $("#choices")) e.preventDefault();
  $("#skip")?.click();
};
$("#cancel").onclick = () => {
  if (!suspended) return titleScreen();
  dialog.close();
  exitLab();
};
let menuBack,
  saved,
  saveError = "";
function menuPage(title, content, back) {
  modal(title, "");
  menuBack = back;
  if (back === showTitle) dialog.classList.add("from-title");
  dialog.classList.add("menu-page");
  paintVista($("#vista"), game);
  $("#details").innerHTML =
    content + (back ? '<button id="back">Back</button>' : "");
  if (back) $("#back").onclick = back;
  $("#details button:enabled")?.focus({ preventScroll: true });
}

function menuLinks(back) {
  $("#settings").onclick = () => settings(back);
  $("#guide").onclick = () => {
    $("#help").click();
    menuBack = back;
    if (back === showTitle) {
      dialog.classList.add("from-title");
      $("#chapter").textContent = "Strategy of War";
    }
    $("#ok").textContent = "Back";
    $("#ok").onclick = back;
    $("#ok").focus({ preventScroll: true });
  };
}

const links = `<div class="menu-links">
  <button id="settings">${svg("settings")}Settings</button>
  <button id="guide">${svg("help")}How to play</button>
</div>`;

async function titleScreen() {
  campaignActive = false;
  running = false;
  setBackgroundStage(null);
  menuPage("Strategy of War", '<p role="status">Loading campaign…</p>');
  dialog.classList.add("title-screen");
  try {
    saved = await readCampaign();
    saveError = "";
  } catch {
    saved = null;
    saveError = "Can't read the local save. Saving may be unavailable.";
  }
  showTitle();
}

function playtests(back) {
  menuPage(
    "Debug playtests",
    `
    <div id="playtests">
      <small>Each shortcut starts a fresh sandbox. Your campaign stays saved separately.</small>
      <button class="primary" data-test="lab">Test all 30 evolutions</button>
      <h3>Discovery</h3>
      <div><button data-test="loss">Loss reveal</button><button data-test="pick">Level-up choice</button></div>
      <h3>Heroes and conquest</h3>
      <div><button data-test="duel">Hero duel</button><button data-test="chain">Five captures</button>
      <button data-test="ward">Mage Ward</button><button data-test="rescue">Extraction</button></div>
      <h3>Rivals · Same battlefield</h3>
      <div><button data-test="raider">Raider</button><button data-test="warden">Warden</button><button data-test="tactician">Tactician</button></div>
      <h3>World events</h3>
      <div><button data-test="devourer">Devourer</button><button data-test="crownwatch">Crownwatch</button><button data-test="toll">Toll Gate</button></div>
    </div>`,
    back,
  );
  $("#chapter").textContent = "Strategy of War";
  for (const button of document.querySelectorAll("[data-test]"))
    button.onclick = () => launchTest(button.dataset.test);
}

function launchTest(mode) {
  dialog.close();
  debug.open = false;
  if (!suspended) {
    enterLab();
    suspended.fromTitle = true;
  }
  const demo = mode === "loss" || mode === "pick";
  suspended.demo = demo;
  ownedProfile = structuredClone(suspended.ownedProfile);
  ownedProfile.recipes = demo
    ? mode === "pick"
      ? [24]
      : []
    : (profile(readSetting("war-test-progress")).recipes ?? []);
  progress = { ...ownedProfile };
  testing = false;
  const next = create(null, { progress });
  beginDiscovery(next, demo ? [24] : pool);
  slider.value = 50;
  if (mode === "loss") {
    const target = next.lands[0];
    dispatch(next, next.home, target, 40);
    Object.assign(next.units[0], { x: target.x, y: target.y });
    step(next, 0.01);
    setup(next, "defeat");
  } else if (mode === "pick") {
    upgrade(next, 1, "reserve");
    upgrade(next, 1, "march");
    next.factions[1].xp = next.factions[1].need;
  } else if (Object.hasOwn(tendencies, mode)) {
    setupRival(next, mode);
    notify(next, mode + " · " + tendencies[mode]);
  } else if (mode !== "lab") {
    if (mode === "ward") next.activeEvolutions.push(26);
    if (mode === "rescue") next.activeEvolutions.push(27);
    if (mode === "chain") next.activeEvolutions.push(4, 30);
    setup(next, mode);
  }
  loadMap(next);
  renderTruce(game);
  baseline = structuredClone(game);
  if (mode === "lab") openLab({ g: game, pool, action: labAction });
  else if (mode === "pick") checkProgress();
  else if (mode !== "duel") running = true;
  update();
}

function raceAction(action) {
  if (!race) return false;
  race.action({ ...action, stage: game.stage, phase: game.phase });
  return true;
}

function clearRaceBoard() {
  raceBoard.clear();
  shownOffers = null;
  running = false;
  clearTreasure();
  $("#details").replaceChildren();
  dialog.close();
  $("#logistics-panel")?.close();
  $("#command-panel").open = false;
  cancelDrag();
}

function renderRace(run, sweeping) {
  const changed = game !== run.game;
  if (changed) {
    clearTreasure();
    $("#details").replaceChildren();
    dialog.close();
    progress = run.game.progress;
    loadMap(run.game);
    speed = 1;
    running = true;
    update();
    if (!game.time && game.stage > 1 && !game.phase) briefing();
  }
  if (run.offers && shownOffers !== run.offers) {
    shownOffers = run.offers;
    $("#logistics-panel")?.close();
    modal("Level " + (game.factions[1].level + 1), "");
    const { reward, offers } = run;
    const cards = offers.map(card => ({
      ...card,
      description: rewardText(game.factions[1], card.key, card.rank),
    }));
    treasure(cards, key => raceAction({
      type: "pick", index: offers.findIndex(card => card.key === key), reward,
    }));
  } else if (!run.offers && !game.truce && $("#choices")) {
    shownOffers = null;
    clearTreasure();
    dialog.close();
    $("#details").replaceChildren();
  }
  battleEffects(performance.now(), sweeping);
  update();
}

async function openRace(code = "") {
  if (race) return;
  dialog.inert = true;
  try {
    const [{ raceClient }, board] = await Promise.all([
      import("./race/client.js"), import("./race/board.js"),
    ]);
    const solo = progress;
    raceBoard = board.raceBoard(renderRace);
    race = raceClient({
      url: raceUrl,
      onSnapshot(message) {
        clearRaceBoard();
        slider.value = preferences.percent;
        raceBoard.snapshot(message);
      },
      onFrame: raceBoard.frame,
      onLobby: clearRaceBoard,
      onExit() {
        clearRaceBoard();
        race = raceBoard = null;
        document.body.classList.remove("racing");
        progress = solo;
        loadMap(create(null, { officer, progress }));
        const url = new URL(location.href);
        url.searchParams.delete("room");
        history.replaceState(null, "", url);
        titleScreen();
      },
    });
    document.body.classList.add("racing");
    dialog.close();
    race.open(code);
  } catch (error) {
    console.error(error);
    race = raceBoard = null;
    document.body.classList.remove("racing");
    if (!dialog.open) showTitle();
    $("#multiplayer").textContent = "Multiplayer unavailable · Retry";
  } finally {
    dialog.inert = false;
  }
}

function showTitle() {
  setBackgroundStage(null);
  const run = saved?.game;
  const best = bestRun
    ? "Personal best · " + runLabel(bestRun)
    : "Campaigns autosave in this browser";
  menuPage(
    "Strategy of War",
    `
    <div class="menu-actions">
      <button id="continue" class="primary" ${run ? "" : "disabled"}>
        Continue campaign
        <small></small>
      </button>
      <button id="new-game" class="${run ? "" : "primary"}">New campaign</button>
      ${raceUrl ? '<button id="multiplayer">Multiplayer<small>Private race · 2 players</small></button>' : ""}
      ${links}
      <div class="locked">
        <button id="title-debug">Debug playtests<small>30 evolutions + scenarios</small></button>
        <button id="title-shop">Upgrades <small>${progress.coins} coins</small></button>
      </div>
      <div class="record">${saveError || best}</div>
    </div>`,
  );
  dialog.classList.add("title-screen");
  paintVista($("#vista"), run ?? game);
  $("#continue small").textContent = run
    ? `Map ${run.stage} · ${run.realm} · Level ${run.factions[1].level}`
    : "No saved campaign";
  if (raceUrl) $("#multiplayer").onclick = () => openRace();
  $("#title-debug").onclick = () => playtests(showTitle);
  $("#title-shop").onclick = () => openShop();
  $("#continue").onclick = async () => {
    const menu = $("#details");
    menu.inert = true;
    try {
      saved = await readCampaign();
    } catch {
      return titleScreen();
    } finally {
      menu.inert = false;
    }
    if (!saved) return showTitle();
    activateCampaign();
    loadMap(saved.game);
    slider.value = saved.percent;
    speed = saved.speed;
    running = saved.running;
    update();
    dialog.close();
    if (game.ends || game.pendingOffers) checkProgress();
  };
  $("#new-game").onclick = () =>
    saved || saveError ? confirmNew(showTitle) : newCampaign();
  menuLinks(showTitle);
}

function newCampaign() {
  slider.value = preferences.percent;
  loadMap(create(null, { officer, progress }));
  if (suspended) baseline = structuredClone(game);
  else {
    activateCampaign();
    autosave();
  }
  briefing();
}

function confirmNew(back) {
  menuPage(
    "New campaign?",
    `
    <p>Starting over will replace your campaign and all its upgrades. Your coins, permanent upgrades, best map and unlocked commanders stay.</p>
    <button id="replace">Start new campaign</button>`,
    back,
  );
  if (back === showTitle) $("#chapter").textContent = "Strategy of War";
  $("#back").focus();
  $("#replace").onclick = async () => {
    if (suspended && saved && !(await storeCampaign(null))) return;
    newCampaign();
  };
}

function pauseMenu() {
  autosave();
  menuPage(
    "Campaign paused",
    `
    <div class="menu-actions">
      <button id="resume" class="primary">Resume</button>
      ${links}
      <button id="save-exit">Save and exit to main menu</button>
      <button id="restart">Restart campaign</button>
    </div>`,
  );
  menuBack = () => dialog.close();
  $("#resume").onclick = menuBack;
  if (suspended) {
    $("#resume").insertAdjacentHTML(
      "afterend",
      '<button id="switch-test">Debug playtests</button><button id="exit-sandbox">Exit sandbox</button>',
    );
    $("#switch-test").onclick = () => playtests(pauseMenu);
    $("#exit-sandbox").onclick = () => {
      dialog.close();
      exitLab();
    };
    $("#save-exit").textContent = suspended.fromTitle
      ? "Save test and exit to main menu"
      : "Save test and return to campaign";
    $("#restart").textContent = "Restart sandbox";
  }
  $("#save-exit").onclick = async () => {
    if (recordFeats(game)) saveProgress();
    if (await storeCampaign(snapshot())) {
      if (suspended) {
        dialog.close();
        exitLab();
      } else titleScreen();
    }
  };
  $("#restart").onclick = () => confirmNew(pauseMenu);
  menuLinks(pauseMenu);
}

async function storeCampaign(snapshot) {
  dialog.setAttribute("aria-busy", "true");
  $("#details").inert = true;
  $("footer").inert = true;
  try {
    await writeCampaign(snapshot, suspended ? "sandbox" : "current");
    saved = snapshot;
    return true;
  } catch {
    if (!$("#save-error"))
      $("#details").insertAdjacentHTML(
        "beforeend",
        '<p id="save-error" role="alert">Could not update the save. Check browser storage and try again.</p>',
      );
    return false;
  } finally {
    dialog.removeAttribute("aria-busy");
    $("#details").inert = false;
    $("footer").inert = false;
  }
}

function settings(back) {
  menuPage(
    "Settings",
    `
    <form id="preferences">
      <h3>Audio</h3>
      <label>Mute all sounds<input id="pref-muted" type="checkbox"></label>
      <label>Chest music<input id="pref-music" type="range"><output></output></label>
      <label>Background music<input id="pref-background" type="range"><output></output></label>
      <label>Sound effects<input id="pref-effects" type="range"><output></output></label>
      <h3>Gameplay</h3>
      <label>Default map speed<select id="pref-speed"><option value="1">1×</option><option value="2">2×</option></select></label>
      <label>Troops per order at campaign start<input id="pref-percent" type="range" min="1"><output></output></label>
      <label>Pause when leaving the window<input id="pref-autoPause" type="checkbox"></label>
      <label>Reduce motion<input id="pref-motion" type="checkbox"></label>
      <button type="button" id="defaults">Restore defaults</button>
      <div id="settings-status" role="status"></div>
    </form>`,
    back,
  );
  $("#chapter").textContent = "Game options";
  function sync() {
    for (const key of Object.keys(defaults)) {
      const field = $("#pref-" + key);
      if (field.type === "checkbox") field.checked = preferences[key];
      else field.value = preferences[key];
      if (field.type === "range")
        field.nextElementSibling.textContent = field.value + "%";
    }
    applyPreferences();
  }
  function change() {
    sync();
    $("#settings-status").textContent = savePreferences()
      ? ""
      : "Changes apply to this session only.";
  }
  $("#preferences").oninput = ({ target }) => {
    preferences[target.id.slice(5)] =
      target.type === "checkbox" ? target.checked : +target.value;
    change();
  };
  $("#defaults").onclick = () => {
    Object.assign(preferences, defaults);
    change();
  };
  sync();
  $("#pref-muted").focus({ preventScroll: true });
}

function openPause() {
  if (race) return;
  if (!dialog.open && game.ends === null) pauseMenu();
}
$("#menu").onclick = openPause;
window.addEventListener("blur", () => {
  if (preferences.autoPause && running) openPause();
});
$("#help").onclick = () =>
  modal(
    "How to play",
    "You command blue. March through gold coins before their countdown ends to collect them. First captures earn 1 coin, eliminating a rival earns 10, and clearing maps earns 20 plus 4 per prior map. First wins pay 40 extra, boss maps 40, special objectives 12. Spend coins in Upgrades on the main menu. Debug upgrades last until reset or reload. Each map has one handicap. Click its gold title under the factions for details. Maps 1 and 2 use conquest. From map 3, click the warning to center the map on a special objective. On Survival maps, losing the marked capital ends the run. In King of the Hill, the first side to hold the beacon for 60 uninterrupted seconds wins. Crowns mark original capitals. After eliminating all rivals, take the beacon on Hill or repel the final Survival wave. On regional maps the last two countries can surrender after the boss falls if you control 65% of the land, outnumber their garrisons four to one and no hostile marches remain. Remaining gray countries surrender automatically and grant first-capture XP.</p><p>Set the percentage once for all countries. Drag from any blue country and release over another country to attack or reinforce it. Release over water or your starting country to cancel. Your first order starts the clock. Open Upgrades in the main menu to set automatic reinforcement after unlocking Quartermaster. Orders and Logistics appear as you unlock their controls.</p><p>Earn 10 XP for each country you take for the first time on a map. Pick one of three rewards at level-up. Common grants 1 rank, Rare 2, Epic 3 and Legendary 4. Before Fortune, starting odds are 50%, 30%, 15% and 5%. Once a level costs 80 XP, the odds improve to 20%, 40%, 30% and 10%. Level costs rise to 120 XP. Excess ranks grant 10s of Field drill each. Timed bonuses earned at victory start next battle. Skipping the animation leaves your rewards unchanged. Win to advance with your upgrades. Defeat ends the run. Click the XP bar for upgrades and evolution recipes. Click your commander to see permanent unlocks and select a commander for your next run. Use Freeze at level 2 to stop enemy marches for 4s, and Rally at level 3 to reinforce your weakest country. Starting on map 2, incidents happen every 30s. Every third map a truce pauses battle by 9s for a legendary prize. Keep defenders in your Survival capital. Set your percentage and drag from a blue castle to the rising stronghold. Leave your armies at home to abstain. Chain first conquests of defended neutrals or enemy lands within 8s for 5 troops at three and 10 at five.</p><p>Your troops defend with 10% extra strength in countries sharing a border with an enemy. Gold shields show total defense bonuses, including Fortress. Fortress and conquest streaks reset on a new map. Neutral borders do not count. Hold the line adds 8% per rank.</p><p>Capitals and gold stars recruit 3 troops per second, other countries recruit 2 before upgrades. Gray countries stay neutral until captured. Faction totals include marching troops.</p><p>Tap a hero badge to change the lead. Gold leads the next attack. Mage beats Soldier, Soldier beats Archer, Archer beats Mage. A counter adds 20% strength, a lone hero adds 10%. Failed assaults surrender their hero. Heroes lost en route return to the nearest friendly castle. Ordinary armies meeting en route cancel one for one. Ties leave the defender in control with zero troops. One surviving attacker takes the country.</p><p>Drag from water or a non-blue country to pan. Scroll over a fight or use + and − to zoom in for a closer view. Middle-drag or Alt-drag to pan anywhere. On regional maps starting at map 10, choose World to see the surrounding war. Faded countries can raid you. They become playable targets when you secure your region.",
  );
update();
titleScreen().then(() => {
  const invite = new URLSearchParams(location.search).get("room");
  if (raceUrl && (invite || readTicket()))
    return openRace(invite ?? "");
  if (location.hash === "#debug") playtests(showTitle);
  if (location.hash === "#devourer") launchTest("devourer");
});
requestAnimationFrame(frame);

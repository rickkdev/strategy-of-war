import { readyMusic, muteMusic, chestMusic, stopMusic } from "./music.js";
import {
  battlePulse,
  readyBackground,
  setChestOpen,
  syncBackground,
} from "./background.js";
import { sprite } from "./art.js";
import { perks, epicTable, rarityNames as labels } from "./game.js";
import { preferences, savePreferences } from "./preferences.js";
let audio;
const fireSounds = new Map();
const mute = document.querySelector("#sound");

function unlockAudio() {
  if (!window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    readyMusic(audio);
    readyBackground(audio);
    for (const name of ["embers", "flare"]) {
      fetch("./assets/" + name + ".mp3")
        .then((response) => response.arrayBuffer())
        .then((bytes) => audio.decodeAudioData(bytes))
        .then((buffer) => fireSounds.set(name, buffer))
        .catch(() => {});
    }
  }
  if (audio.state === "suspended") audio.resume();
}
document.addEventListener("pointerdown", unlockAudio);
document.addEventListener("keydown", unlockAudio);

mute.onclick = () => {
  preferences.muted = !preferences.muted;
  savePreferences();
  applyPreferences();
};
export function applyPreferences() {
  const { muted } = preferences;
  document.body.classList.toggle("reduced-motion", preferences.motion);
  muteMusic(muted);
  syncBackground();
  mute.setAttribute("aria-pressed", String(muted));
  mute.title = muted ? "Enable sound" : "Mute sound";
}
applyPreferences();
function ping(
  start,
  end,
  duration,
  volume = 0.04,
  delay = 0,
  type = "triangle",
  output = audio?.destination,
) {
  if (!audio || preferences.muted || !preferences.effects) return;
  const wave = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime + delay;
  wave.type = type;
  wave.frequency.setValueAtTime(start, now);
  wave.frequency.exponentialRampToValueAtTime(end, now + duration);
  gain.gain.setValueAtTime((volume * preferences.effects) / 100, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  wave.connect(gain).connect(output);
  wave.start(now);
  wave.stop(now + duration);
}
const spinDelay = 480;
const spinDuration = (index) => 2700 + 350 * index;

function playFire(bus, name, level, delay = 0) {
  const buffer = fireSounds.get(name);
  if (!buffer) return;
  const source = audio.createBufferSource();
  const gain = audio.createGain();
  source.buffer = buffer;
  gain.gain.value = (level * preferences.effects) / 100;
  source.connect(gain).connect(bus);
  source.start(audio.currentTime + delay);
}

function chestRoll({ bonus = false, legendary = false, firstEpic = -1 }) {
  if (!audio || preferences.muted || !preferences.effects) return;
  const bus = audio.createGain();
  bus.connect(audio.destination);
  const reels = audio.createGain();
  reels.connect(bus);
  const tone = (...args) => ping(...args, reels);
  if (bonus) {
    reels.gain.value = 3.5;
    playFire(bus, "embers", 0.27);
    if (legendary) playFire(bus, "flare", 0.49, bonusDuration / 1000);
  } else {
    if (firstEpic >= 0)
      playFire(bus, "embers", 0.27, (spinDelay + spinDuration(firstEpic)) / 1000);
    tone(175, 46, 0.38, 0.15, 0, "triangle");
    tone(1450, 380, 0.075, 0.045, 0.29, "square");
    tone(240, 1660, 0.32, 0.052, 0.32, "triangle");
  }
  const duration = (bonus ? bonusDuration : spinDuration(2)) / 1000;
  const delay = bonus ? 0 : spinDelay / 1000;
  for (let t = 0, i = 0; t < duration; i++) {
    const progress = t / duration;
    const at = delay + t;
    const pitch = (620 + 780 * progress) * (i % 2 ? 1.18 : 1);
    tone(pitch, pitch * 1.52, 0.073, 0.032, at, "square");
    tone(285, 85, 0.045, 0.075, at, "triangle");
    tone(pitch * 2.08, pitch * 2, 0.1, 0.022, at + 0.009, "sine");
    t += 0.068 + 0.14 * progress ** 3;
  }
  return () => {
    bus.gain.setTargetAtTime(0, audio.currentTime, 0.005);
    setTimeout(() => bus.disconnect(), 50);
  };
}

function lockReel(index, rank) {
  const pitch = 820 + index * 175;
  ping(220, 53, 0.17, 0.14);
  ping(pitch, pitch * 1.02, 0.36, 0.078, 0, "sine");
  ping(pitch * 2.04, pitch * 2, 0.24, 0.036, 0.014, "sine");
  for (let i = 1; i < rank; i++) {
    ping(1370 + i * 260, 2160 + i * 230, 0.17, 0.028, i * 0.055, "triangle");
  }
}

const sprites = Object.fromEntries(
  [...Object.keys(perks), "lid", "chest"].map((key) => [
    key,
    sprite(key).toDataURL(),
  ]),
);
sprites.drill = sprites.muster;
sprites.guard = sprites.frontline;
sprites.roads = sprites.march;
const icon = (key) => '<img alt="" src="' + sprites[key] + '">';
const tones = ["", "#d9e6ef", "#50cdff", "#d795ff", "#ffd056"];
const pause = 780;
const bonusDuration = 2550;

function spin(button, offer, index, bonus) {
  const table = bonus ? epicTable : offer.table;
  const stop = bonus ? offer.bonusStop : offer.baseStop;
  const count = table.length * (bonus ? 2 : 1) + stop;
  const duration = bonus ? bonusDuration : spinDuration(index);
  const delay = bonus ? 0 : spinDelay;
  const keys = Object.keys(perks);
  const tiles = Array.from({ length: count + 3 }, (_, j) => {
    const offset = j - count - 1;
    const r = table[(j - 1 + table.length) % table.length];
    const name = !bonus && r === 3 ? "Epic table" : labels[r];
    const key =
      bonus || offset === 0 ? offer.key : keys[(j + index) % keys.length];
    return (
      '<span class="tile" style="--ink:' +
      tones[r] +
      '">' +
      icon(key) +
      name +
      "</span>"
    );
  });
  const reel = button.querySelector(".reel");
  const odds = [...new Set(table)].map((rank) => [
    rank,
    (100 * table.filter((r) => r === rank).length) / table.length,
  ]);
  if (!bonus && offer.fortune) {
    const chance = offer.fortune * 0.05;
    let lower = 0;
    for (const pair of odds.sort(([a], [b]) => a - b)) {
      const p = pair[1] / 100;
      pair[1] = Number(
        (100 * (p * (1 - chance) + chance * p * (2 * lower + p))).toFixed(2),
      );
      lower += p;
    }
  }
  reel.innerHTML =
    '<span class="phase">' +
    (bonus ? "Epic table" : "Rarity roll") +
    '</span><span class="track"><span class="belt">' +
    tiles.join("") +
    '</span></span><span class="odds">' +
    odds
      .map(
        ([r, p]) =>
          '<span style="color:' +
          tones[r] +
          '">' +
          (r === 3 && !bonus ? "Epic+" : labels[r]) +
          " " +
          p +
          "%</span>",
      )
      .join("") +
    "</span>";
  const belt = reel.querySelector(".belt");
  belt.style.setProperty("--steps", count);
  belt.animate(
    [
      { transform: "translateY(0)" },
      { transform: "translateY(calc(-1 * var(--steps) * var(--tile)))" },
    ],
    { duration, delay, easing: "cubic-bezier(.21,.4,.32,1)", fill: "both" },
  );
}
function lock(button, rank, index) {
  const unlocked = rank === 3 && !button.classList.contains("bonus");
  button.classList.toggle("burning", unlocked);
  button.style.setProperty("--c", unlocked ? "#ffb18a" : tones[rank]);
  button.querySelector(".phase").textContent =
    rank === 4
      ? "Legendary!"
      : unlocked
        ? "Epic table unlocked"
        : labels[rank] + " locked";
  button.classList.add("locked");
  if (rank === 4 && button.classList.contains("bonus"))
    button.classList.add("legendary");
  lockReel(index, rank);
  if (rank < 3) return;
  for (let i = 0; i < 20; i++) {
    const spark = document.createElement("i");
    spark.className = "spark";
    spark.style.setProperty("--tone", tones[rank]);
    const angle = i * 2.4,
      radius = 45 + i * 3;
    button.append(spark);
    spark.animate(
      [
        { opacity: 1, transform: "scale(1)" },
        {
          opacity: 0,
          transform:
            "translate(" +
            Math.sin(angle) * radius +
            "px," +
            Math.cos(angle) * radius +
            "px) rotate(180deg) scale(.3)",
        },
      ],
      { duration: 680, easing: "ease-out" },
    ).onfinish = () => spark.remove();
  }
}
let cancelReveal;
export function clearTreasure() {
  cancelReveal?.();
  cancelReveal = undefined;
  stopMusic();
  setChestOpen(false);
}
export function treasure(offers, pick, legendary = false) {
  clearTreasure();
  setChestOpen(true);
  const body = document.querySelector("#details");
  body.innerHTML =
    '<div class="treasure">' +
    icon("lid") +
    icon("chest") +
    '</div><p aria-live="polite">Rolling for rarity</p><div id="choices"></div><button id="skip">Skip reveal</button>';
  const choices = body.querySelector("#choices"),
    skip = body.querySelector("#skip"),
    status = body.querySelector("p");
  if (legendary)
    status.textContent = "Highest damage · Three guaranteed legendary draws";
  const timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  let stopRoll, stopTrack;
  cancelReveal = () => {
    timers.forEach(clearTimeout);
    stopRoll?.();
    stopRoll = undefined;
    stopTrack?.();
  };
  function reveal(button, offer) {
    if (button.classList.contains("landed")) return;
    const { rank, key, rarity, description } = offer;
    const blazing = button.classList.contains("legendary");
    button.className = offer.evolution ? "landed evolution" : "landed";
    if (blazing) button.classList.add("legendary");
    button.dataset.rank = rank;
    button.style.setProperty("--tone", tones[rank]);
    button.innerHTML =
      '<span class="rarity">' +
      rarity +
      '</span><span class="window">' +
      icon(key) +
      "</span><strong>" +
      (offer.name ?? perks[key][0]) +
      "</strong><small>" +
      description +
      '</small><span class="rank">' +
      (offer.evolution ? "Campaign" : "✦".repeat(rank)) +
      "</span>";
  }
  function finish() {
    if (skip.disabled) return;
    cancelReveal();
    skip.style.visibility = "hidden";
    skip.disabled = true;
    status.textContent = pick
      ? "Choose one boon for your campaign"
      : "Test complete · No XP spent";
    offers.forEach((offer, i) => {
      const button = choices.children[i];
      reveal(button, offer);
      button.disabled = !pick;
    });
    if (pick) choices.firstChild.focus({ preventScroll: true });
  }
  skip.onclick = finish;
  skip.focus();
  offers.forEach((offer, i) => {
    const button = document.createElement("button");
    button.disabled = true;
    button.innerHTML = '<span class="reel"></span>';
    button.onclick = () => {
      ping(860, 1650, 0.36);
      pick(offer.key, offer.rank, offer.evolution);
    };
    choices.append(button);
    if (preferences.motion) return;
    if (offer.evolution) return;
    spin(button, offer, i, false);
    const end = spinDelay + spinDuration(i);
    later(end, () => lock(button, legendary ? 4 : Math.min(3, offer.rank), i));
    if (legendary || offer.rank < 3)
      later(end + pause, () => reveal(button, offer));
  });
  if (preferences.motion) {
    finish();
    return;
  }
  const firstEpic = legendary ? -1 : offers.findIndex((o) => o.rank >= 3);
  stopRoll = chestRoll({ firstEpic });
  const second = spinDelay + spinDuration(2) + pause;
  stopTrack = chestMusic(second / 1000);
  if (firstEpic < 0) {
    later(second, finish);
    return;
  }
  later(second, () => {
    status.textContent = "Epic table · 25% chance of Legendary";
    stopRoll?.();
    stopTrack = chestMusic((bonusDuration + 1200) / 1000, true);
    const hitLegendary = offers.some((offer) => offer.rank === 4);
    stopRoll = chestRoll({ bonus: true, legendary: hitLegendary });
    offers.forEach((offer, i) => {
      if (offer.rank < 3) return;
      const button = choices.children[i];
      button.classList.remove("locked");
      button.classList.add("bonus");
      spin(button, offer, i, true);
      later(bonusDuration, () => lock(button, offer.rank, i));
    });
    later(bonusDuration + (hitLegendary ? 2600 : 1200), finish);
  });
}
const sounded = new WeakSet();
export function clash(hit) {
  if (sounded.has(hit)) return;
  sounded.add(hit);
  if (hit.owners.includes(1)) battlePulse();
  const weight = Math.min(1, hit.loss / 30);
  ping(270, 58, 0.12 + weight * 0.22, 0.04 + weight * 0.1);
  for (const hz of [1280, 1990, 3070])
    ping(hz, hz * 0.92, 0.18 + weight * 0.12, 0.025, 0, "sine");
}
export function impact(event, start) {
  const { taken, owner } = event;
  if (!event.sweep && event.previous && (owner === 1 || event.previous === 1))
    battlePulse();
  if (event.sweep) {
    ping(210, 34, event.final ? 0.78 : 0.45, 0.24);
    ping(94, 32, 0.48, 0.18, 0.025, "sine");
    ping(1700, 70, 0.12, 0.055, 0, "square");
  }
  const volume = owner === 1 || event.previous === 1 ? 0.12 : 0.05;
  if (taken && event.wasCapital) {
    ping(100, 28, 0.8, 0.24);
    if (owner === 1)
      [392, 523, 659, 784].forEach((hz, i) =>
        ping(hz, hz, i === 3 ? 0.56 : 0.23, 0.085, 0.17 + i * 0.11),
      );
  }
  ping(taken ? 165 : 240, 45, taken ? 0.32 : 0.14, volume);
  ping(980, 160, 0.065, volume * 0.35, 0, "square");
  if (taken && owner === 1 && !event.wasCapital)
    ping(300, 1200, 0.36, 0.078, 0.16);
  return { ...event, start };
}
export function shake(event) {
  const t = (performance.now() - event.start) / (event.taken ? 400 : 240);
  if (t >= 1 || preferences.motion) return;
  const fade = (1 - t) ** 2;
  const force = (event.sweep ? 19 : event.taken ? 13 : 7) * fade;
  const phase = t * Math.PI * (event.taken ? 7 : 5);
  return {
    x: Math.cos(event.angle + phase) * force,
    y: Math.sin(event.angle + phase) * force * 0.75,
    fade,
  };
}
export function drawBurst(ctx, event, color, closeView) {
  const age = performance.now() - event.start;
  const { x, y } = event.country;
  const duration = event.sweep ? 520 : event.taken ? 380 : 420;
  if (age < duration && !preferences.motion) {
    const progress = age / duration;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = 1 - progress;
    if (event.sweep || (event.taken && event.wasCapital)) {
      const radius = (event.final ? 225 : 149) * Math.sqrt(progress);
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius + 1);
      glow.addColorStop(0, "#fff8bcaa");
      glow.addColorStop(0.65, "#ffaa3a55");
      glow.addColorStop(1, "#ffaf3300");
      ctx.fillStyle = glow;
      ctx.fillRect(-radius, -radius, 2 * radius, 2 * radius);
      ctx.strokeStyle = "#ffb332";
      ctx.lineWidth = 15 * (1 - progress);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, 2 * Math.PI);
      ctx.stroke();
    }
    ctx.strokeStyle = event.taken ? "#fff5b0" : "#ffb381";
    ctx.lineWidth = (event.taken ? 9 : 4) * (1 - progress);
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      9 + (event.taken ? 98 : 51) * Math.sqrt(progress),
      0,
      Math.PI * 2,
    );
    ctx.stroke();
    for (let i = 0; i < (event.sweep ? 44 : event.taken ? 28 : 12); i++) {
      ctx.rotate(2.4);
      ctx.fillStyle = i % 2 ? "#fff7cd" : color;
      ctx.fillRect(
        15 + (30 + (i % 6) * 10) * progress,
        -2,
        (event.sweep ? 32 : 14) * (1 - progress),
        4,
      );
    }
    ctx.restore();
  }
  const held = !event.taken && event.remaining > 0 && event.remaining <= 2;
  if (!event.taken && !held) return age < duration;
  const t = (age - 180) / 800;
  if (t < 0) return true;
  if (t > 1) return false;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.min(1, (1 - t) * 3);
  if (!preferences.motion) {
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4,
        r = (24 + (i % 7) * 7) * Math.sqrt(t);
      ctx.fillStyle = i % 2 ? color : "#fff4b0";
      ctx.fillRect(Math.cos(a) * r, Math.sin(a) * r - 42 * t, 4, 5);
    }
  }
  if (closeView) ctx.scale(1 / closeView.scale, 1 / closeView.scaleY);
  ctx.font = "22px Pixel";
  ctx.fillStyle = color;
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#120e22";
  const label = held
    ? "HELD!"
    : event.owner === 1
      ? event.xp
        ? "CAPTURED  +" + event.gained + " XP"
        : "RECLAIMED"
      : "TAKEN";
  const labelY = (closeView ? 76 : -68) - (preferences.motion ? 0 : 30 * t);
  ctx.strokeText(label, 0, labelY);
  ctx.fillText(label, 0, labelY);
  ctx.restore();
  return true;
}

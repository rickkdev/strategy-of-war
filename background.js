import { preferences, readSetting, storeSetting } from "./preferences.js";

const tracks = [
  "Morning Watch",
  "Willow Ford",
  "Stone Garden",
  "Lantern Vale",
  "Distant Sails",
  "Quiet Citadel",
  "Amber Fields",
  "Rain on Slate",
  "Birch Trail",
  "Blue Hour",
  "Sandstone",
  "Winter Hearth",
  "Moss Tower",
  "Cloud Pass",
  "Glass Lake",
  "Old Orchard",
  "Pine Hollow",
  "Silver Dust",
  "Far Beacon",
  "Afterglow",
].map((name, index) => ({
  name,
  url: "./assets/background/" + String(index + 1).padStart(2, "0") + ".mp3",
}));

const combatSounds = [
  "Original drums",
  "Taiko",
  "Shield wall",
  "Distant steel",
  "Cavalry",
  "Marching snare",
  "Arrow volley",
  "Armored march",
  "Hollow wood",
  "Rolling thunder",
  "Blade swings",
];
const combat = document.querySelector("#combat-sound");
const listen = document.querySelector("#combat-listen");
const fade = 0.25;
let context, stage, playing, selector;
let combatBuffer, combatRequest, combatVolume, pulse;
let chestPlaying = false;
let chestOpen = false;

const saved = readSetting("background-track");
let pin = tracks.find((track) => track.name === saved);

export function setupBackground(field) {
  const savedSound = readSetting("combat-sound");
  for (const name of combatSounds) combat.add(new Option(name, name));
  combat.value = combatSounds.includes(savedSound) ? savedSound : "Cavalry";
  combat.onchange = () => {
    storeSetting("combat-sound", combat.value);
    loadCombatSound(true);
  };
  listen.onclick = () => playCombat(false);
  selector = field;
  for (const { name } of tracks) selector.add(new Option(name, name));
  selector.value = pin?.name ?? "";
  selector.onchange = () => {
    pin = tracks.find((track) => track.name === selector.value);
    storeSetting("background-track", pin?.name ?? null);
    syncBackground();
  };
}

export function readyBackground(audio) {
  context = audio;
  combatVolume = audio.createGain();
  combatVolume.connect(audio.destination);
  loadCombatSound();
  syncBackground();
}

async function loadCombatSound(preview = false) {
  stopCombat();
  combatBuffer = null;
  listen.disabled = true;
  listen.textContent = "Loading…";
  combatRequest?.abort();
  const request = new AbortController();
  combatRequest = request;
  const index = combat.selectedIndex;
  const url = index ? "./assets/combat/" + index + ".mp3" : "./assets/combat.mp3";
  try {
    const response = await fetch(url, { signal: request.signal });
    if (!response.ok) throw Error("Missing combat sound");
    const buffer = await context.decodeAudioData(await response.arrayBuffer());
    if (request.signal.aborted) return;
    combatBuffer = buffer;
    listen.disabled = false;
    listen.textContent = "Listen to fight";
    if (preview) playCombat(false);
  } catch {
    if (!request.signal.aborted) listen.textContent = "Sound unavailable";
  }
}

function stopCombat() {
  pulse?.stop();
  pulse = null;
}

function playCombat(loop) {
  if (!combatBuffer || !combatVolume.gain.value) return;
  stopCombat();
  const source = context.createBufferSource();
  source.buffer = combatBuffer;
  source.loop = loop;
  source.connect(combatVolume);
  source.onended = () => {
    if (pulse === source) pulse = null;
  };
  source.start();
  pulse = source;
}

export function syncCombat(fighting) {
  // Debug previews play the full sample independently of the battle.
  if (fighting && !pulse) playCombat(true);
  if (!fighting && pulse?.loop) stopCombat();
}

export function setBackgroundStage(value) {
  stopCombat();
  stage = value;
  selector.options[0].text = stage ? "Auto · " + mapTrack().name : "Auto";
  syncBackground();
}

function mapTrack() {
  return tracks[(stage - 1) % tracks.length];
}

export function setChestOpen(value) {
  chestOpen = value;
  syncBackground();
}

export function setChestPlaying(value) {
  chestPlaying = value;
  syncBackground();
}

function setLevel(player, level) {
  const now = context.currentTime;
  const gain = player.volume.gain;
  gain.cancelAndHoldAtTime(now);
  gain.linearRampToValueAtTime(level, now + (chestOpen ? 0.015 : fade));
}

export async function syncBackground() {
  if (!context) return;
  const audible = stage && !preferences.muted && !document.hidden;
  combatVolume.gain.value =
    audible && !chestOpen && !chestPlaying ? (0.12 * preferences.effects) / 100 : 0;
  if (!combatVolume.gain.value) stopCombat();
  const track = audible && preferences.background ? pin ?? mapTrack() : null;
  const level = chestOpen || chestPlaying ? 0 : (0.18 * preferences.background) / 100;
  if (playing?.track === track) {
    if (playing.source) setLevel(playing, level);
    return;
  }
  if (playing?.source) {
    setLevel(playing, 0);
    playing.source.stop(context.currentTime + fade);
  }
  playing = null;
  if (!track) return;

  const player = { track };
  playing = player;
  try {
    const response = await fetch(track.url);
    if (!response.ok) throw Error("Missing background track");
    const bytes = await response.arrayBuffer();
    if (playing !== player) return;
    const buffer = await context.decodeAudioData(bytes);
    if (playing !== player) return;
    const source = context.createBufferSource();
    const volume = context.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.connect(volume).connect(context.destination);
    volume.gain.value = 0;
    source.onended = () => {
      source.disconnect();
      volume.disconnect();
    };
    player.source = source;
    player.volume = volume;
    source.start();
    syncBackground();
  } catch {
    if (playing === player) playing = null;
  }
}

document.addEventListener("visibilitychange", syncBackground);

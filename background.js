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

const fade = 0.25;
let context, stage, playing, selector;
let drums;
let chestPlaying = false;
let chestOpen = false;

const saved = readSetting("background-track");
let pin = tracks.find((track) => track.name === saved);

export function setupBackground(field) {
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
  fetch("./assets/combat.mp3")
    .then((response) => response.arrayBuffer())
    .then((bytes) => audio.decodeAudioData(bytes))
    .then((buffer) => {
      drums = buffer;
    })
    .catch(() => {});
  syncBackground();
}

export function battlePulse() {
  if (!drums || !playing?.volume || chestOpen || chestPlaying) return;
  const now = context.currentTime;
  if (now < playing.nextPulse) return;
  playing.nextPulse = now + 9;
  const source = context.createBufferSource();
  source.buffer = drums;
  source.connect(playing.volume);
  source.start();
}

export function setBackgroundStage(value) {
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
  const track =
    stage && preferences.background && !preferences.muted && !document.hidden
      ? pin ?? mapTrack()
      : null;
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

  const player = { track, nextPulse: 0 };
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

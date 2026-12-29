import { preferences, readSetting, storeSetting } from "./preferences.js";
import { setChestPlaying } from "./background.js";

const tracks = [
  "Moonlit Keep",
  "Ember Rush",
  "Royal Flush",
  "Star Forge",
  "Goblin Jig",
  "Black Pearl",
  "Night Rider",
  "Phantom Waltz",
  "Dragon Parade",
  "Coin Cascade",
  "Iron Legion",
  "Arcane Disco",
  "Desert Crown",
  "Velvet Heist",
  "Solar Sprint",
  "Thunder Chapel",
  "Wild Ace",
  "Crystal Cavern",
  "Clockwork Gold",
  "Final Ascension",
  "Original chest",
];
const selector = document.querySelector("#track");
const listen = document.querySelector("#listen");
const nowPlaying = document.querySelector("#now-playing");
const shuffle = document.querySelector("#shuffle");
const saved = readSetting("chest-track");
tracks.forEach((name, i) =>
  selector.add(new Option(String(i + 1).padStart(2, "0") + " · " + name, name)),
);
if (tracks.includes(saved)) selector.value = saved;
shuffle.checked = !tracks.includes(saved);
let context,
  active,
  muted = false;
const buffers = new Map();
const extraLife = "./assets/extra-life.mp3";
function selectedTrack() {
  const index = selector.selectedIndex;
  return index === tracks.length - 1
    ? "./assets/chest.mp3"
    : "./assets/music/" + String(index + 1).padStart(2, "0") + ".mp3";
}

function load(src) {
  if (!buffers.has(src)) {
    const promise = fetch(src)
      .then((r) => {
        if (!r.ok) throw Error("Missing track");
        return r.arrayBuffer();
      })
      .then((bytes) => context.decodeAudioData(bytes));
    buffers.set(src, promise);
    promise.catch(() => buffers.delete(src));
  }
  return buffers.get(src);
}
export function readyMusic(audio) {
  if (context) return;
  context = audio;
  load(extraLife).catch(() => {});
  load(selectedTrack()).catch(() => {});
}
export function chooseTrack() {
  if (!shuffle.checked) return;
  selector.selectedIndex =
    (selector.selectedIndex +
      1 +
      Math.floor(Math.random() * (tracks.length - 1))) %
    tracks.length;
}
export function stopMusic() {
  active?.stop();
}
export function muteMusic(value) {
  muted = value;
  if (muted) stopMusic();
}
export function chestMusic(duration = 8.5, bonus = false) {
  stopMusic();
  if (!context || muted) {
    nowPlaying.textContent = muted ? "Sound muted" : "Audio unavailable";
    return;
  }
  const start = context.currentTime;
  let track, volume;
  function stop() {
    if (active?.stop !== stop) return;
    active = null;
    listen.textContent = "Listen";
    nowPlaying.textContent = "Ready";
    setChestPlaying(false);
    if (!track) return;
    const end = context.currentTime;
    volume.gain.cancelAndHoldAtTime(end);
    volume.gain.linearRampToValueAtTime(0, end + 0.06);
    track.stop(end + 0.07);
  }
  active = { stop };
  setChestPlaying(preferences.music > 0);
  nowPlaying.textContent = "Loading…";
  listen.textContent = "Stop";
  load(bonus ? extraLife : selectedTrack())
    .then((buffer) => {
      if (active?.stop !== stop) return;
      const now = context.currentTime;
      const end = start + duration;
      if (now >= end) return stop();
      track = context.createBufferSource();
      volume = context.createGain();
      track.buffer = buffer;
      track.connect(volume).connect(context.destination);
      const level = ((bonus ? 0.55 : 0.22) * preferences.music) / 100;
      volume.gain.setValueAtTime(level, now);
      volume.gain.setValueAtTime(
        level,
        Math.max(now, end - 0.4),
      );
      volume.gain.linearRampToValueAtTime(0, end);
      track.onended = () => {
        track = null;
        stop();
      };
      track.start(now, now - start);
      track.stop(end);
      nowPlaying.textContent = "Playing · " + (bonus ? "Extra Life" : selector.value);
    })
    .catch(() => {
      if (active?.stop === stop) {
        stop();
        nowPlaying.textContent = "Unable to play track";
      }
    });
  return stop;
}

export function setupMusic(onChange) {
  function select() {
    shuffle.checked = false;
    storeSetting("chest-track", selector.value);
    onChange();
  }
  selector.onchange = select;
  shuffle.onchange = () => {
    if (shuffle.checked) storeSetting("chest-track", null);
    else storeSetting("chest-track", selector.value);
  };
  for (const button of document.querySelectorAll("[data-step]")) {
    button.onclick = () => {
      selector.selectedIndex =
        (selector.selectedIndex + Number(button.dataset.step) + tracks.length) %
        tracks.length;
      select();
    };
  }
  listen.onclick = () => (active ? stopMusic() : chestMusic());
}

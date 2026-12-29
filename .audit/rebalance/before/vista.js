// Low-resolution chapter panoramas. Each realm keeps its skyline when revisited.
const skies = [
  ["#302051", "#b64b67", "#ffa85d", "#fff3ae", "#98505d", "#582d51", "#2e2043"],
  ["#142451", "#425caa", "#fda878", "#fff2bf", "#775f9e", "#443b7a", "#252453"],
  ["#0f2640", "#2c8296", "#ffdb87", "#ffffc8", "#558598", "#24566a", "#19334a"],
  ["#30104e", "#9a438d", "#ff9772", "#ffefac", "#89406d", "#5a2864", "#321b47"],
  ["#261434", "#9d2941", "#ff732e", "#ffe479", "#ab4143", "#692438", "#36172d"],
];
export function paintVista(canvas, { stage, phase, objective, rule }) {
  const c = canvas.getContext("2d");
  let seed = stage * 1117 + phase * 313;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const [top, sky, horizon, light, far, mid, near] =
    skies[(stage - 1 + phase) % skies.length];
  const ink = "#100f20";
  function block(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
  }
  const glow = c.createLinearGradient(0, 0, 0, 55);
  glow.addColorStop(0, top);
  glow.addColorStop(0.52, sky);
  glow.addColorStop(1, horizon);
  block(0, 0, 288, 76, glow);
  for (let i = 0; i < 60; i++)
    block(rand() * 288, rand() * 30, 1, 1, "#fff8cb99");
  const beacon = objective === "hill",
    siege = objective === "survival",
    boss = rule === "boss";
  const sun = beacon ? 144 : siege ? 203 : 75 + Math.floor(rand() * 54);
  for (let y = -15; y <= 15; y++) {
    const r = Math.round(Math.sqrt(230 - y * y));
    block(sun - r, 32 + y, r * 2, 1, light);
  }
  for (let i = 0; i < 42; i++) {
    const x = rand() * 288,
      y = rand() * 32 + 10;
    block(x, y, rand() * 35, 1, "#fff6b644");
    block(x + 4, y - 1, rand() * 11, 1, "#fff6b633");
  }
  for (const [layer, color] of [far, mid, near].entries()) {
    const offset = rand() * 8;
    for (let x = 0; x < 288; x++) {
      const h =
        Math.abs(Math.sin(x * 0.042 + offset)) * 11 +
        Math.abs(Math.sin(x * 0.09 - offset)) * 6;
      const y = 49 + layer * 7 - h - Math.abs(x - 132) * 0.068 + rand() * 2;
      block(x, y, 1, 76 - y, color);
      if (layer === 0 && h > 13) block(x, y, 1, rand() * 3, "#ffdfb055");
    }
  }
  // A bright pass through the valley.
  for (let y = 53; y < 76; y++) {
    const r = (y - 51) * 0.68;
    const x = 130 + Math.sin(y * 0.34) * r * 1.6;
    block(x - r, y, r * 2, 1, far);
    block(x - r * 0.7 + rand() * r, y, r * 0.54, 1, horizon);
  }
  function pine(x, y, h, color) {
    block(x - 1, y - h, 2, h, color);
    for (let j = 1; j < h * 0.9; j++) {
      const w = Math.floor(j * 0.26 * (1 + (j % 5) / 9));
      block(x - w, y - h + j, w * 2 + 1, 1, color);
    }
  }
  for (let i = 0; i < 90; i++) {
    const x = rand() * 288;
    if (Math.abs(x - 125) > 32)
      pine(x, 68 - Math.abs(x - 125) * 0.07, 5 + rand() * 12, near);
  }
  function tower(x, y, w, spire) {
    block(x, y, w, 61 - y, ink);
    block(x, y, 2, 58 - y, mid);
    block(x - 1, y, w + 2, 2, ink);
    if (spire) {
      for (let j = 0; j <= w; j++)
        block(
          x + Math.floor(w / 2) - Math.floor(j / 2),
          y - w + j,
          1 + 2 * Math.floor(j / 2),
          1,
          ink,
        );
      block(x + Math.floor(w / 2), y - w - 5, 1, 7, ink);
    } else for (let j = 0; j < w; j += 3) block(x + j, y - 2, 2, 3, ink);
    for (let j = y + 4; j < 54; j += 6)
      for (let k = x + 3; k < x + w - 1; k += 4)
        if (rand() > 0.26) block(k, j, 1, 2, light);
  }
  const keep = beacon ? 144 : siege ? 80 : 186 + Math.floor(rand() * 22);
  if (beacon) {
    tower(keep - 6, 32, 13, false);
    block(keep - 9, 28, 19, 3, ink);
    for (let j = 0; j < 20; j++) {
      const w = Math.min(j, 19 - j) * 0.76;
      block(keep - w, 8 + j, 2 * w + 1, 1, "#ff973d");
      if (w > 2) block(keep - w + 2, 8 + j, 2 * w - 3, 1, "#fffdda");
    }
    for (let j = 0; j < 6; j++)
      block(keep - 10 - j * 3, 44 + j * 3, 21 + j * 6, 3, ink);
    for (const x of [65, 223]) tower(x, 46, 6, true);
  } else if (siege) {
    tower(20, 41, 98, false);
    for (const x of [28, 54, 94, 116]) tower(x, 29, 11, false);
    tower(keep - 11, 23, 19, false);
    for (let j = 0; j < 6; j++) {
      const x = 160 + rand() * 120,
        y = 6 + rand() * 30;
      for (let k = 0; k < 14; k++)
        block(x - k, y + k * 0.56, 2, 1, k > 10 ? light : "#ff9a51");
    }
  } else {
    if (boss) {
      tower(keep - 34, 26, 10, true);
      tower(keep + 34, 26, 10, true);
      tower(keep - 32, 44, 74, false);
    }

    tower(keep - 12, 31, 9, true);
    tower(keep + 13, 32, 8, true);
    tower(keep, 24, 12, true);
    tower(keep - 21, 40, 52, false);
    tower(keep - 23, 36, 8, false);
    tower(keep + 25, 34, 8, true);
    if (boss) {
      for (let j = 0; j < 11; j++) block(keep + 2, 28 + j, 8, 1, "#c42230");
      block(keep + 5, 29, 2, 7, light);
      block(keep + 3, 31, 6, 2, light);
    } else {
      block(keep + 6, 7, 10, 3, "#ff5448");
      block(keep + 14, 8, 7, 3, "#cb283e");
    }
  }
  for (let x = 0; x < 288; x++) {
    const edge = Math.max(0, 1 - Math.abs(x - keep) / 45);
    const y =
      76 -
      22 * edge -
      Math.max(0, 55 - x) * 0.48 -
      Math.max(0, x - 233) * 0.42 +
      rand() * 2;
    block(x, y, 1, 76 - y, ink);
  }
  for (const x of [1, 9, 23, 28, 40, 45, 58, 242, 253, 261, 274, 284]) {
    const d = Math.min(x, 288 - x);
    pine(x, 76 - d * 0.05, 54 - d * 0.7 + rand() * 9, ink);
  }
  if (stage % 5 === 3) {
    for (let i = 0; i < 112; i++)
      block(rand() * 288, rand() * 76, 1, 1, "#c1f3ffbb");
  }
  for (let i = 0; i < 26; i++)
    block(rand() * 288, 48 + rand() * 28, 1, 1, "#ffcd7199");
}

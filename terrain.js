import { colors } from "./game.js";
let seed;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
function rough(points, scale, onSegment) {
  let edgeIndex;
  const path = new Path2D();
  path.moveTo(...points[0]);
  function edge([x, y], [a, b], reverse) {
    const len = Math.hypot(a - x, b - y);
    if (len < 5) {
      onSegment?.(edgeIndex, (x + a) / 2, (y + b) / 2);
      path.lineTo(...(reverse ? [x, y] : [a, b]));
      return;
    }
    const j = (random() - 0.5) * scale;
    const mid = [(x + a) / 2 + j * (b - y), (y + b) / 2 + j * (x - a)];
    if (reverse) {
      edge(mid, [a, b], true);
      edge([x, y], mid, true);
    } else {
      edge([x, y], mid);
      edge(mid, [a, b]);
    }
  }
  points.forEach((p, i) => {
    edgeIndex = i;
    const q = points[(i + 1) % points.length];
    const reverse =
      p[0] > q[0] + 0.001 || (Math.abs(p[0] - q[0]) < 0.001 && p[1] > q[1]);
    const low = reverse ? q : p;
    seed = Math.round(low[0] * 10) * 997 + Math.round(low[1] * 10);
    // Shared borders must use identical subdivisions in both directions.
    if (reverse) edge(q, p, true);
    else edge(p, q);
  });
  path.closePath();
  return path;
}
const outline = rough(
  [
    [35, 217],
    [94, 140],
    [181, 155],
    [205, 74],
    [307, 17],
    [423, 55],
    [484, 9],
    [610, 7],
    [675, 77],
    [789, 18],
    [893, 64],
    [883, 136],
    [1000, 146],
    [1050, 238],
    [1018, 314],
    [1090, 403],
    [1013, 512],
    [938, 501],
    [894, 611],
    [761, 643],
    [688, 574],
    [590, 632],
    [471, 582],
    [342, 651],
    [212, 588],
    [215, 524],
    [113, 480],
    [102, 385],
    [153, 344],
    [54, 322],
  ],
  0.39,
);
seed = 43;
for (const [x, y, r] of [
  [85, 402, 10],
  [131, 511, 14],
  [157, 529, 7],
  [99, 100, 16],
  [138, 103, 7],
  [930, 84, 15],
  [959, 101, 9],
  [1038, 554, 20],
  [1003, 570, 8],
  [476, 628, 9],
  [661, 18, 8],
  [42, 360, 7],
  [60, 375, 4],
]) {
  outline.addPath(
    rough(
      Array.from({ length: 10 }, (_, i) => [
        x + r * Math.cos(i * 0.628) * (1 + random()),
        y + r * Math.sin(i * 0.628),
      ]),
      0.5,
    ),
  );
}
export function terrain(lands, stage = 1, shape, race = false) {
  const coast = new Path2D();
  const flipX = stage % 2 === 0,
    flipY = stage % 4 >= 2;
  if (shape) coast.addPath(rough(shape, 0.29));
  else
    coast.addPath(
      outline,
      new DOMMatrix([
        flipX ? -1 : 1,
        0,
        0,
        flipY ? -1 : 1,
        flipX ? 1100 : 0,
        flipY ? 650 : 0,
      ]),
    );
  const canvas = document.createElement("canvas");
  canvas.width = 2400;
  canvas.height = 1500;
  const ctx = canvas.getContext("2d");
  // Race borders belong to the simulation. Canvas hit testing is browser-specific.
  const paths = lands.map((c) => {
    if (race) return rough(c.polygon, 0.26);
    const visible = new Set();
    const path = rough(c.polygon, 0.26, (index, x, y) => {
      if (!visible.has(index) && ctx.isPointInPath(coast, x, y))
        visible.add(index);
    });
    for (const i of c.neighbors.keys())
      if (!visible.has(i)) c.neighbors.delete(i);
    return path;
  });
  const hit = (x, y) =>
    ctx.isPointInPath(coast, x, y)
      ? paths.findIndex((p) => ctx.isPointInPath(p, x, y))
      : -1;
  // Ownership changes recolor the map but never change its grain.
  let grain, detailSeed;
  function cacheGrain() {
    grain = document.createElement("canvas");
    grain.width = 2204;
    grain.height = 1322;
    const texture = grain.getContext("2d");
    texture.scale(2, 2);
    seed = 347 + stage;
    for (let i = 0; i < 130000; i++) {
      texture.fillStyle = random() < 0.5 ? "#ffffff0d" : "#00000012";
      texture.fillRect(random() * 1100, random() * 660, random() * 2, 1);
    }
    detailSeed = seed;
  }
  function paint(lands) {
    ctx.save();
    ctx.scale(2, 2);
    ctx.translate(50, 50);
    ctx.clearRect(-50, -50, 1200, 750);
    for (const w of [74, 45, 22, 10, 5]) {
      ctx.strokeStyle =
        w === 5 ? "#88bad2" : w === 10 ? "#091928" : "#477b982e";
      ctx.lineWidth = w;
      ctx.lineJoin = "round";
      ctx.stroke(coast);
    }
    ctx.fillStyle = "#182a3a";
    ctx.fill(coast);
    ctx.clip(coast);
    paths.forEach((p, i) => {
      const { owner, x, y } = lands[i];
      const grad = ctx.createRadialGradient(x, y, 5, x, y, 174);
      const neutral = [
        "#465b70",
        "#4b635b",
        "#66565b",
        "#505573",
        "#59614a",
        "#586579",
      ][stage % 6];
      const tint = owner ? colors[owner] : neutral;
      grad.addColorStop(0, tint);
      grad.addColorStop(1, tint + "80");
      ctx.fillStyle = grad;
      ctx.fill(p);
    });
    ctx.fillStyle = "#09132c29";
    ctx.fillRect(-50, -50, 1200, 750);
    if (!grain) cacheGrain();
    ctx.drawImage(grain, 0, 0, 1102, 661);
    seed = detailSeed;
    for (let i = 0; i < 115; i++) {
      const x = random() * 1100,
        y = random() * 660,
        m = random() < 0.3;
      for (let k = 0; k < (m ? 4 : 11); k++) {
        const a = x + random() * 54,
          b = y + random() * 31;
        if (lands.some((c) => Math.abs(a - c.x) < 64 && Math.abs(b - c.y) < 56))
          continue;
        const s = m ? 8 + random() * 8 : 3 + random() * 4;
        ctx.fillStyle = "#091d3259";
        ctx.beginPath();
        ctx.moveTo(a - s, b);
        ctx.lineTo(a, b - s * 1.65);
        ctx.lineTo(a + s, b);
        ctx.fill();
        ctx.fillStyle = "#daeaff26";
        ctx.beginPath();
        ctx.moveTo(a - s, b);
        ctx.lineTo(a, b - s * 1.65);
        ctx.lineTo(a, b - 2);
        ctx.fill();
        if (!m) ctx.fillRect(a - 1, b, 2, 2);
      }
    }
    paths.forEach((p, i) => {
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = "#101e30";
      ctx.stroke(p);
    });
    ctx.strokeStyle = "#b8d7e3";
    ctx.lineWidth = 3;
    ctx.stroke(coast);
    ctx.restore();
  }
  function highlight(context, index, color) {
    context.save();
    context.clip(coast);
    context.fillStyle = color + "22";
    context.fill(paths[index]);
    context.strokeStyle = color;
    context.lineWidth = 4;
    context.lineJoin = "round";
    context.stroke(paths[index]);
    context.clip(paths[index]);
    context.stroke(coast);
    context.restore();
  }
  function recoil(context, index, offset, color) {
    context.save();
    context.translate(offset.x, offset.y);
    context.clip(coast);
    context.clip(paths[index]);
    context.drawImage(canvas, -50, -50, 1200, 750);
    context.globalAlpha = offset.fade * 0.32;
    context.fillStyle = color;
    context.fill(paths[index]);
    context.globalAlpha = offset.fade;
    context.strokeStyle = color;
    context.lineWidth = 7;
    context.stroke(paths[index]);
    context.restore();
  }
  // Reveal the cached new territory without repainting the map every frame.
  function spread(context, index, country, previous, progress) {
    const { x, y } = country;
    const radius = 8 + 440 * progress ** 1.6;
    const wave = context.createRadialGradient(x, y, radius - 7, x, y, radius);
    wave.addColorStop(0, "#fffad000");
    wave.addColorStop(0.55, "#fffad0");
    wave.addColorStop(1, colors[previous]);
    context.save();
    context.clip(coast);
    context.globalAlpha = 0.94 * Math.min(1, (1 - progress) * 4);
    context.fillStyle = wave;
    context.fill(paths[index]);
    context.restore();
  }
  return { canvas, paint, hit, highlight, recoil, spread };
}

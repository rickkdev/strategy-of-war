import { sprite } from "./art.js";
import { colors } from "./game.js";
import { preferences } from "./preferences.js";

const ink = "#100f20";
const gold = "#ffed87";
const walls = sprite("castle");
// Separate the banner from its pole so it can fall independently.
walls.getContext("2d").clearRect(10, 0, 7, 3);
const damaged = sprite("castle");
const r = damaged.getContext("2d");
r.clearRect(10, 0, 7, 3);
r.clearRect(0, 6, 6, 2);
r.clearRect(0, 8, 4, 1);
r.fillStyle = ink;
r.fillRect(4, 8, 2, 1);
r.fillRect(1, 9, 3, 1);
const scars = new WeakMap();

export function recordDamage(event, time) {
  if (event.sweep) return;
  const level = Math.min(3, damageLevel(event.country, time) + 1);
  scars.set(event.country, { level, until: time + 12 });
}

function damageLevel(country, time) {
  const scar = scars.get(country);
  if (!scar || time >= scar.until) return 0;
  return Math.min(scar.level, Math.ceil((scar.until - time) / 4));
}

function pixel(ctx, color, x, y, size) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), size, size);
}

function flame(ctx, x, y, time) {
  pixel(ctx, "#d73a23", x, y, 9);
  pixel(ctx, "#ff902a", x + 1, y - 4, 6);
  pixel(ctx, gold, x, y - 1, 4);
  pixel(
    ctx,
    "#ffab33",
    x + Math.sin(time * 16) * 2,
    y - 8 - Math.sin(time * 21) * 3,
    3,
  );
}

function smoke(ctx, x, y, time, density) {
  ctx.save();
  for (let i = 0; i < density; i++) {
    const p = (time * 0.85 + i / density) % 1;
    ctx.globalAlpha = 0.85 * (1 - p);
    pixel(
      ctx,
      i % 2 ? "#352e43" : "#776675",
      x - 14 * p + 3 * Math.sin(i + p * 6),
      y - 40 * p,
      6 + Math.floor(10 * p),
    );
  }
  ctx.restore();
}

function siege(ctx, unit, time) {
  const side = unit.from?.x > unit.x ? 1 : -1;
  const left = unit.breachAt - time;
  const progress = 1 - Math.min(1, left / 3);
  const x = side * 14;
  smoke(ctx, x, -34, time, 2 + Math.floor(9 * progress));
  if (progress > 0.3) flame(ctx, x, -31, time);
  const phase = 1 - (left % 0.75) / 0.75;
  for (let i = 5; i >= 0; i--) {
    const t = phase * 1.24 - i * 0.034;
    if (t < 0 || t > 1) continue;
    const px = x + side * (1 - t) * 98;
    const py = -22 - t * 9 - 96 * t * (1 - t);
    pixel(ctx, i ? "#ff7525" : ink, px, py, 9 - i);
    pixel(ctx, gold, px, py, 5 - i);
  }
  if (phase > 0.8) {
    flame(ctx, x, -32, time);
    pixel(ctx, "#fffad6", x, -32, Math.ceil((1 - phase) * 58));
  }
}

function shield(ctx, event, t) {
  const close = event.remaining > 0 && event.remaining <= 2;
  ctx.save();
  ctx.translate(0, -30);
  ctx.globalAlpha = Math.min(1, (1 - t) * 3);
  const scale = (close ? 1.22 : 1) * (1 + 0.14 * Math.sin(t * Math.PI));
  ctx.scale(scale, scale);
  const path = new Path2D("M0 -16L15 -10V1L10 11L0 18L-10 11L-15 1V-10Z");
  ctx.lineWidth = 6;
  ctx.strokeStyle = ink;
  ctx.stroke(path);
  ctx.fillStyle = colors[event.previous];
  ctx.fill(path);
  ctx.lineWidth = 3;
  ctx.strokeStyle = close ? gold : "white";
  ctx.stroke(path);
  ctx.fillStyle = "#fff9";
  ctx.fill(new Path2D("M0 -12L-11 -7V1L-7 9L0 13Z"));
  ctx.restore();
}

export function drawCastle(ctx, c, time, capture, defense, attacker) {
  ctx.imageSmoothingEnabled = false;
  const level = damageLevel(c, time);
  ctx.drawImage(level === 3 ? damaged : walls, -21, -50, 42, 36);
  ctx.shadowBlur = ctx.shadowOffsetY = 0;
  const age =
    capture && !preferences.motion
      ? (performance.now() - capture.start) / 650
      : 1;
  const falling = age < 0.28;
  const raised = falling ? 1 - age / 0.28 : Math.min(1, (age - 0.28) / 0.55);
  const width = Math.round(4 + 11 * raised);
  const y = Math.round(-49 + (1 - raised) * 9);
  ctx.fillStyle = ink;
  ctx.fillRect(3, y, width + 3, 8);
  ctx.fillStyle = colors[falling ? capture.previous : c.owner];
  ctx.fillRect(4, y + 2, width, 5);
  ctx.fillStyle = "#fff8";
  ctx.fillRect(4, y + 2, width, 1);
  if (level >= 2) {
    for (let i = 0; i < level * 2; i++) {
      const x = (i % 2 ? -1 : 1) * (17 + 3 * i);
      pixel(ctx, ink, x, -16, 6);
      pixel(ctx, "#ada2af", x, -17, 4);
    }
    flame(ctx, -13, -29, preferences.motion ? 0 : time);
    if (level === 3) flame(ctx, 15, -28, preferences.motion ? 0 : time + 1);
  }
  if (preferences.motion) return;
  if (level) smoke(ctx, -14, -34, time, level * 3);
  if (attacker) siege(ctx, attacker, time);
  if (age < 1) {
    ctx.globalAlpha = 1 - age;
    for (let i = 0; i < 12; i++) {
      const d = (i % 2 ? -1 : 1) * age;
      pixel(
        ctx,
        i % 3 ? "#ebdeca" : "#695d76",
        d * (26 + i * 5),
        -24 - age * (1 - age) * (52 + 10 * i),
        4 + (i % 3),
      );
      pixel(
        ctx,
        "#ece5db",
        d * (12 + i * 2),
        -19 - age * (i % 4) * 6,
        6 + Math.round(7 * age),
      );
    }
    ctx.globalAlpha = 1;
  }
  if (defense) {
    const t = (performance.now() - defense.start) / 420;
    if (t < 1) shield(ctx, defense, t);
  }
}

export function drawClash(ctx, hit, time, closeView) {
  if (preferences.motion) return;
  const p = (time - hit.t) / 0.55;
  ctx.save();
  ctx.translate(hit.x, hit.y);
  if (closeView) ctx.scale(1.55 / closeView.scale, 1.55 / closeView.scaleY);
  ctx.globalAlpha = Math.min(1, (1 - p) * 2);
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4;
    const radius = (20 + i * 2) * Math.sqrt(p);
    const x = Math.cos(a) * radius,
      y = Math.sin(a) * radius;
    pixel(ctx, colors[hit.owners[i % 2]], x, y - 10 * p, Math.round(9 - 6 * p));
    pixel(ctx, gold, x * 1.35, y * 1.35, 3);
  }
  ctx.translate(0, (hit.survivor ? -27 : -6) - 13 * p);
  for (const sign of [-1, 1]) {
    ctx.save();
    ctx.rotate(sign * (0.75 + 0.42 * Math.max(0, 1 - p * 7)));
    ctx.fillStyle = ink;
    ctx.fillRect(-4, -21, 8, 41);
    ctx.fillRect(-11, 6, 22, 7);
    ctx.fillStyle = "#bfe5ff";
    ctx.fillRect(-2, -19, 4, 27);
    ctx.fillStyle = "white";
    ctx.fillRect(-2, -19, 2, 27);
    ctx.fillStyle = gold;
    ctx.fillRect(-9, 8, 18, 3);
    ctx.fillRect(-2, 11, 4, 7);
    ctx.restore();
  }
  if (p < 0.18) {
    const span = 50 * (1 - p / 0.18);
    ctx.fillStyle = "white";
    ctx.fillRect(-span / 2, -3, span, 6);
    ctx.fillRect(-3, -span / 2, 6, span);
  }
  ctx.restore();
}

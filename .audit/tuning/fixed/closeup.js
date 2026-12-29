import { colors, march } from "./game.js";
import { preferences } from "./preferences.js";

const ink = "#101426";
const steel = "#bacbe1";
const gold = "#ffd26b";
const clamp = (n) => Math.min(1, Math.max(0, n));

function soldier(ctx, { x, y, owner, face, phase, fighting }, pitch, size) {
  const team = colors[owner];
  const stride = preferences.motion ? 0 : Math.sin(phase);
  const strike = fighting ? Math.max(0, stride) ** 3 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face * size, pitch * size);
  ctx.fillStyle = "#10132960";
  ctx.beginPath();
  ctx.ellipse(0, 0, 5.6, 1.65, 0, 0, Math.PI * 2);
  ctx.fill();
  const box = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const foot = fighting ? 1 : Math.round(stride * 1.6);
  box(ink, -3 - foot, -3, 3, 3);
  box(ink, foot, -3, 3, 3);
  ctx.translate(strike * 2, -Math.round(Math.abs(stride)));
  // Cloak and mail.
  box(ink, -4, -8, 7, 6);
  box(team, -5, -7, 4, 4);
  box(steel, -1, -6, 3, 3);
  box(ink, -4, -12, 8, 6);
  box(ink, -3, -13, 6, 1);
  box(steel, -3, -11, 6, 2);
  box(steel, -2, -12, 4, 1);
  box("#faffff", -2, -12, 2, 2);
  box("#7786a2", -3, -9, 2, 3);
  box("#ffebba", 1, -8, 2, 1);
  box(team, -2, -14, 3, 2);
  box(team, -4, -14, 2, 1);
  // A separate sword arm lets each rank wind up and swing independently.
  ctx.save();
  ctx.translate(4, -5);
  ctx.rotate(fighting ? 0.3 + strike * 1.35 : 0.63 + stride * 0.17);
  box(ink, -1.5, -8, 3, 10);
  box(steel, -1, -8, 2, 6);
  box("#fff", 0, -9, 1, 7);
  box(ink, -3, -3, 6, 3);
  box(gold, -2, -2, 4, 1);
  ctx.restore();
  box(ink, -3, -7, 7, 5);
  box(ink, -2, -2, 5, 1);
  box(team, -2, -6, 5, 4);
  box("#ffffffaa", -2, -6, 5, 1);
  box(gold, 0, -5, 1, 3);
  if (strike > 0.62) {
    box("#fff8cf", 9, -9, 1, 6);
    box(gold, 7, -7, 6, 1);
    box("#fff", 12, -10, 1, 1);
  }
  ctx.restore();
}

// Approach the gate from the nearest side instead of crossing the roof.
function gateAngle(angle, distance) {
  if (angle <= 0) return angle;
  const side = angle > Math.PI / 2 ? Math.PI : 0;
  return angle + (side - angle) * clamp((110 - distance) / 56);
}

function velocity(game, u) {
  const dx = u.to.x - u.x,
    dy = u.to.y - u.y;
  const length = Math.hypot(dx, dy);
  const raid = u.raid && Math.hypot(u.x - 550, u.y - 325) > 500;
  const speed =
    u.owner > 1 && game.time < game.freezeUntil
      ? 0
      : march(game, u.owner, u.to) * (raid ? 3 : 1);
  const arrival = speed && length ? length / speed : Infinity;
  return { x: dx / arrival, y: dy / arrival, arrival };
}

// Only anticipate collisions on converging routes. Nearby armies on parallel
// roads should keep marching without swinging at one another.
function intercept(game, u, hostile) {
  if (u.breachAt) return;
  const a = velocity(game, u);
  for (const v of game.units) {
    if (v.breachAt || !hostile(v.owner)) continue;
    const dx = v.x - u.x,
      dy = v.y - u.y;
    const gap = Math.hypot(dx, dy);
    if (!gap || gap >= 110) continue;
    const b = velocity(game, v);
    const vx = a.x - b.x,
      vy = a.y - b.y;
    const speed2 = vx * vx + vy * vy;
    if (!speed2) continue;
    const closest = Math.min(
      (vx * dx + vy * dy) / speed2,
      a.arrival,
      b.arrival,
    );
    if (closest <= 0 || Math.hypot(dx - vx * closest, dy - vy * closest) >= 18)
      continue;
    const advance = ((gap - 18) / 2) * clamp((110 - gap) / 30);
    return {
      x: u.x + (dx * advance) / gap,
      y: u.y + (dy * advance) / gap,
      angle: Math.atan2(dy, dx),
      fighting: gap <= 80,
    };
  }
}

export function drawFormations(ctx, game, bursts, scale, scaleY) {
  if (!game.units.length && !bursts.length) return;
  const compact = scale < 1;
  const size = Math.max(1, Math.min(1.05, 0.65 + 0.5 * scale) / scale);
  const limit = scale < 0.35 ? 1 : scale < 0.65 ? 2 : compact ? 4 : 8;
  const troops = [],
    labels = [];
  const fronts = new Map();
  for (const u of game.units) fronts.set(u.to, (fronts.get(u.to) ?? 0) + 1);
  const time = game.time;
  function rank(x, y, angle, n, owner, travel, fighting, crowded) {
    const count = Math.min(n, crowded ? 3 : Math.ceil(Math.sqrt(n)), limit);
    const columns = Math.min(3, count);
    const vx = Math.cos(angle),
      vy = Math.sin(angle);
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / columns);
      const depth = row * 15 * size;
      if (travel <= depth) continue;
      const side =
        ((i % columns) - (columns - 1) / 2) *
        16 *
        size *
        clamp((travel - depth) / 18);
      const phase = time * (fighting ? 14 : 19) + i * 2.35 + owner * 1.6;
      const push = fighting && !preferences.motion ? Math.sin(phase) * 2 : 0;
      troops.push({
        x: x + vx * (push - depth) - vy * side,
        y: y + vy * (push - depth) + vx * side,
        face: vx >= 0 ? 1 : -1,
        owner,
        phase,
        fighting: fighting && row === 0,
      });
    }
  }
  for (const u of game.units) {
    const { from, to, owner, n } = u;
    const d = Math.hypot(u.x - to.x, u.y - to.y);
    const hostile = (id) =>
      id !== owner && !(game.allied && id > 1 && owner > 1);
    const encounter = game.site ? null : intercept(game, u, hostile);
    const angle =
      encounter?.angle ??
      gateAngle(Math.atan2(to.y - from.y, to.x - from.x), d);
    const vx = Math.cos(angle),
      vy = Math.sin(angle);
    const crowded = fronts.get(to) > 2;
    const attack = !encounter && hostile(to.owner) && to.n > 0;
    const fighting = attack && d < 85;
    const hit =
      !preferences.motion && game.hits?.findLast((h) => h.survivor === u);
    const recoil = hit
      ? 10 * Math.sin(Math.PI * clamp((time - hit.t) / 0.3))
      : 0;
    const gate = Math.min(64, 40 * size);
    const distance = fighting ? gate + ((85 - gate) * d) / 85 : d + recoil;
    const x = encounter?.x ?? to.x - distance * vx,
      y = encounter?.y ?? to.y - distance * vy;
    const travel = Math.hypot(x - from.x, y - from.y);
    rank(
      x,
      y,
      angle,
      n,
      owner,
      travel,
      fighting || encounter?.fighting,
      crowded,
    );
    if (attack && d < 135) {
      const sortie = clamp((135 - d) / 50);
      const reach = (distance - Math.min(24, 14 * size)) * sortie;
      rank(
        to.x - vx * reach,
        to.y - vy * reach,
        angle + Math.PI,
        Math.min(3, Math.ceil(to.n / fronts.get(to))),
        to.owner,
        reach,
        fighting,
        crowded,
      );
    }
    const label = u.breachAt
      ? n + " · " + Math.max(0, u.breachAt - time).toFixed(1) + "s"
      : String(n);
    labels.push({ x: x - vx * 14, y: y - vy * 14 + 25 * size, owner, label });
  }
  if (!preferences.motion)
    for (const b of bursts) {
      if (b.sweep) continue;
      const t = clamp((performance.now() - b.start) / 400);
      if (t >= 1) continue;
      const distance = (b.taken ? 40 : 28) * (1 - t);
      const direction = gateAngle(b.angle, 0);
      rank(
        b.country.x - Math.cos(direction) * distance,
        b.country.y - Math.sin(direction) * distance,
        direction,
        Math.min(3, b.country.n),
        b.country.owner,
        distance,
        false,
        true,
      );
    }
  ctx.save();
  troops.sort((a, b) => a.y - b.y);
  const spriteSize = size * (1 + 0.3 * clamp((1.8 - scale) / 0.75));
  for (const troop of troops) soldier(ctx, troop, scale / scaleY, spriteSize);
  const height = compact ? 15 : 20;
  ctx.font = compact ? "bold 12px Barlow" : "bold 14px Inter";
  const placed = [];
  for (const { x, y: baseline, owner, label } of labels) {
    const width = ctx.measureText(label).width + (compact ? 8 : 14);
    let y = baseline;
    // Keep individual countdowns visible when waves share a siege line.
    while (
      placed.some(
        (p) =>
          Math.abs(p.x - x) * scale < (width + p.width) / 2 + 3 &&
          Math.abs(p.y - y) * scaleY < height + 3,
      )
    )
      y += (height + 4) / scaleY;
    placed.push({ x, y, width });
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1 / scale, 1 / scaleY);
    ctx.beginPath();
    ctx.roundRect(-width / 2, -height / 2, width, height, 4);
    ctx.fillStyle = ink;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = colors[owner];
    ctx.stroke();
    ctx.fillStyle = "white";
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

// Resolve the last stretch around the stronghold, with swords facing inward.
export function drawBossArmies(ctx, t, scale, scaleY, size) {
  ctx.save();
  ctx.translate(t.site.x, t.site.y);
  ctx.scale(1 / scale, 1 / scaleY);
  const zoom = Math.max(1, size * 1.2);
  for (const u of t.units) {
    const dx = (u.from.x - t.site.x) * scale,
      dy = (u.from.y - t.site.y) * scaleY;
    const side = dx < 0 ? -1 : 1;
    const progress = clamp(1 - (u.arrival - t.time) / u.duration);
    const fighting = u.strikeAt !== undefined;
    const edge = 54 * size + 11 * zoom;
    const gateY = (dy / Math.max(1, Math.hypot(dx, dy))) * 34 * size;
    const approach = Math.min(1, progress * 1.6);
    const offset = Math.abs(dx) * (1 - approach) + edge * approach;
    const cycle = fighting
      ? (t.time - u.lastStrike) / (u.strikeAt - u.lastStrike)
      : 0;
    const recoil = preferences.motion
      ? 0
      : Math.max(0, 1 - Math.abs(cycle - 0.55) * 6);
    const x =
        side *
        (Math.max(offset, Math.abs(dx) * (1 - progress) + edge * progress) +
          recoil * 6 * zoom),
      y = dy * (1 - progress) + gateY * progress;
    // Reinforcements join their line without drawing a second count over it.
    if (
      !fighting &&
      Math.hypot(x - side * edge, y - gateY) < 25 * zoom &&
      t.units.some((other) => other.from === u.from && other.strikeAt)
    )
      continue;
    const count = Math.min(6, Math.ceil(u.n / 4) + 1, u.n);
    for (let i = 0; i < count; i++) {
      soldier(
        ctx,
        {
          x: x + side * Math.floor(i / 3) * 14 * zoom,
          y:
            y + ((i % 3) - (Math.min(3, count) - 1) / 2) * 13 * zoom + 7 * zoom,
          face: -side,
          owner: u.owner,
          fighting,
          phase: fighting
            ? Math.PI * (0.5 + 2 * cycle) - i * 0.23
            : t.time * 14 + i,
        },
        1,
        zoom,
      );
    }
    if (fighting && !preferences.motion && cycle < 0.63) {
      for (let i = 0; i < 6; i++) {
        const p = clamp((cycle - i * 0.035) / 0.48);
        ctx.fillStyle = i === 0 ? "#fff9ac" : i < 3 ? "#ffaf25" : "#f64416";
        ctx.fillRect(
          x * p - 3,
          y * p - size * 11 * (1 - p) - Math.sin(p * Math.PI) * 14,
          (7 - i) * zoom,
          (7 - i) * zoom,
        );
      }
    }
    ctx.font = "bold 15px Pixel";
    ctx.textAlign = "center";
    ctx.lineWidth = 4;
    ctx.strokeStyle = ink;
    ctx.fillStyle = "#fff";
    ctx.strokeText(u.n, x + side * 7, y + 32 * zoom);
    ctx.fillText(u.n, x + side * 7, y + 32 * zoom);
  }
  ctx.restore();
}

import { drawHeroes } from "./heroUI.js";
import { colors, march } from "./game.js";
import { preferences } from "./preferences.js";

const ink = "#101426";
const steel = "#bacbe1";
const gold = "#ffd26b";
const clamp = (n) => Math.min(1, Math.max(0, n));

function spark(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - radius, y - radius / 2, radius * 2, radius);
  ctx.fillRect(x - radius / 2, y - radius, radius, radius * 2);
}

function fireball(ctx, x, y, radius) {
  spark(ctx, x, y, radius * 1.4, "#ff521844");
  spark(ctx, x, y, radius, "#ec3917");
  spark(ctx, x, y, radius * 0.78, "#ff9219");
  spark(ctx, x, y, radius * 0.48, "#fff59b");
  spark(ctx, x, y, radius * 0.25, "white");
}

function fireBlast(ctx, t, target) {
  const charge = clamp(t / 0.42);
  const flight = clamp((t - 0.42) / 0.24);
  const impact = clamp((t - 0.66) / 0.24);
  const x = 5 + (target.x - 5) * flight;
  const y = -17 + (target.y + 17) * flight;
  if (flight && !impact)
    for (let i = 5; i > 0; i--) {
      const tail = Math.min(flight, i * 0.12);
      fireball(
        ctx,
        x - (target.x - 5) * tail,
        y - (target.y + 17) * tail,
        5 - i * 0.8,
      );
    }
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4 + t * 7;
    const r = impact ? 4 + impact * 14 : 6 + (1 - charge) * 9;
    spark(
      ctx,
      x + Math.cos(a) * r,
      y + Math.sin(a) * r - impact * 7,
      (1 - impact) * (i % 3 ? 1 : 1.7),
      i % 2 ? gold : "#ff5520",
    );
  }
  fireball(ctx, x, y, (1 + charge * 4.5 + impact * 15) * (1 - impact));
}

function arrowRain(ctx, t, targets) {
  const charge = clamp(t / 0.3);
  if (t < 0.3) {
    spark(ctx, 5, -14, 4 * charge, "#ffda5044");
    spark(ctx, 5, -14, 2 * charge, "#fff8ad");
    return;
  }
  for (let i = 0; i < 7; i++) {
    const p = clamp((t - 0.3 - i * 0.026) / 0.39);
    if (!p) continue;
    const target = targets[i % targets.length];
    const dx = target.x + (i - 3) * 1.8 - 5;
    const dy = target.y + 14;
    const lift = 29 + (i % 3) * 4;
    const spread = (((i * 3) % 7) - 3) * 3.8;
    const x = 5 + dx * p + 4 * spread * p * (1 - p);
    const y = -14 + dy * p - 4 * lift * p * (1 - p);
    if (p === 1) {
      const fade = clamp((t - 0.69 - i * 0.026) / 0.12);
      spark(ctx, x, y, 4 * (1 - fade), gold);
      spark(ctx, x, y, 2 * (1 - fade), "white");
      continue;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(
      Math.atan2(dy - 4 * lift * (1 - 2 * p), dx + 4 * spread * (1 - 2 * p)),
    );
    ctx.scale(0.76, 0.76);
    ctx.fillStyle = "#ffdf7755";
    ctx.fillRect(-15, -1, 13, 2);
    ctx.fillStyle = ink;
    ctx.fillRect(-9, -1, 10, 2);
    ctx.fillStyle = "#fff";
    ctx.fillRect(-9, -0.5, 9, 1);
    ctx.fillStyle = gold;
    ctx.fillRect(-3, -2, 1, 4);
    ctx.fillRect(-2, -1.25, 1, 2.5);
    ctx.fillRect(-1, -0.6, 1, 1.2);
    ctx.fillRect(-10, -1.5, 2, 3);
    ctx.restore();
  }
}

function spinSlash(ctx, angle) {
  ctx.save();
  ctx.translate(0, -6);
  ctx.scale(1, 0.38);
  ctx.rotate(angle);
  for (let i = 0; i < 12; i++) {
    ctx.rotate(-0.25);
    ctx.fillStyle = i < 4 ? "#fffac4" : "#ffba32aa";
    ctx.fillRect(13 - i * 0.23, -2, 4 - i * 0.28, 4);
  }
  ctx.rotate(3);
  ctx.fillStyle = ink;
  ctx.fillRect(3, -3, 14, 6);
  ctx.fillStyle = "#fff";
  ctx.fillRect(4, -2, 13, 4);
  ctx.fillStyle = gold;
  ctx.fillRect(5, -5, 1.5, 10);
  ctx.restore();
}

function soldier(
  ctx,
  { x, y, owner, face, phase, fighting, hero, cycle, targets },
  pitch,
  size,
) {
  const team = colors[owner];
  const stride = preferences.motion ? 0 : Math.sin(phase);
  const strike = fighting && !hero ? Math.max(0, stride) ** 3 : 0;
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
  const casting = cycle !== undefined;
  const spin = casting && hero === "soldier" && cycle > 0.16 && cycle < 0.83;
  const angle = spin ? ((cycle - 0.16) / 0.67) * Math.PI * 4 : 0;
  if (spin && Math.sin(angle) < 0) spinSlash(ctx, angle);
  ctx.save();
  if (spin) {
    const turn = Math.cos(angle);
    ctx.scale(Math.sign(turn) * (0.72 + 0.28 * Math.abs(turn)), 1);
  }
  ctx.translate(strike * 2, casting ? 0 : -Math.round(Math.abs(stride)));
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
  if (hero) {
    box(gold, -5, -8, 8, 1);
    box(gold, -5, -7, 1, 4);
  }
  if (hero === "mage") {
    box(ink, -6, -11, 12, 2);
    box(ink, -4, -14, 8, 4);
    box(ink, -3, -16, 5, 2);
    box(team, -3, -13, 6, 2);
    box(team, -2, -15, 3, 2);
    box(gold, -5, -11, 10, 1);
    box("#fff", 0, -7, 2, 4);
    box(ink, 4, -12, 2, 12);
    box(gold, 4, -11, 1, 10);
    box(ink, 2, -15, 6, 5);
    box("#ff7125", 3, -14, 4, 3);
    box("#fff591", 4, -14, 2, 2);
    ctx.restore();
    if (casting) fireBlast(ctx, cycle, targets[0]);
    ctx.restore();
    return;
  }
  if (hero === "archer") {
    box(team, -3, -12, 6, 4);
    box(ink, -2, -10, 6, 3);
    box("#ffebba", 0, -9, 3, 1);
    box(gold, -5, -15, 3, 2);
    box(gold, -6, -16, 2, 2);
    box(ink, 2, -7, 5, 3);
    const draw = casting
      ? clamp(cycle / 0.24) * (1 - clamp((cycle - 0.3) / 0.15))
      : 0;
    ctx.save();
    ctx.translate(4, -6);
    ctx.rotate(-draw * 1.33);
    ctx.translate(-4, 6);
    for (let i = -2; i <= 2; i++) {
      const bend = 7 - Math.abs(i) ** 2;
      box(ink, bend - 1, -8 + i * 2, 3, 4);
      box(gold, bend, -7 + i * 2, 1, 3);
    }
    if (!casting || cycle < 0.3 || cycle > 0.9) {
      const arrow = 1 - draw * 2;
      box("#fff", arrow, -6, 9, 1);
      box(gold, arrow + 8, -7, 2, 3);
    }
    ctx.restore();
    ctx.restore();
    if (casting) arrowRain(ctx, cycle, targets);
    ctx.restore();
    return;
  }
  if (hero) {
    box(gold, -3, -13, 6, 2);
    box(gold, -3, -15, 1, 2);
    box(gold, 0, -15, 1, 2);
    box(gold, 2, -15, 1, 2);
  }
  if (!spin) {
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
  }
  box(ink, -3, -7, 7, 5);
  box(ink, -2, -2, 5, 1);
  box(team, -2, -6, 5, 4);
  box("#ffffffaa", -2, -6, 5, 1);
  box(gold, 0, -5, 1, 3);
  if (spin && Math.sin(angle) < -0.5) {
    box(steel, -3, -10, 6, 3);
    box(ink, -4, -7, 8, 6);
    box(team, -3, -7, 6, 5);
    box(gold, -3, -7, 6, 1);
  }
  ctx.restore();
  if (spin && Math.sin(angle) >= 0) spinSlash(ctx, angle);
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
      opponent: v,
      cycle: clamp((80 - gap) / 62) * 0.96,
    };
  }
}

export function drawFormations(ctx, game, bursts, scale, scaleY) {
  if (!game.units.length && !bursts.length) return false;
  let playerFighting = false;
  const compact = scale < 1;
  const size = Math.max(1, Math.min(1.05, 0.65 + 0.5 * scale) / scale);
  const limit = scale < 0.35 ? 1 : scale < 0.65 ? 2 : compact ? 4 : 8;
  const troops = [],
    labels = [];
  const spriteSize = size * (1 + 0.3 * clamp((1.8 - scale) / 0.75));
  const pitch = scale / scaleY;
  const defenders = new Set();
  const heroes = [];
  const formations = new Map();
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
    const start = troops.length;
    const duel = fighting || encounter?.fighting;
    if (duel && (owner === 1 || (encounter?.opponent.owner ?? to.owner) === 1))
      playerFighting = true;
    rank(x, y, angle, n, owner, travel, duel, crowded);
    const split = troops.length;
    const sortie = attack ? clamp((135 - d) / 50) : 0;
    if (sortie) {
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
    let bottom = y;
    for (let i = start; i < troops.length; i++)
      bottom = Math.max(bottom, troops[i].y);
    formations.set(u, { bottom, start, split });
    const face = Math.abs(vx) < 0.001 ? Math.sign(vy) : Math.sign(vx);
    const center = x + vx * (encounter ? 9 : 7 * size);
    const guard = sortie && to.owner && !defenders.has(to) && to.heroes?.[0];
    const label = u.breachAt
      ? n + " · " + Math.max(0, u.breachAt - time).toFixed(1) + "s"
      : String(n);
    const tag = {
      opponent: encounter?.opponent,
      x: x - vx * 14,
      y: y - vy * 14 + 25 * size,
      owner,
      label,
      unit: u,
    };
    labels.push(tag);
    if (u.hero || guard) {
      // Finish the first attack on arrival, then repeat during a siege.
      const cycle =
        encounter?.cycle ??
        (0.96 * clamp(1 - d / 85) + (time - (u.arrivedAt ?? time)) / 1.45) % 1;
      const offset = face * 12 * spriteSize;
      if (u.hero)
        heroes.push({
          x: center - offset,
          y: bottom,
          face,
          owner,
          hero: u.hero.type,
          fighting: duel,
          cycle,
          targets: troops.slice(split),
          tag,
        });
      if (guard) {
        defenders.add(to);
        heroes.push({
          x: to.x + (center + offset - to.x) * sortie,
          y: to.y + (bottom - to.y) * sortie,
          face: -face,
          owner: to.owner,
          hero: guard.type,
          cycle,
          targets: troops.slice(start, split),
          fighting,
          tag,
        });
      }
    }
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
  for (const hero of heroes) {
    const opponent = formations.get(hero.tag.opponent);
    if (opponent) hero.targets = troops.slice(opponent.start, opponent.split);
  }
  troops.sort((a, b) => a.y - b.y);
  for (const troop of troops) soldier(ctx, troop, pitch, spriteSize);
  // Keep the heroes below both ranks, even when two armies meet head-on.
  for (const hero of heroes) {
    const opponent = formations.get(hero.tag.opponent);
    const bottom = Math.max(hero.y, opponent?.bottom ?? hero.y);
    hero.y = bottom + 26 * spriteSize * pitch;
    hero.phase = time * (hero.fighting ? 10 : 15) + hero.owner;
    const heroSize = spriteSize * 1.3;
    if (!hero.fighting || preferences.motion || !hero.targets.length)
      hero.cycle = undefined;
    else
      hero.targets = hero.targets.map((t) => ({
        x: ((t.x - hero.x) * hero.face) / heroSize,
        y: (t.y - hero.y) / (pitch * heroSize) - 5,
      }));
    soldier(ctx, hero, pitch, heroSize);
    hero.tag.y = Math.max(hero.tag.y, hero.y + 17 / scaleY);
  }
  const height = compact ? 15 : 20;
  ctx.font = compact ? "bold 12px Barlow" : "bold 14px Inter";
  const placed = heroes.map(({ x, y }) => ({
    x,
    y: y - 11 * spriteSize * pitch,
    width: 23 * spriteSize * scale,
    height: 24 * spriteSize * scale,
  }));
  for (const { x, y: baseline, owner, label, unit } of labels) {
    const textWidth = ctx.measureText(label).width + (compact ? 8 : 14);
    const width = textWidth + (unit.hero ? 28 : 0);
    let y = baseline;
    // Keep individual countdowns visible when waves share a siege line.
    while (
      placed.some(
        (p) =>
          Math.abs(p.x - x) * scale < (width + p.width) / 2 + 3 &&
          Math.abs(p.y - y) * scaleY < (height + p.height) / 2 + 3,
      )
    )
      y += (height + 4) / scaleY;
    placed.push({ x, y, width, height });
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1 / scale, 1 / scaleY);
    ctx.beginPath();
    if (unit.hero) {
      drawHeroes(ctx, unit, 12 - width / 2, 0);
      ctx.translate(14, 0);
      ctx.beginPath();
    }
    ctx.roundRect(-textWidth / 2, -height / 2, textWidth, height, 4);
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
  return playerFighting;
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

import { preferences } from "./preferences.js";
import { beats, matchup } from "./heroes.js";
import { colors } from "./game.js";

const glyph = {
  mage: new Path2D("M-8 5L-5 2L-2 -6L5 -8L2 -4L5 2L8 5ZM-4 6H4L0 9Z"),
  soldier: new Path2D(
    "M-7 0V-4L-3 -7H3L7 -4V0L1 -2V2L6 1V5L2 8V4H-2V8L-6 5V1L-1 2V-2Z",
  ),
  archer: new Path2D("M-5 -8Q10 0 -5 8L-4 5L0 2H-7V-1H0L-4 -5ZM2 -3L8 0L2 4Z"),
};
const markers = [];

export function beginHeroes() {
  markers.length = 0;
}

export function markerAt(e, board) {
  const box = board.getBoundingClientRect();
  const x = e.clientX - box.left,
    y = e.clientY - box.top;
  return markers.findLast(
    (m) => Math.abs(m.x - x) <= m.width / 2 + 2 && Math.abs(m.y - y) <= 13,
  )?.country;
}

// Place badges in screen pixels, even as the close view tilts the map.
export function drawHeroes(ctx, country, dx, dy) {
  const heroes = country.hero ? [country.hero] : country.heroes;
  if (!heroes?.length) return;
  const { x, y } = ctx.getTransform().transformPoint({ x: dx, y: dy });
  const r = devicePixelRatio;
  const count = heroes.length;
  const width = count > 2 ? 40 : count * 20 + 4;
  ctx.save();
  ctx.setTransform(r, 0, 0, r, x, y);
  ctx.shadowBlur = ctx.shadowOffsetY = 0;
  ctx.fillStyle = "#0b1728";
  ctx.strokeStyle = colors[country.owner];
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-width / 2, -11, width, 22, 6);
  ctx.fill();
  ctx.stroke();
  markers.push({ country, x: x / r, y: y / r, width });
  ctx.fillStyle = "#ffda65";
  ctx.translate(count === 1 ? 0 : -9, 0);
  ctx.fill(glyph[heroes[0].type]);
  ctx.fillStyle = "white";
  if (count === 2) {
    ctx.translate(18, 0);
    ctx.fill(glyph[heroes[1].type]);
  } else if (count > 2) {
    ctx.font = "bold 13px Inter";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(count, 17, 0, 16);
  }
  ctx.restore();
}

export function heroHint(c) {
  const heroes = c.hero ? [c.hero] : c.heroes;
  const lead = heroes[0].type;
  return (
    heroes.map((h) => h.type).join(" / ") +
    " · " +
    lead +
    " beats " +
    beats[lead] +
    (c.owner === 1 && heroes.length > 1 ? " · Tap badge to change lead" : "") +
    (!c.owner ? " · Recruits on capture" : "")
  );
}

export function duelHint(g, sources, target) {
  if (!target || target.owner === 1) return "";
  const defender = target.owner ? target.heroes?.[0] : null;
  const lines = sources.map((c) => {
    const hero = c.heroes?.[0];
    if (!hero && !defender) return "";
    const { attack, defense, ward } = matchup(g, hero, defender, target);
    if (ward) return "Mage Ward";
    return attack
      ? hero.type + " +" + attack + "% attack"
      : defense
        ? defender.type + " +" + defense + "% defense"
        : hero.type + " · even";
  });
  return [...new Set(lines.filter(Boolean))].map((s) => " · " + s).join("");
}

export function drawRecruits(ctx, notices, close) {
  const now = performance.now();
  while (notices.length && now - notices[0].start >= 2300) notices.shift();
  const view = ctx.getTransform();
  const r = devicePixelRatio;
  const w = ctx.canvas.width / r,
    h = ctx.canvas.height / r;
  const placed = [];
  for (const { country, types, start } of notices) {
    const age = now - start;
    const point = view.transformPoint(country);
    const names = [...new Set(types)].map((type) => {
      const count = types.filter((t) => t === type).length;
      return (
        type[0].toUpperCase() + type.slice(1) + (count > 1 ? " ×" + count : "")
      );
    });
    const text = names.join(" + ");
    ctx.save();
    ctx.font = "bold 16px Inter";
    const width = Math.min(
      w - 16,
      Math.max(168, ctx.measureText(text).width + 62),
    );
    const x = Math.max(width / 2 + 8, Math.min(w - width / 2 - 8, point.x / r));
    const anchor = point.y / r;
    const above = close ? Math.max(100, (54 * view.d) / r) : 138;
    let y =
      (close && anchor > above + 90) || anchor > h - 160
        ? anchor - above
        : anchor + (close ? 112 : 83);
    y = Math.max(76, Math.min(h - 76, y));
    while (
      placed.some(
        (p) =>
          Math.abs(x - p.x) < (width + p.width) / 2 + 4 &&
          Math.abs(y - p.y) < 56,
      )
    )
      y += anchor > h / 2 ? -58 : 58;
    placed.push({ x, y, width });
    if (!preferences.motion) y += 9 * Math.max(0, 1 - age / 180) ** 2;
    ctx.setTransform(r, 0, 0, r, x * r, y * r);
    ctx.globalAlpha = Math.min(1, (2300 - age) / 320);
    ctx.beginPath();
    ctx.roundRect(-width / 2, -25, width, 50, 9);
    ctx.fillStyle = "#10192ff5";
    ctx.fill();
    ctx.strokeStyle = "#ffda65";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.translate(24 - width / 2, 0);
    ctx.fillStyle = "#ffda65";
    ctx.save();
    ctx.scale(1.45, 1.45);
    ctx.fill(glyph[types[0]]);
    ctx.restore();
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff";
    ctx.fillText(text, 20, 8, width - 54);
    ctx.font = "bold 11px Inter";
    ctx.fillStyle = "#ffda65";
    ctx.fillText("JOINED YOUR ARMY", 20, -10, width - 54);
    ctx.restore();
  }
}

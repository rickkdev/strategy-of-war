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

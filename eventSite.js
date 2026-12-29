import { drawBossArmies, drawFormations } from "./closeup.js";
import { colors, names } from "./game.js";
import { preferences } from "./preferences.js";

const palette = {
  x: "#180f20",
  d: "#392235",
  r: "#932c30",
  o: "#e65224",
  y: "#ffae36",
  w: "#fff1a7",
  h: "#a17b79",
};
const beast = [
  "y                     y",
  "oy                   yo",
  "roy                 yor",
  "xroy   x   x   x   yorx",
  " xroy xrx xrx xrx yorx ",
  " xdroyrorrrorrroryordx ",
  "  xdroorrrooorroorddx  ",
  "   xrrrrooryoorrrrdx   ",
  "  xrrrddrrrorrrdddrrx  ",
  "  xroxxddrrrddxxorrrx  ",
  "  xdoywxxdrdxxwyorddx  ",
  "   xdoywwxxxwwyorddx   ",
  "   xrdxxxrrrxxxdrddx   ",
  "  xrrdddrxxxrdddrdrdx  ",
  "  xdrdxxxxxxxxxxxdrdx  ",
  "   xdxwhxwxwxhwxxddx   ",
  "    xdxhxxxxxhdxddx    ",
  "    xrdxrororoxdddx    ",
  "     xrdxywywxdddx     ",
  "      xrdrrrdrddx      ",
  "        xdddddx        ",
  "          xxx          ",
];
function stone(ctx, x, y, w, h, top, face) {
  ctx.fillStyle = "#140f20";
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = face;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = top;
  ctx.fillRect(x, y, w, 3);
}

export function siteScale(scale) {
  return Math.max(0.6, Math.min(1.25, scale * 1.28));
}

export function drawClearing(ctx, point) {
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.scale(1, 0.72);
  for (const [radius, color] of [
    [64, "#101a29"],
    [60, "#60514b"],
    [54, "#2c2632"],
    [43, "#201e2a"],
  ]) {
    ctx.beginPath();
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16,
        r = radius + 4 * Math.sin(i * 53);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.fillStyle = color;
    ctx.fill();
  }
  for (let i = 0; i < 22; i++) {
    const a = 2.4 * i,
      r = 54 + Math.sin(i * 36) * 5;
    stone(
      ctx,
      r * Math.cos(a) - 5,
      r * Math.sin(a) - 3,
      7 + (i % 6),
      5 + (i % 4),
      "#9d8269",
      "#473848",
    );
  }
  ctx.restore();
}

export function drawSite(ctx, t, scale, scaleY, aiming) {
  const reduced = preferences.motion;
  const rise = reduced ? 1 : t.rise;
  const hit = t.time - (t.hit ?? -1);
  const boss = t.type === "devourer";
  const tint = t.type === "crownwatch" ? colors[t.holder] : "#ff8839";
  const size = siteScale(scale);
  ctx.save();
  ctx.translate(t.site.x, t.site.y);
  ctx.scale(size / scale, size / scaleY);
  const glow = ctx.createRadialGradient(0, 0, 20, 0, 0, 106);
  glow.addColorStop(0, tint);
  glow.addColorStop(1, tint + "00");
  ctx.globalAlpha = 0.6 * rise;
  ctx.fillStyle = glow;
  ctx.fillRect(-108, -108, 216, 216);
  ctx.globalAlpha = 1;
  const spread = Math.max(0.001, Math.min(1, (rise - 0.12) * 2.5));
  ctx.scale(spread, spread);
  for (let i = 0; i < 15; i++) {
    ctx.save();
    ctx.rotate(i * 2.4);
    ctx.strokeStyle = "#171422";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(48, 4);
    ctx.lineTo(57, -3);
    ctx.lineTo(68 + 13 * Math.sin(i * 9), 2);
    ctx.stroke();
    ctx.strokeStyle = tint;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.ellipse(0, 6, 61, 44, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#1a1021";
  ctx.fill();
  ctx.strokeStyle = aiming ? "#fff7b2" : tint;
  ctx.lineWidth = aiming ? 5 : 2;
  ctx.stroke();
  for (let i = 0; i < 28; i++) {
    const angle = (i * Math.PI) / 14;
    const jump = Math.sin(Math.PI * rise) * (16 + (i % 5) * 7);
    const x = Math.cos(angle) * (54 + jump * 0.65),
      y = 5 + Math.sin(angle) * 39 - jump;
    stone(
      ctx,
      x - 6,
      y,
      10 + (i % 6),
      7 + (i % 4),
      i % 3 ? tint : "#b08a71",
      "#483448",
    );
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(-80, -100, 160, 133);
  ctx.clip();
  ctx.translate(
    0,
    Math.round(Math.min(1, (1 - rise) / 0.68) ** 2 * 135) +
      (hit < 0.23 && !reduced ? Math.sin(hit * 70) * 4 : 0),
  );
  for (const sign of [-1, 1]) {
    ctx.save();
    ctx.scale(sign, 1);
    stone(ctx, 0, -12, 44, 38, "#b49784", "#503c51");
    stone(ctx, 27, -38, 19, 66, "#dfb787", "#634956");
    stone(ctx, 24, -42, 25, 11, "#efc898", "#987365");
    for (let i = 0; i < 3; i++)
      stone(ctx, 24 + i * 10, -49, 5, 8, "#f2c88a", "#ae7964");
    for (let i = 0; i < 3; i++)
      stone(ctx, 34, -23 + 16 * i, 5, 9, "#ffe596", tint);
    ctx.restore();
  }
  if (boss) {
    const bob = reduced ? 0 : Math.round(2 * Math.sin(t.time * 4));
    beast.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === " ") continue;
        ctx.fillStyle =
          hit < 0.075 && !reduced && row[x] !== "x"
            ? "#fff0c8"
            : palette[row[x]];
        ctx.fillRect(x * 4 - 46, y * 4 - 66 + bob, 4, 4);
      }
    });
  } else {
    stone(ctx, -22, -55, 44, 83, "#ffdfa1", "#917070");
    stone(ctx, -15, -24, 30, 52, tint, "#20162b");
    for (let x = -12; x <= 12; x += 6)
      stone(ctx, x, -21, 3, 44, "#ffe19a", "#a47650");
    ctx.font = "bold 28px Inter";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffdf81";
    ctx.fillText(t.type === "toll" ? "◆" : "♛", 0, -37);
  }
  ctx.restore();
  if (!reduced)
    for (let i = 0; i < 20; i++) {
      const age = (i * 0.137 + t.time * 0.55 + rise) % 1;
      ctx.globalAlpha = 1 - age;
      ctx.fillStyle = i % 2 ? tint : "#ffe29b";
      ctx.fillRect(Math.sin(i * 41) * 62, 23 - age * 109, 3, 4);
    }
  ctx.globalAlpha = 1;
  if (t.type === "crownwatch" && t.phase === "active") {
    const label = t.holder
      ? names[t.holder] + " · " + t.guard + (t.guard === 1 ? " guard" : " guards")
      : "Unclaimed";
    ctx.font = "bold 13px Inter";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const width = ctx.measureText(label).width + 16;
    ctx.fillStyle = "#0b1528";
    ctx.strokeStyle = tint;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-width / 2, 31, width, 23, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.fillText(label, 0, 43);
  }
  if (boss && rise > 0.75) {
    stone(ctx, -54, 44, 108, 10, "#5b3341", "#321d30");
    ctx.fillStyle = "#ff5535";
    ctx.fillRect(-52, 46, (104 * t.hp) / t.maxHp, 6);
    ctx.fillStyle = "#ffbe58";
    ctx.fillRect(-52, 46, (104 * t.hp) / t.maxHp, 2);
    if (hit < 0.85) {
      ctx.font = "bold 27px Pixel";
      ctx.textAlign = "center";
      ctx.strokeStyle = "#1c1323";
      ctx.lineWidth = 4;
      ctx.fillStyle = "#ffdb83";
      ctx.strokeText("−" + t.damage, 0, -75 - hit * 28);
      ctx.fillText("−" + t.damage, 0, -75 - hit * 28);
    }
  }
  ctx.restore();
  if (boss) drawBossArmies(ctx, t, scale, scaleY, size);
  else drawFormations(ctx, t, [], scale, scaleY);
}

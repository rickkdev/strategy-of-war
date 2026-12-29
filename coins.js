import { mapRandom } from "./world.js";
import { notify, owned } from "./campaign.js";

export function campaignIncome() {
  return {
    maps: 0,
    victories: 0,
    captures: 0,
    eliminations: 0,
    pickups: 0,
    bonuses: 0,
    spoils: 0,
    remainder: 0,
  };
}

export function earn(g, source, coins) {
  if (g.practice || g.background) return 0;
  const income = g.income;
  income[source] += coins;
  income.remainder += coins * g.progress.ranks.spoils * 5;
  const extra = Math.floor(income.remainder / 100);
  income.remainder %= 100;
  income.spoils += extra;
  g.progress.coins += coins + extra;
  return coins + extra;
}

export function clearMap(g, best) {
  if (!g.ends || g.phase < g.regions || g.income.maps >= g.stage || g.practice)
    return;
  g.income.maps = g.stage;
  earn(g, "victories", 20 + 4 * (g.stage - 1));
  earn(
    g,
    "bonuses",
    (g.stage > best ? 40 : 0) +
      (g.rule === "boss" ? 40 : 0) +
      (g.objective !== "conquest" ? 12 : 0),
  );
}

export function spawnCoin(g, random = mapRandom(g, "coin", g.coinIndex)) {
  const sources = owned(g);
  if (!sources.length) return;
  const pick = (list) => list[Math.floor(random() * list.length)];
  const from = pick(sources);
  const routes = g.lands.filter(
    (c) => c !== from && Math.hypot(c.x - from.x, c.y - from.y) > 140,
  );
  if (!routes.length) return;
  for (let i = 0; i < 12; i++) {
    const to = pick(routes);
    const t = 0.32 + random() * 0.36;
    const x = from.x + (to.x - from.x) * t,
      y = from.y + (to.y - from.y) * t;
    if (g.lands.some((c) => Math.hypot(x - c.x, y - c.y) < 52)) continue;
    const value = g.race ? mapRandom(g, "coin-value", g.coinIndex) : random;
    g.coin = {
      x,
      y,
      value: 5 + Math.floor(value() * 3) * 5,
      expires: g.time + 14,
    };
    return;
  }
}

export function tickCoins(g) {
  if (g.background) return;
  if (g.coin && g.time >= g.coin.expires) g.coin = null;
  if (g.time >= g.nextCoin) {
    spawnCoin(g);
    if (g.race) g.coinIndex++;
    g.nextCoin = g.time + 18 + mapRandom(g, "coin-delay", g.coinIndex)() * 12;
  }
}

export function collectCoin(g, u, x, y) {
  const coin = g.coin;
  if (!coin || u.owner !== 1 || !u.n || g.time >= coin.expires) return;
  const dx = u.x - x,
    dy = u.y - y;
  const t = Math.max(
    0,
    Math.min(
      1,
      ((coin.x - x) * dx + (coin.y - y) * dy) / (dx * dx + dy * dy || 1),
    ),
  );
  if (Math.hypot(coin.x - x - t * dx, coin.y - y - t * dy) > 23) return;
  g.coin = null;
  const n = earn(g, "pickups", coin.value);
  notify(
    g,
    g.practice ? "Coin collected · Practice" : "+" + n + " coins · Field cache",
  );
}

export function drawCoin(ctx, g, scale) {
  const c = g.coin;
  if (!c || g.sweep) return;
  const left = c.expires - g.time;
  ctx.save();
  ctx.translate(c.x, c.y);
  const size = Math.max(1, 0.72 / scale);
  ctx.scale(size, size);
  ctx.lineWidth = 3;
  ctx.fillStyle = "#a65b12";
  ctx.strokeStyle = "#251628";
  ctx.beginPath();
  ctx.arc(0, 1, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffc542";
  ctx.beginPath();
  ctx.arc(0, -1, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = left <= 4 ? "#ff6550" : "#fff2a1";
  ctx.beginPath();
  ctx.arc(0, 0, 20, -Math.PI / 2, Math.PI * ((2 * left) / 14 - 0.5));
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.font = "bold 16px Barlow";
  ctx.fillStyle = "#553009";
  ctx.fillText("+" + c.value, 0, 4);
  ctx.fillStyle = "#161427";
  ctx.fillRect(-15, 22, 30, 17);
  ctx.fillStyle = left <= 4 ? "#ff8b79" : "white";
  ctx.fillText(Math.ceil(left) + "s", 0, 36);
  ctx.restore();
}

export function results(g) {
  const a = g.income;
  const rows = [
    ["Maps cleared · " + a.maps, a.victories],
    ["First captures", a.captures],
    ["Rivals eliminated", a.eliminations],
    ["Field caches", a.pickups],
    ["First wins, bosses & objectives", a.bonuses],
    ["Spoils of war", a.spoils],
  ];
  const total = rows.reduce((sum, [, n]) => sum + n, 0);
  return (
    '<div class="earnings">' +
    rows
      .map(([name, n]) => "<div>" + name + "<b>+" + n + "</b></div>")
      .join("") +
    "<div>Run earnings<b>+" +
    total +
    " coins</b></div></div>"
  );
}

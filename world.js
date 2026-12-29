// Mulberry32. Each draw sequence belongs to one opportunity.
export function stream(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), seed | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function keyedStream(seed, ...parts) {
  for (const ch of parts.join(":"))
    seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  return stream(seed);
}

export function mapRandom(g, ...parts) {
  return g.race
    ? keyedStream(g.race.seed, g.stage, g.phase, ...parts)
    : Math.random;
}

const roots =
  "Ash Bright Cloud Dawn Ember Frost Gale High Iron Jade Kings Lake Mist Night Oak Pine Quartz Red Silver Thorn Umber Vale West Yew Zephyr Black Cold Deep East Fair Grey Hollow North Rose South White".split(
    " ",
  );
const endings =
  "fall gate haven watch mere ford reach wick vale wall march hill keep wood port stone dale shore valeheim crest spire moor glen bay".split(
    " ",
  );
const realms =
  "Arden Vesper Caldor Eldwyn Sable Lorien Halcyon Tempest Briar Rime Astral Kestrel Onyx Aster Cinder Marrow Verdant Argent Solstice Tundra".split(
    " ",
  );
const domains = [
  "Marches",
  "Fjords",
  "Basin",
  "Highlands",
  "Coast",
  "Wilds",
  "Straits",
  "Expanse",
];
export function regionCount(stage) {
  if (stage < 10 || stage % 5) return 0;
  return stage === 10 ? 1 : 2;
}
export function realmName(stage, phase) {
  const earlierRegions = stage <= 10 ? 0 : 1 + 2 * Math.floor((stage - 11) / 5);
  const index = stage - 1 + earlierRegions + phase;
  const root = realms[(index * 7) % realms.length];
  const domain =
    domains[
      (index * 3 + Math.floor(index / realms.length) * 2) % domains.length
    ];
  const cycle = Math.floor(index / ((realms.length * domains.length) / 2));
  return root + " " + domain + (cycle ? " " + (cycle + 1) : "");
}
export function enemyCount(stage, phase, allied, regions = regionCount(stage)) {
  if (regions) return phase === regions ? 15 : 5 + phase * 2;
  return stage === 1 ? 1 : stage % 6 === 0 || (!allied && stage >= 4) ? 3 : 2;
}
export function generateWorld(g, opening) {
  if (g.stage === 1)
    return opening.map(([name, x, y, id]) => [name, x, y, id <= 2 ? id : 0]);
  const { stage, phase, enemies, cores } = g;
  let seed = (stage * 7159 + phase * 2473 + g.seed) >>> 0;
  const rand = g.race ? mapRandom(g, "layout") : () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const count = g.regions
    ? 16 + phase * 4 + (phase === g.regions ? 12 : 0)
    : 12 + ((stage * 3) % 7);
  const offset = rand() * Math.PI * 2;
  const lobes = 3 + ((stage + phase) % 5);
  const points = [];
  // A radial outline with bays, headlands and enough space around every capital.
  const radius = (a) =>
    0.88 +
    0.12 * Math.sin(lobes * a + offset) +
    0.075 * Math.cos(3 * a - offset) +
    0.04 * Math.sin(9 * a);
  const point = (a, r) => [
    Math.round(550 + 448 * r * Math.cos(a)),
    Math.round(325 + 242 * r * Math.sin(a)),
  ];
  g.outline = Array.from({ length: 80 }, (_, i) => {
    const a = (i * Math.PI) / 40;
    return point(a, radius(a) + 0.11 + rand() * 0.07);
  });
  const center = [550, 325];
  points.push(center);
  const candidates = Array.from({ length: 650 }, () => {
    const a = rand() * 2 * Math.PI;
    return point(a, Math.sqrt(rand()) * (radius(a) - 0.08));
  });
  while (points.length < count) {
    let best = -1,
      choice;
    for (const p of candidates) {
      let min = Infinity;
      for (const q of points)
        min = Math.min(min, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2);
      if (min > best) {
        best = min;
        choice = p;
      }
    }
    points.push(choice);
  }
  // Walk the full name pool before reusing a country name in this run.
  const reserved = new Set(opening.map(([name]) => name));
  const nextName = () => {
    let name;
    do {
      const index =
        (g.seed + 137 * g.nameCursor++) % (roots.length * endings.length);
      name =
        roots[index % roots.length] + endings[Math.floor(index / roots.length)];
    } while (reserved.has(name));
    return name;
  };
  // The farthest-spaced sites become rival capitals. A previous region anchors the center.
  const home = cores.length ? 0 : 1 + Math.floor(rand() * 3);
  let rival = 2;
  return points.map(([x, y], i) => {
    const core = cores.at(-1 - i);
    const owner =
      core || i === home ? 1 : i !== 0 && rival <= enemies + 1 ? rival++ : 0;
    return [core?.name ?? nextName(), x, y, owner, core];
  });
}

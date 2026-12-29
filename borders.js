function region(c, lands) {
  let poly = [
    [-50, -50],
    [1150, -50],
    [1150, 720],
    [-50, 720],
  ];
  for (const b of lands) {
    if (b === c) continue;
    const side = ([x, y]) =>
      (x - (c.x + b.x) / 2) * (b.x - c.x) + (y - (c.y + b.y) / 2) * (b.y - c.y);
    const out = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length],
        s = side(p),
        t = side(q);
      if (s <= 0) out.push(p);
      if (s <= 0 !== t <= 0)
        out.push(p.map((v, k) => v + ((q[k] - v) * s) / (s - t)));
    });
    poly = out;
  }
  return poly;
}

// A shared edge connects two countries. A single shared vertex does not.
export function connectBorders(lands) {
  const edges = new Map();
  for (const c of lands) {
    c.polygon = region(c, lands);
    c.neighbors = new Map();
    c.polygon.forEach(([x, y], i) => {
      const [a, b] = c.polygon[(i + 1) % c.polygon.length];
      if (Math.hypot(x - a, y - b) < 0.001) return;
      const key = [x + a, y + b].map((v) => v.toFixed(5)).join(",");
      const other = edges.get(key);
      if (other) {
        c.neighbors.set(i, other.country);
        other.country.neighbors.set(other.index, c);
      } else edges.set(key, { country: c, index: i });
    });
  }
}

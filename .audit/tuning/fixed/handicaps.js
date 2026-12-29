export const rules = {
  support: [
    "Territorial advantage",
    "Each country you own bordering the target adds 10% attack strength. Rivals get the same bonus.",
  ],
  supply: [
    "Supply lines",
    "Attacks lose 15% of their troops for each extra border beyond your nearest country, up to 75%. Reinforcements travel safely.",
  ],
  armor: [
    "Capital armor",
    "Starting capitals have +100% defense. Each bordering country held by an enemy removes 25 percentage points.",
  ],
  shield: [
    "Opening protection",
    "Capitals are protected for 20 seconds. Early attacks wait at the gates until the shield drops.",
  ],
  boss: [
    "Boss capital",
    "The crowned Crimson capital has +50% defense and summons 20 reserves on the first attack. Capture it to break the fortress.",
  ],
  siege: [
    "Siege",
    "Attacks wait three seconds at a capital before combat. Reinforcements can enter immediately.",
  ],
  stand: [
    "Last stand",
    "An enemy holding just one country recruits twice as fast there. This includes the opening of the battle.",
  ],
};
export function mapRule(stage) {
  if (stage % 5 === 0) return "boss";
  const rotation = ["support", "supply", "armor", "shield", "siege", "stand"];
  return rotation[(stage - 1 - Math.floor(stage / 5)) % rotation.length];
}
export const capital = (c) => !!c.capital && c.owner === c.capital;
export const boss = (g, c) =>
  g.rule === "boss" && capital(c) && c.capital === 2;
export function capitalDelay(g, c, arrival = g.time) {
  if (!capital(c)) return 0;
  if (g.rule === "shield") return Math.max(0, 20 - arrival);
  return g.rule === "siege" ? 3 : 0;
}
export function attackPercent(g, id, target) {
  if (g.rule === "support") {
    let power = 100;
    for (const c of target.neighbors.values()) if (c.owner === id) power += 10;
    return power;
  }
  if (g.rule !== "supply") return 100;
  // Search outward from the target for the closest friendly border.
  const seen = new Set([target]);
  let layer = [target];
  for (let power = 100; power > 25; power -= 15) {
    const next = [];
    for (const c of layer)
      for (const neighbor of c.neighbors.values()) {
        if (neighbor.owner === id) return power;
        if (!seen.has(neighbor)) {
          seen.add(neighbor);
          next.push(neighbor);
        }
      }
    layer = next;
  }
  return 25;
}
export function lastStand(g, c) {
  return (
    g.rule === "stand" &&
    c.owner > 1 &&
    !g.lands.some((other) => other !== c && other.owner === c.owner)
  );
}

export const commandPurchases = {
  smart: {
    name: "Smart selection",
    prices: [75],
    requires: "command",
    detail:
      "Double-click a blue country to select it and its friendly neighbors.",
  },
  groups: {
    name: "Control groups",
    prices: [150],
    requires: "command",
    detail:
      "Save a selection with Ctrl + 1–9. Press the number to recall it on this map.",
  },
  sync: {
    name: "Synchronized assault",
    prices: [250],
    requires: "command",
    detail:
      "Delay shorter marches to strike together. Changing speed or defenses can affect arrival.",
  },
  repeat: {
    name: "Continuous orders",
    prices: [200],
    detail:
      "Repeat an order every 5 seconds using the same share of new troops. Stops on capture.",
  },
  planning: {
    name: "Attack planning",
    prices: [100],
    detail:
      "Preview troop totals, estimated defense and arrival times before sending.",
  },
  tactics: {
    name: "Tactical pause",
    prices: [175],
    detail: "Pause to queue orders. Resume to launch them together.",
  },
  regional: {
    name: "Regional selection",
    prices: [200],
    requires: "command",
    detail: "Select all your border countries or your entire interior.",
  },
  war: {
    name: "War room",
    prices: [150],
    detail:
      "Overlay recruitment rates and highlight vulnerable borders on the map.",
  },
  mobilize: {
    name: "Mobilization",
    prices: [225],
    detail:
      "Click a friendly destination to call troops from every interior country at your current percentage.",
  },
  intel: {
    name: "Battle intelligence",
    prices: [125],
    detail:
      "Flag countries likely to fall after incoming armies arrive, including nearby reinforcements.",
  },
  presets: {
    name: "Deployment presets",
    prices: [50],
    detail:
      "Save the current percentage to any of the four deployment buttons.",
  },
};

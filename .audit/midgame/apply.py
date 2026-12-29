from pathlib import Path
p=Path('game.js')
s=p.read_text()
s=s.replace('export function march(g, id, destination) {','''export const trainingPerks = {
  army: "reserve",
  speed: "march",
  reinforcement: "reinforcement",
  recruitment: "muster",
  industry: "industry",
  defense: "frontline",
};

export function trainingShare(g, key) {
  const perk = trainingPerks[key];
  if (g.stage < 10 || !perk) return 1;
  return 1 - 0.75 * g.factions[1].build[perk] / limits[perk];
}

export function startingArmyBonus(g, rank) {
  return Math.ceil(startingTroopsPerRank * rank * trainingShare(g, "army"));
}

export function march(g, id, destination) {''').replace('g.progress.ranks.speed * 2 +','g.progress.ranks.speed * 2 * trainingShare(g, "speed") +').replace('7 * g.progress.ranks.reinforcement : 0','7 * g.progress.ranks.reinforcement * trainingShare(g, "reinforcement") : 0').replace('3 * g.progress.ranks.recruitment +','3 * g.progress.ranks.recruitment * trainingShare(g, "recruitment") +').replace('3 * g.progress.ranks.industry : 0','3 * g.progress.ranks.industry * trainingShare(g, "industry") : 0').replace('g.home.n += startingTroopsPerRank * g.progress.ranks.army;', 'g.home.n += startingArmyBonus(g, g.progress.ranks.army);').replace('  return bonus + (c.owner === 1 ? g.progress.ranks.defense : 0);','''  if (c.owner === 1) {
    const share = hostile ? trainingShare(g, "defense") : 1;
    bonus += Math.ceil(g.progress.ranks.defense * share);
  }
  return bonus;''')
p.write_text(s)
p=Path('ui.js')
s=p.read_text().replace('previewRanks, startingTroopsPerRank','previewRanks').replace('  createMap10Campaign,','  createMap10Campaign,\n  startingArmyBonus,').replace('practice.home.n += startingTroopsPerRank * progress.ranks.army;','practice.home.n += startingArmyBonus(practice, progress.ranks.army);').replace('const delta = startingTroopsPerRank * (progress.ranks.army - startRank);','const delta =\n          startingArmyBonus(game, progress.ranks.army) -\n          startingArmyBonus(game, startRank);')
p.write_text(s)
p=Path('store.js')
s='import { perks, trainingPerks, trainingShare } from "./game.js";\n'+p.read_text()
s=s.replace('        const price = prices[rank];','''        const perk = trainingPerks[key];
        const overlap = perk
          ? `<em>From map 10, ${perks[perk][0]} reduces this bonus${key === "defense" ? " on hostile borders" : ""}. ${Math.round(100 * trainingShare(game, key))}% retained now.</em>`
          : "";
        const price = prices[rank];''').replace('class="store-detail">${detail}','class="store-detail">${detail}${overlap}')
p.write_text(s)
p=Path('gameplay.md')
s=p.read_text().replace('### Military\n','''### Military

From map 10 onward, overlapping training gives a smaller bonus as you rank up its matching campaign perk. At half perk rank you keep 62.5% of the training bonus. At maximum rank you keep 25%. The perk itself stays at full strength. The shop shows the share retained. Opening troops and defense percentage points round up after applying the share.

| Training | Matching perk |
| --- | --- |
| Starting army | Vanguard |
| Marching speed | Forced march |
| Rapid reinforcement | Reinforcement |
| Recruitment | Recruiters |
| Industrialization | Foundries |
| Fortifications | Hold the line, only along hostile borders |

For example, five Starting army ranks add 10 troops through map 9. On map 10 with maximum Vanguard they add 3. Starting a new campaign restores the full opening bonus. Commands, logistics, XP, cooldowns, Fortune and coins are unaffected.
''')
p.write_text(s)

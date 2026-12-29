# Strategy of War playtest brief

Build a playable prototype that lets Rick compare 30 new evolutions before deciding which to ship. Make the next campaign exciting even after a loss. Give players reasons to change their opening move, save troops for a contested prize, and time several attacks together. Preserve current campaigns, controls, purchases, officers and existing evolutions. Leave everything in [the icebox](icebox.md) for later.

The numbers, third event and tie rules below are proposed playtest defaults. Keep them easy to tune. Show two compact visual alternatives for the new reward reveal and hero markers before substantial UI changes where practical.

## First playable milestone — try any evolution immediately

Extend Debug → Test upgrades. List all 30 candidates with search, effect, recipe, achievement, eligibility and active state. Clicking a candidate immediately applies its real effect in the current test battle, even while locked and without adding prerequisite perks. Allow combinations, removal, reset and replay from the same starting state. Show the most recent trigger and actual outcome, such as “Field Hospital saved 8 troops.” Provide test setups for effects requiring a hero, combo or event. Keep existing test rolls intact.

Separate “grant now” from “include in test reward pool.” Let Rick shortlist candidates, test that pool in a fresh sandbox campaign and copy the selected names. Keep all candidates out of normal play until selected for release. Exercise the complete achievement and reward flow in the sandbox using an isolated profile. Never write test rewards, coins, achievements or battle state into real saves. Resetting should restore the baseline even after instant effects.

## Free discovery and future choices

Each row below is one new evolution. The achievement unlocks the recipe permanently for future runs. During a later campaign, owning at least one rank of each ingredient makes the unlocked evolution eligible for a level-up choice. Picking it activates it for the rest of that campaign. Keep the three existing automatic evolutions working as they do now. Show the difference in the XP panel. Use “Rally perk” for the capture perk, distinct from the timed Rally ability.

Record qualifying feats once, even on a losing run. At the end of a run, before restart, show each new card with the feat, effect, ingredients and “Available in future runs.” Show a short preview at map victory if the run continues. Allow skipping and revisiting discoveries from the commander screen. No coin cost, store gate, forced pick or permanent combat bonus. Keep old saves valid. Reloading must neither lose a discovery nor award it twice.

When eligible, offer at most one new evolution alongside two ordinary choices, with a guaranteed opportunity on the next level after first qualifying. Rotate competing recipes fairly. No duplicate active evolutions. Keep ordinary rank odds intact. Each feat below counts within one map unless specified. Count real combat only, exclude automatic surrender, event targets and generated copies from triggering further rewards. Round fractional troop grants down. Cap losses at troops actually present.

### 30 candidates

| # | Evolution | Ingredients | Achievement | Effect to test |
|---|---|---|---|---|
| 01 | Second Wind | Bloodlust + Reinforcement | Win a defense with 5 or fewer left | After a successful defense, return 25% of friendly losses there after 3s if still owned. |
| 02 | Turncoats | Bloodlust + Rally perk | Capture 3 enemy countries | Send 20% of defeated defenders to your weakest border, capped at 12 per capture. |
| 03 | Siege Engineers | Forced march + Fortress | Take an enemy capital | A march lasting at least 5s ignores half the target’s positive defense bonus. |
| 04 | Blitz | Forced march + Momentum | Capture 3 countries in 8s | At combo 3, double outgoing march speed for 5s, once per chain. |
| 05 | Pincer | Forced march + Hold the line | Hit one target from 2 sources within 2s | The second distinct source gains 25% attack, once per target per 8s. |
| 06 | Breakthrough | Momentum + Rally perk | Capture 2 neighboring enemy countries in 6s | The next attack from a freshly taken country within 5s leaves 6 bonus defenders behind. |
| 07 | Field Hospital | Fortress + Reinforcement | Reinforce 3 threatened countries | A fortified country recovers 20% of friendly troops lost in nearby march collisions, up to 10 every 5s. |
| 08 | Iron Curtain | Fortress + Hold the line | Hold 3 border countries for 30s | Before a lethal hit, one adjacent fortified ally sends up to 10 surplus troops instantly, keeping 10. Cooldown 15s. |
| 09 | Redoubt | Fortress + Vanguard | Survive a capital attack | First lethal hit on your capital per map summons 25 defenders before resolution. |
| 10 | Entrenchment | Fortress + Rally perk | Hold a captured star for 30s | A first capture starts halfway through the Fortress timer. |
| 11 | Countermarch | Reinforcement + Momentum | Retake a loss within 10s | For 8s after losing land, marches to retake it travel at triple speed. |
| 12 | Lifeline | Reinforcement + Vanguard | Save a country with reinforcements arriving within 3s before impact | The first reinforcement into a threatened country adds 8 troops, once per country per map. |
| 13 | Relief Column | Reinforcement + Recruiters | Send 60 troops to allies | Every third recruitment pulse directs its bonus recruits to the most threatened friendly country if one exists. |
| 14 | Evacuation | Scorched Earth + Vanguard | Lose a star and still win | On losing a star, recover up to 15 actual defender casualties at your nearest remaining country. |
| 15 | Firebreak | Scorched Earth + Hold the line | Repel 3 attacks | Enemies departing a country you scorched move at half speed for their first 3s. |
| 16 | Ambush | Scorched Earth + Forced march | Recapture 2 different countries | Attacking your own scorched land removes up to 8 defenders before combat, once per loss. |
| 17 | Partisans | Scorched Earth + Empire | Win after losing 3 countries | When a scorch expires under enemy control, 5 troops desert to your nearest country, leaving at least 1 behind. |
| 18 | War Bonds | Foundries + Empire | Own 3 stars at once | Each collected map coin gives 4 troops to each owned star, up to 3 stars. |
| 19 | Arsenal | Foundries + Vanguard | Send 50 troops in one order from a star | Each star stores 1 charge per 10s, max 3. Its next attack spends them for 5 extra troops each. |
| 20 | Caravan | Foundries + Reinforcement | Reinforce 2 different stars | Every 12s each safe star sends 5 real surplus troops to the weakest border, retaining 15. |
| 21 | Golden Age | Foundries + Momentum | Capture 2 stars within 20s | Taking a new star doubles star recruitment for 8s. Refresh duration only. |
| 22 | Conscription | Recruiters + Empire | Own 8 countries | Every fourth recruitment pulse grants 1 extra troop per owned country, distributed among the 3 weakest. |
| 23 | Militia | Recruiters + Hold the line | Defend 2 countries below 10 troops | Recruitment pulses add 3 extra troops to border garrisons below 10. |
| 24 | Expedition | Vanguard + Forced march | Capture a country in the opening 10s | The first 2 attacks each map leave a free 8-troop reserve at their source. |
| 25 | Standard Bearer | Vanguard + Rally perk | Capture a star before any other country | Each newly claimed star grants its first departing hero an escort of 10 troops. |
| 26 | Mage Ward | Fortress + Foundries | Defeat a Mage with an Archer | A fortified star cancels the opposing hero’s matchup advantage while defending. |
| 27 | Extraction | Reinforcement + Rally perk | Capture an enemy hero | Once per map, rescue one stationed hero from a falling castle to your nearest surviving castle. |
| 28 | Duelist | Bloodlust + Vanguard | Win 3 favorable hero matchups | Winning a favorable matchup restores up to 10 troops lost in that fight to the victorious army. |
| 29 | Spoils of Battle | Bloodlust + Empire | Win a world event | After an event, return 20% of your own event casualties to your capital or strongest surviving country, capped at 30. |
| 30 | Last Push | Momentum + Hold the line | Reach a 5-capture combo | At combo 5, reset the timed Rally ability if learned, once per chain. |

For time-based recipes, use simulation time. Give credit for qualifying actions even if several occur in one tick. Resolve equal-distance targets consistently. Avoid circular prerequisites. Make each effect observable separately from its ingredients.

## Star castles and enemy personalities

Every gold-star castle starts with one visible hero, or two on clearly marked double-star castles. Show the types before the first capture. The first conqueror recruits the residents once. Subsequent captures transfer only heroes physically present. An empty castle stays empty. Give AI factions the same rights and risks.

The first attack ordered from a castle with heroes automatically sends one with the army. Show which one before launch and let the player choose when several are present. Leave the others guarding. A hero travels with one actual march, never a queued or cancelled order. Keep the icon visible at rest and in transit for all factions, with owner color, distinct silhouettes and a readable count in crowded stacks. Explain matchups on tap or hover. No hidden teleporting.

- Mage beats heavy Soldier, Soldier beats Archer, Archer beats Mage.
- Give the favored side 20% effective strength for that fight. Same type is even. A lone hero facing ordinary troops adds 10%. Use one lead per side, no stacking. Show the predicted modifier in attack planning.
- A victorious attacker stays at the destination and takes control of stationed defenders. A failed assault hands its hero to the castle holder. If a march is destroyed en route, return its hero to the nearest surviving friendly castle or retire it if eliminated. A change of ownership at the source never recalls a marching hero. Preserve identity through saves and handoffs.

Make the rival’s behavior readable. A Raider hunts exposed heroes, a Warden keeps a counter at threatened stars, and a Tactician sends favorable matchups or waits for the defender to leave. Show the rival’s tendency in the commander panel. Keep ordinary strategic objectives viable. No persistent grudges yet.

## A truce every third map

Trigger one randomly selected event on maps 3, 6, 9 and so on, once per numbered map across regional phases. Aim for 20s after play begins, or before an earlier decisive finish while opponents still exist. Avoid immediate repeats. Keep ordinary timed incidents separate. Give a brief visual alarm with optional sound respecting mute, center the view and explain the prize, scoring and cost before accepting orders.

During the truce freeze ordinary marches, recruitment, raids, hero movement, queued and automatic orders, combo windows, cooldowns and map victory timers including Hill and Survival. Block normal attacks for every faction and clearly dim unavailable targets. Preserve the battlefield underneath a temporary central event site, even when the center is water or occupied. Only event orders can reach it. It cannot become ordinary territory. Allow players to abstain or commit real troops in batches from chosen garrisons, leaving at least one per source. Preview remaining defenses, likely losses, current leader and time left. AI spends from its own garrisons and can decline a losing bid.

1. **The Devourer** — A shared boss with health scaled to combined available troops. Each committed troop deals 1 damage and dies. Every 8s the boss destroys up to 5 more troops from each participating faction’s largest garrison, leaving 1. Show this risk before entry. Highest actual damage wins only if the boss dies within 35s. Ignore overkill and refund excess. A failed hunt still costs troops.
2. **Crownwatch** — For 40s contest the central keep with troops. Resolve attacks against the event garrison only. Count cumulative seconds in control across all occupations. Holding 12s and later 10s beats a single 18s hold. The last occupant has no special privilege. Return surviving troops at the end.
3. **The Toll Gate** — Proposed third variant. A monster opens three 10s gates with visible troop costs. Each round, factions secretly pledge troops. If the combined pledge meets the cost, the largest contributor wins a seal. Spend committed troops even on a failed round. Reveal all bids after each round. Most seals wins, with total successful contributions breaking ties. This tests whether to conserve troops for a later round.

For unresolved first-place ties, split no prize and show a draw. Zero participation earns nothing. Award the winning faction one immediate legendary upgrade retained through the current campaign, including AI winners while they remain in play. Show the exact prize before commitment and give a useful alternative if capped. Keep the permanent achievement unlock separate. For example, spending 24 of 40 troops can win the legendary while leaving only 16 to face an incoming 20. Make that tradeoff visible before confirmation.

Show scores, losses, reward and winner, then restore the camera and resume suspended play exactly once. Save and resume mid-event without duplicate deductions, rewards or alarms. Add debug controls to force each event and set up a close contest. Fold unique monster encounters into this system. Preserve existing fifth-map boss capitals.

## Conquest combos

Count first-time captures of enemy or defended neutral countries within 8 simulation seconds of the last qualifying capture. Show a shrinking timer and chain count near the action. At 3 grant 5 troops to the newly taken country. At 5 grant a further 10 there. Award each threshold once per chain. Keep counting for a personal best. Expiry or a map change ends the chain. Pauses and truces freeze it. Exclude recapture farming, surrender sweeps and event sites. Keep the existing Momentum streak independent. Show the best chain on the results screen.

## Proof of play

- Run npm test and report the actual results. Add deterministic behavior checks for each candidate with a qualifying and nonqualifying case. Verify a locked candidate can be granted alone, removed and combined in Debug, with real saved progress unchanged after reload.
- Demonstrate a loss that reveals a free unlock, a restart with the recipe eligible after gaining its ingredients, and a later pick activating it. Verify no coin deduction, duplicate award or accidental unlock on an old save.
- Show a hero leaving a star, the empty source changing hands, a counter matchup and a subsequent capture transferring the hero exactly once. Demonstrate distinct rival choices on the same board.
- Force all three events. Show abstention, a failed hunt, a successful AI bid, cumulative control, a draw, mid-event reload and restoration of a pending attack and objective timer. Check maps 3, 6 and a multi-region map. Verify one award per event and no duplicate on reload.
- Demonstrate a 5-chain, expiry, a truce interruption and excluded surrender captures. Show real play evidence for the debug menu, reward reveal, moving hero and truce. Report any unverified behavior and which tuning choices still need playtesting.

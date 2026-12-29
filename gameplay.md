# Strategy of War gameplay guide

Start a **New campaign** for the full progression, or choose **Debug playtests** on the title screen to try a specific fight. With the local server running, open the [game](http://127.0.0.1:8080/), [playtest menu](http://127.0.0.1:8080/#debug) or [Devourer fight](http://127.0.0.1:8080/#devourer) directly.

- [Campaign modes and map schedule](#campaign-modes-and-map-schedule)
- [Map rules](#map-rules)
- [World events and legendary prizes](#world-events-and-legendary-prizes)
- [Incidents and field encounters](#incidents-and-field-encounters)
- [Combat, heroes and rivals](#combat-heroes-and-rivals)
- [Commanders and abilities](#commanders-and-abilities)
- [Campaign rewards and evolutions](#campaign-rewards-and-evolutions)
- [Permanent upgrades](#permanent-upgrades)
- [Debug scenarios](#debug-scenarios)
- [All 30 experimental evolutions](#all-30-experimental-evolutions)

## Campaign modes and map schedule

A campaign is a sequence of numbered maps. Each map combines an objective, a map rule and a set of rivals. Incidents and world events can happen during the same battle. Map 1 has a fixed layout. Later maps use generated terrain and country placements. There is no fixed final map.

| Objective | How to win | What can go wrong |
| --- | --- | --- |
| Conquest | Eliminate every enemy country and marching army. Remaining neutrals surrender and give first-capture XP. | Losing every country and every army ends the run. A surviving enemy march can take land back. |
| King of the Hill | Hold the central beacon for 60 uninterrupted seconds. | A change of owner restarts the timer. A rival that completes the hold wins. |
| Survival | Keep the marked home capital for 90 seconds. Waves target it at 1, 16, 31, 46, 61 and 76 seconds. | Losing the capital ends the run immediately. The first wave has 20 plus 2 troops per map number, capped at 110. Each later wave adds 11. |

After eliminating every rival and hostile march, claim the beacon to finish Hill immediately. In Survival, if fewer than six waves have launched, one final wave marches from the far edge. Repel it or last until 90s. Select the objective warning to locate the endangered capital or beacon.

### First 15 maps

The rival count lists starting opponents in each phase. **Allied** means the rivals cooperate against you. **Event** means one of the three world events can occur, once across the entire numbered map.

| Map | Objective | Rule | Rivals | Allied | Event |
| --- | --- | --- | --- | --- | --- |
| 1 | Conquest | Territorial advantage | 1 | No | No |
| 2 | Conquest | Supply lines | 2 | No | No |
| 3 | King of the Hill | Capital armor | 2 | No | Yes |
| 4 | Survival | Opening protection | 3 | No | No |
| 5 | Conquest | Boss capital | 2 | Yes | No |
| 6 | Conquest | Siege | 3 | Yes | Yes |
| 7 | King of the Hill | Last stand | 2 | Yes | No |
| 8 | Conquest | Territorial advantage | 3 | No | No |
| 9 | Survival | Supply lines | 2 | Yes | Yes |
| 10 | Conquest | Boss capital | 5 → 15 | No | No |
| 11 | Conquest | Capital armor | 2 | Yes | No |
| 12 | King of the Hill | Opening protection | 3 | Yes | Yes |
| 13 | Conquest | Siege | 2 | Yes | No |
| 14 | Survival | Last stand | 3 | No | No |
| 15 | Conquest | Boss capital | 5 → 7 → 15 | No | Yes |

### Later maps and regional wars

- After map 3, numbers ending in 2 or 7 use King of the Hill, 4 or 9 use Survival, and the rest use Conquest.
- On ordinary maps, rivals ally on odd maps from 5 onward and on multiples of 6. Other battles are free-for-alls. Regional maps always use independent rivals.
- **Map 10** has one region followed by the world battle. **Maps 15, 20, 25 and every fifth map thereafter** have two regions followed by the world battle. Each phase must be won to advance. After the crowned capital falls, the last one or two hostile countries surrender when you hold at least 65% of the board and four times their stationed troops, with no hostile marches left. Older saved wars keep their original phase count.
- Select **World** to inspect the surrounding war. Faded lands fight in the background and can launch raids. Clearing the region opens that battlefield. Your conquered region becomes a core with 40 troops plus a quarter of the surviving non-core garrison total, capped at 140. Previous cores carry up to 140 each. Stationed heroes move into their corresponding cores.
- Map 15 demonstrates how the rules overlap. It has a Boss capital, three battle phases and one world event. The event could be the Devourer, Crownwatch or the Toll Gate.

## Map rules

Each map has one handicap. Select its gold title for details. Every fifth map uses Boss capital. Other maps cycle through the remaining six rules in the order below. Capital-specific defenses apply while the original owner holds the capital.

| Rule | Effect |
| --- | --- |
| Territorial advantage | Each country you own bordering the target adds 10% attack strength. Rivals get the same bonus. |
| Supply lines | Attacks lose 15% of their troops for each extra border beyond your nearest country, up to 75%. Reinforcements travel safely. |
| Capital armor | Starting capitals have +100% defense. Each bordering country held by an enemy removes 25 percentage points. |
| Opening protection | Capitals are protected for 20 seconds. Early attacks wait at the gates until the shield drops. |
| Siege | Attacks wait three seconds at a capital before combat. Reinforcements can enter immediately. |
| Last stand | An enemy holding just one country recruits twice as fast there. This includes the opening of the battle. |
| Boss capital | The crowned Crimson capital has +50% defense and summons 20 reserves on the first attack. Capture it to break the fortress. |

## World events and legendary prizes

On maps 3, 6, 9 and every third map thereafter, a truce normally starts at 9 seconds. An imminent decisive attack can trigger it earlier. The game randomly picks an event and avoids repeating the previous one.

Normal combat, objective timers and abilities pause. A stronghold rises in the central clearing. Set the deployment percentage and drag from a blue castle to the stronghold. You can send multiple orders, keeping at least one defender at each source. Ordinary enemy targets are unavailable during the truce. Send nothing to abstain.

| Event | Duration | Winning condition | Prize |
| --- | --- | --- | --- |
| The Devourer | 35s | Kill the boss and deal the most actual damage. | Legendary chest |
| Crownwatch | 40s | Accumulate the most time holding the keep. | Rally perk IV, +12 troops on each first capture |
| The Toll Gate | 30s | Win the most seals across three gates. | Recruiters IV, +4 troops per country every 4s |

A winner needs a positive score. An unresolved first-place tie awards nothing. Rival winners use their upgrades immediately. Troops spent during the event are missing when ordinary combat resumes. On Survival, check incoming waves before committing your capital. Rivals budget 80% of spare troops for the Devourer, 76% for the keep and 66–74% for gates. They open the hunt in force, reinforce a thin guard and may concentrate bids on two gates.

### The Devourer

1. The boss starts with 49% of the combined spare garrisons, rounded up to at least 1 HP. Each owned country keeps one defender out of this calculation.
2. Armies march to the boss, stop at its flanks and exchange blows. The first hit lands on arrival. Every 0.75s a squad deals 10% of its remaining strength rounded up, capped by remaining HP. Each point of damage costs one troop. Reinforcements from the same castle join its squad.
3. At 8, 16, 24 and 32 seconds the boss takes up to five additional troops from the largest garrison of each faction that has dealt damage. It leaves one defender. These losses earn no damage credit.
4. The top bar divides damage dealt among factions. The leader needs the largest individual share, even if that is below 50%. The final blow grants no bonus. For example, 40% beats two rivals at 35% and 25%.
5. When HP reaches zero, surviving and en-route troops return. If time expires first, casualties stand and nobody gets a chest.

**Chest draw.** The player chooses one of three distinct legendary upgrades worth four ranks each. The pool contains Recruiters, Vanguard, Hold the line and Rally perk. Foundries joins if the winner owns a gold star. A winning rival prefers recruitment or troop upgrades. Capped prizes drop out of the chest and timed tactics fill short pools. The draw is saved before opening and can only be claimed once.

### Crownwatch

During Crownwatch, all owned countries recruit at their normal rates. You and your rivals can send fresh troops throughout the event. The badge on the keep shows who holds it and how many guards remain.

The first arrival takes the empty keep. Friendly arrivals reinforce the guard. Hostile arrivals trade one for one with it. Equal forces leave the keep empty. Surviving attackers take control. Each faction keeps the time it earned across all occupations, so taking the keep at the last second may be too late. Surviving guards and unfinished marches return at the end.

### The Toll Gate

Orders are secret troop bids. Gates close at 10, 20 and 30 seconds. Their costs are 9%, 14% and 11% of starting spare troops, respectively, rounded up to at least one. All bids are spent, even when the combined bid falls short. A funded gate awards one seal to its unique highest bidder. Tied leaders earn no seal. Total troops paid into funded gates break ties in seal count.

## Incidents and field encounters

Starting on map 2, an incident occurs every 30 seconds of ordinary play if an eligible country exists. The cycle depends on map number, phase and elapsed time. The target excludes capitals, regional cores and the beacon.

| Encounter | Trigger and consequence |
| --- | --- |
| Eruption | The selected country keeps 66% of its troops rounded up. Recruitment stops for 6s. |
| Golden age | Recruitment doubles across the board for 10s. |
| Rebellion | An owned target turns neutral with 45% of its troops rounded down, at least eight. Its former owner loses their conquest streak. |
| Gold rush | If the rebellion target is neutral, it becomes a gold star with base production of three and gains eight defenders. |
| Field cache | March through a coin within 14s to earn 5, 10 or 15 coins. The first spawn attempt is at 5–10s, then every 18–30s. |
| Outer raid | While an outer battlefield exists, a raid can launch at 20s and every 30s thereafter. A rival active locally needs at least 32 troops at an outer source. It sends 40%, capped at 35, toward the nearest blue country. |
| Neutral surrender | Once enemy countries and marches are gone, friendly marches settle and remaining neutrals join you in sequence. This grants first-capture XP without a combat combo or capture coin. |

## Combat, heroes and rivals

- **Orders.** You command blue. Set a percentage and drag from a blue country to attack a neutral or rival, or reinforce a friendly country. Release over water or the source to cancel. Your first order starts the battle clock.
- **Recruitment.** Ordinary countries produce two troops per second, capitals and gold stars three, regional cores six. Neutrals produce nothing. Captured countries begin a fresh hold timer.
- **Border defense.** A blue country sharing a border with an enemy gains 10% defense. Neutral neighbors do not count. Gold shields show defense bonuses. One surviving attacker captures a country. A tie leaves the defender in control with zero troops.
- **March collisions.** Opposing armies can intercept each other en route. Without modifiers, troops cancel one for one. Friendly forces can reinforce before an attack resolves, including during a siege.
- **Conquest combos.** First captures of enemy countries or defended neutrals count. Keep each gap at eight seconds or less. Capture three adds five troops to the new garrison and capture five adds ten. Recaptures and empty neutrals do not count. The separate Momentum streak ends when you lose territory.

### Hero encounters

Gold stars start with a hero and have a 25% chance of starting with two different heroes. Tap a badge to change the lead. The gold lead accompanies the next attack. A lone hero gives +10% against an army without one. A favorable matchup gives +20% to the countering side. Matching types give neither side an advantage.

| Hero | Beats | Loses to |
| --- | --- | --- |
| Mage | Soldier | Archer |
| Soldier | Archer | Mage |
| Archer | Mage | Soldier |

A captured castle gives the victor its stationed heroes. A failed assault leaves the attacking hero with the defender. A hero whose army is wiped out on the road retreats to the nearest friendly castle if one exists. The sandbox adds hero escorts, counter protection, rescue and recovery through evolutions 25–28.

### Rival personalities

| Personality | Behavior to watch |
| --- | --- |
| Raider | Targets exposed heroes and commits larger forces. Favors Rally, march speed and recovery. |
| Warden | Prioritizes reinforcement, production and fortification. Keeps a counter at threatened stars. |
| Tactician | Favors speed, recruitment and recovery. Switches heroes to seek winning duels. |

Rivals have individual attack timing and commitment. From map 4 they can earn capture XP, reinforce threatened allies, coordinate attacks and switch to cheaper targets. They favor stars, the Survival capital and contested beacons. Starting troops and ranks depend on map and phase, independent of your build. Map 9 limits each rival to 11 starting ranks while you juggle waves, supply lines and the event. Rivals add four veteran ranks from map 10 and a fifth from map 25, subject to the 42-rank limit. The crowned boss gets 12 more troops and, from map 10, up to three extra ranks. Ordinary rival openings stay below 195 troops. From map 4 independent rivals pressure the largest territory holder once it owns at least three countries. Before an event, rivals commit at most 45% of a garrison per attack. Neutral garrisons start at 12–28 on maps 2–3, then gain one defender per map up to 24–40.

Faction colors identify sides independently of personality. Rival names are Crimson, Jade, Amber, Violet, Copper, Pearl, Rose, Moss, Indigo, Bronze, Orchid, Mint, Rust, Lemon, Slate, Coral.

## Commanders and abilities

Select your commander for the next run from the commander panel. Unlocks use the highest map cleared.

| Commander | Unlock | Opening effect |
| --- | --- | --- |
| Marshal | Available immediately | Standard army · Freeze and Rally unlock at levels 2 and 3. |
| Ranger | Clear map 1 | Start with Forced march and Reinforcement. +20% speed and another +25% on friendly marches. |
| Castellan | Clear map 3 | Start with Fortress and Vanguard (+16 troops). |
| Reaver | Clear map 5 | Start with two Bloodlust ranks. |
| Sovereign | Clear map 10 | Start with Empire and Foundries. +2% production per country and +1 troop/s at stars. |

- **Freeze** unlocks at level 2. Stop enemy marches for 4s. Base cooldown is 36s.
- **Rally** unlocks at level 3. Add 30 troops to your weakest country. Base cooldown is 32s. The passive Rally perk below is separate.

## Campaign rewards and evolutions

A first capture gives 10 base XP. Levels start at 10 XP and cost 10 more each time up to 120. Choose one of three cards per level. Skipping the animation preserves the draw.

| Rarity | Ranks | Before 80 XP per level | From 80 XP per level |
| --- | --- | --- | --- |
| Common | 1 | 50% | 20% |
| Rare | 2 | 30% | 40% |
| Epic | 3 | 15% | 30% |
| Legendary | 4 | 5% | 10% |

These odds precede Fortune. An Epic table roll has a one-in-four chance to become Legendary. The Devourer chest guarantees legendary choices.

### All campaign perks

The XP bar shows current and maximum ranks. All sources share these limits, including commanders and legendary awards. Older saves keep their level, XP and purchases. Excess ranks are trimmed on load. An untouched opening loses excess Vanguard troops. Armies already in battle stay in place.

Empire and Field drill add together. Permanent Recruitment and Industrialization add a separate share of each country’s base rate. Campaign perks and temporary doublers cannot multiply that share. Each excess rank on a new award gives 10 seconds of Field drill. When fewer than three eligible perks remain, timed tactics join the draw. **Field drill** adds 25 percentage points to the production multiplier, **Clear roads** adds 30% march speed and **Shield wall** adds 20% defense. Each rank lasts 10 seconds. Repeats extend duration. Timers pause during events and expire at the end of battle. Tactics drawn after victory start in the next phase or map.

| Perk | Effect at rank I | Maximum |
| --- | --- | --- |
| Bloodlust | Survivors recruit 10% of defeated troops | 5 · 50% before Berserker |
| Fortress | +10% defense after holding a country for 30s | 3 · +30% |
| Momentum | +5% speed per conquest until you lose a country | 3 · +15% per conquest, first four only |
| Empire | +2% production per country you control | 3 · +40% total |
| Scorched Earth | Halt recruitment for 5s in countries you lose | 3 · 15s |
| Reinforcement | +25% speed toward friendly countries | 3 · +75% |
| Forced march | +20% army speed | 4 · +80% |
| Recruiters | +1 troop per country every 4 seconds | 6 · +1.5/s |
| Rally perk | +3 troops on each first capture | 4 · +12 |
| Hold the line | +8% defense along enemy borders | 5 · +40% |
| Foundries | +1 troop per second in gold-star countries | 3 · +3/s |
| Vanguard | +16 troops now and at each map start | 4 · +64 |

### Automatic evolutions

Both ingredients activate these effects automatically in regular campaigns. Select the XP bar to inspect your build.

| Evolution | Ingredients | Effect |
| --- | --- | --- |
| Berserker | Bloodlust + Momentum | Up to four conquests add 5% speed and 5% recovery each until you lose land. Combined recovery caps at 60%. |
| Citadel | Fortress + Empire | One or more fortified neighbors supply one extra soldier per second. |
| Phoenix | Scorched Earth + Reinforcement | The first evacuation per country sends 12 troops to its weakest friendly neighbor. |

## Permanent upgrades

Win to carry your campaign build forward. Defeat ends the run. The main menu shows the highest map you reached and the in-game time it took to get there. Reach the same map faster to beat your time. Practice and debug runs don’t count. Coins, permanent purchases, best map and unlocked commanders survive. Your campaign saves automatically in this browser. After a reload, choose **Continue campaign** on the main menu. Clearing site data removes both your campaign and permanent progress.

| Coin source | Base reward |
| --- | --- |
| First capture in play | 1 |
| Rival eliminated | 10 |
| Field cache | 5, 10 or 15 |
| Entire numbered map cleared | 20 plus 4 per prior map |
| First clear beyond your record | +40 |
| Boss capital map cleared | +40 |
| Hill or Survival map cleared | +12 |

Buy permanent upgrades only through **Upgrades** on the main menu. Use **Save and exit** to get there during a campaign. Prices below are coins per successive rank. **Refund military** returns the coins spent on military training and resets those ranks.

### Command

| Upgrade | Cost | Requires | Effect |
| --- | --- | --- | --- |
| Coordinated orders | 50 | — | Click blue countries to select them, then click a target to attack. Drag from the group to reinforce. Escape clears. |
| Box selection | 75 | Coordinated orders | Hold Shift and drag a box around friendly countries to select them. |
| Smart selection | 75 | Coordinated orders | Double-click a blue country to select it and its friendly neighbors. |
| Control groups | 150 | Coordinated orders | Save a selection with Ctrl + 1–9. Press the number to recall it on this map. |
| Synchronized assault | 150 | Coordinated orders | Delay shorter marches to strike together. Changing speed or defenses can affect arrival. |
| Continuous orders | 200 | — | Repeat an order every 5 seconds using the same share of new troops. Stops on capture. |
| Attack planning | 50 | — | Preview troop totals, estimated defense and arrival times before sending. |
| Tactical pause | 175 | — | Pause to queue orders. Resume to launch them together. |
| Regional selection | 200 | Coordinated orders | Select all your border countries or your entire interior. |
| War room | 150 | — | Overlay recruitment rates and highlight vulnerable borders on the map. |
| Mobilization | 225 | — | Click a friendly destination to call troops from every interior country at your current percentage. |
| Battle intelligence | 75 | — | Flag countries likely to fall after incoming armies arrive, including nearby reinforcements. |
| Deployment presets | 50 | — | Save the current percentage to any of the four deployment buttons. |

### Logistics

| Upgrade | Cost | Requires | Effect |
| --- | --- | --- | --- |
| Quartermaster | 90 | — | Every 5s, safe interior countries send a share of troops above 15 to the front. Set to zero to stop. |
| Priority orders | 100 | Quartermaster | Use Pin on the map and click a friendly country to direct all automatic reinforcements there. |
| Reserve doctrine | 100 | Quartermaster | Set the minimum garrison held back by automatic orders. |
| Intelligence network | 125 | Quartermaster | Direct spare troops toward incoming attacks before quiet borders. |
| Balanced distribution | 225 | Quartermaster | Supply the weakest front first, counting troops already on the way. |
| Protected territory | 90 | Quartermaster | Exclude chosen countries from automatic withdrawals. |
| Regional command | 400 | Quartermaster | Assign countries to three regions with independent dispatch rates. |
| Emergency mobilization | 275 | Quartermaster | Send the entire surplus when defenders would be overrun. Overrides pins and routes. |
| Field doctrines | 300 | Quartermaster | Choose balanced, defensive, aggressive, industrial or objective priorities. |
| Rally point | 180 | Quartermaster | Collect fresh recruits at a friendly country while keeping existing garrisons. |
| Supply routes | 160 | Quartermaster | Link friendly countries into supply chains. Each stop forwards surplus every five seconds. |
| Frontline advance | 250 | Supply routes | Extend a supply line when its endpoint captures a country. Pinned targets advance too. |
| Standing orders | 150 | Quartermaster | Tell each country to hold, accumulate reinforcements, or reinforce the front. |
| Strategic reserves | 240 | Quartermaster | Build a reserve at one country that releases surplus only when allies are attacked. |

### Military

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

| Upgrade | Cost | Requires | Effect |
| --- | --- | --- | --- |
| Recruitment | 20 / 40 / 60 / 80 / 100 | — | +3% of base troop production per rank. |
| Marching speed | 20 / 40 / 60 / 80 / 100 | — | +2% army speed per rank. |
| Starting army | 20 / 40 / 60 / 80 / 100 | — | +2 troops in your starting country per rank. |
| Fortifications | 20 / 40 / 60 / 80 / 100 | — | +1% defense in every country per rank. |
| Rapid reinforcement | 20 / 40 / 60 / 80 / 100 | — | +7% speed on friendly marches per rank. |
| Military academies | 20 / 40 / 60 | — | +5% capture XP per rank. Fractions carry over. |
| Industrialization | 20 / 40 / 60 / 80 / 100 | — | +3% of base production in gold-star countries per rank. |
| Preparedness | 20 / 40 / 60 / 80 / 100 | — | Shorten Freeze and Rally cooldowns by 3% per rank. |
| Fortune | 20 / 40 / 60 / 80 / 100 | — | Each rank adds a 5% chance to draw a second rarity and keep the higher one. |
| Spoils of war | 20 / 40 / 60 / 80 / 100 | — | +5% coins per rank. Fractions carry through this campaign. |

## Debug scenarios

**Title screen → Debug playtests** starts each shortcut in a fresh sandbox. **In battle → Debug → Test upgrades** opens the lab. Test progress and saves are separate from the real campaign.

| Shortcut or setup | What to try |
| --- | --- |
| Test all 30 evolutions | Search by name, feat, ingredients or effect. Grant a single evolution or combine several. |
| Loss reveal | An opening capture earns Expedition before an overwhelming defeat. Inspect the recipe on the loss screen. |
| Level-up choice | Start with Expedition discovered, Vanguard and Forced march owned, and enough XP for a choice. |
| Hero duel | Choose between an Archer and a Soldier at a double star. Attack the defending Mage and compare the preview. |
| Five captures | Five nearly arrived armies attack defended neutrals. The shortcut enables Blitz and Last Push. Watch the combo rewards, speed and Rally cooldown. |
| Mage Ward | A Mage attacks a fortified star defended by a Soldier. The shortcut activates Mage Ward to block the counter. Lab name is **Mage attacks fortified star**. |
| Extraction | A larger Mage force overruns a star. Watch its Soldier retreat to a friendly refuge. Lab name is **Falling star + refuge**. |
| Raider | Watch which exposed hero the rival pursues. |
| Warden | Watch whether the rival keeps the Soldier at its threatened star. |
| Tactician | Compare target choice against the same Mage, Archer and Soldier setup. |
| Devourer | Race a rival for the damage lead. Try sending 50% and 100% in separate attempts. |
| Crownwatch | Compare claiming the keep early with arriving after a rival has spent troops. |
| Toll Gate | Split troops across three bids and watch which gates are funded. |
| Enemy assault | Lab only. Overwhelming attacks approach every blue country to test a defeat with your current build. |
| Jump to Map 10 | In-battle Debug shortcut. Start regional practice at level 17 with 16 upgrades. No coins or records. |
| Test roll | In-battle Debug shortcut. Restart or reroll a sample chest without spending XP or taking a reward. Chest music can also be previewed or shuffled. |

### Lab controls

- **Grant now / Remove** toggles an effect immediately and bypasses discovery. **In pool** selects candidates for the next run. **Start pool** starts that run. **Copy names** copies the selected list.
- **Give ingredients + level** supplies missing perks and enough XP for a draw. Eligibility still depends on discovery and the active pool.
- **Run setup** applies a scenario to the current sandbox. The lab offers Hero duel, both star defenses, Five captures, all three events and Enemy assault. Grant the relevant evolutions yourself when comparing a setup with and without them.
- **Replay** restores the starting battle with grants. **Reset** restores the baseline. **Load test save** opens a saved sandbox. **Permanent upgrades** lets you test shop effects. **Exit sandbox** returns to the suspended game or title.

## All 30 experimental evolutions

**Debug only.** The regular campaign currently has three automatic evolutions and no experimental recipes in its release pool. To test discovery, put a candidate in the pool and start a run. Complete its feat to learn the recipe, even on a loss. Start a later run with that candidate in the pool and obtain both ingredients. Eligible evolutions rotate through the third level-up slot. Choosing one activates it for that campaign.

The feat unlocks the recipe. The effect describes what happens after you choose or grant it.

| ID | Evolution | Discovery feat | Ingredients | Effect |
| --- | --- | --- | --- | --- |
| 1 | Second Wind | Win a defense with 5 or fewer left | Bloodlust + Reinforcement | After a successful defense, return 25% of friendly losses there after 3s if still owned. |
| 2 | Turncoats | Capture 3 enemy countries | Bloodlust + Rally perk | Send 20% of defeated defenders to your weakest border, capped at 12 per capture. |
| 3 | Siege Engineers | Take an enemy capital | Forced march + Fortress | A march lasting at least 5s ignores half the target’s positive defense bonus. |
| 4 | Blitz | Capture 3 countries in 8s | Forced march + Momentum | At combo 3, double outgoing march speed for 5s, once per chain. |
| 5 | Pincer | Hit one target from 2 sources within 2s | Forced march + Hold the line | The second distinct source gains 25% attack, once per target per 8s. |
| 6 | Breakthrough | Capture 2 neighboring enemy countries in 6s | Momentum + Rally perk | The next attack from a freshly taken country within 5s leaves 6 bonus defenders behind. |
| 7 | Field Hospital | Reinforce 3 threatened countries | Fortress + Reinforcement | A fortified country recovers 20% of friendly troops lost in nearby march collisions, up to 10 every 5s. |
| 8 | Iron Curtain | Hold 3 border countries for 30s | Fortress + Hold the line | Before a lethal hit, one adjacent fortified ally sends up to 10 surplus troops instantly, keeping 10. Cooldown 15s. |
| 9 | Redoubt | Survive a capital attack | Fortress + Vanguard | First lethal hit on your capital per map summons 25 defenders before resolution. |
| 10 | Entrenchment | Hold a captured star for 30s | Fortress + Rally perk | A first capture starts halfway through the Fortress timer. |
| 11 | Countermarch | Retake a loss within 10s | Reinforcement + Momentum | For 8s after losing land, marches to retake it travel at triple speed. |
| 12 | Lifeline | Save a country with reinforcements arriving within 3s before impact | Reinforcement + Vanguard | The first reinforcement into a threatened country adds 8 troops, once per country per map. |
| 13 | Relief Column | Send 60 troops to allies | Reinforcement + Recruiters | Every third recruitment pulse directs its bonus recruits to the most threatened friendly country if one exists. |
| 14 | Evacuation | Lose a star and still win | Scorched Earth + Vanguard | On losing a star, recover up to 15 actual defender casualties at your nearest remaining country. |
| 15 | Firebreak | Repel 3 attacks | Scorched Earth + Hold the line | Enemies departing a country you scorched move at half speed for their first 3s. |
| 16 | Ambush | Recapture 2 different countries | Scorched Earth + Forced march | Attacking your own scorched land removes up to 8 defenders before combat, once per loss. |
| 17 | Partisans | Win after losing 3 countries | Scorched Earth + Empire | When a scorch expires under enemy control, 5 troops desert to your nearest country, leaving at least 1 behind. |
| 18 | War Bonds | Own 3 stars at once | Foundries + Empire | Each collected map coin gives 4 troops to each owned star, up to 3 stars. |
| 19 | Arsenal | Send 50 troops in one order from a star | Foundries + Vanguard | Each star stores 1 charge per 10s, max 3. Its next attack spends them for 5 extra troops each. |
| 20 | Caravan | Reinforce 2 different stars | Foundries + Reinforcement | Every 12s each safe star sends 5 real surplus troops to the weakest border, retaining 15. |
| 21 | Golden Age | Capture 2 stars within 20s | Foundries + Momentum | Taking a new star doubles star recruitment for 8s. Refresh duration only. |
| 22 | Conscription | Own 8 countries | Recruiters + Empire | Every fourth recruitment pulse grants 1 extra troop per owned country, distributed among the 3 weakest. |
| 23 | Militia | Defend 2 countries below 10 troops | Recruiters + Hold the line | Recruitment pulses add 3 extra troops to border garrisons below 10. |
| 24 | Expedition | Capture a country in the opening 10s | Vanguard + Forced march | The first 2 attacks each map leave a free 8-troop reserve at their source. |
| 25 | Standard Bearer | Capture a star before any other country | Vanguard + Rally perk | Each newly claimed star grants its first departing hero an escort of 10 troops. |
| 26 | Mage Ward | Defeat a Mage with an Archer | Fortress + Foundries | A fortified star cancels the opposing hero’s matchup advantage while defending. |
| 27 | Extraction | Capture an enemy hero | Reinforcement + Rally perk | Once per map, rescue one stationed hero from a falling castle to your nearest surviving castle. |
| 28 | Duelist | Win 3 favorable hero matchups | Bloodlust + Vanguard | Winning a favorable matchup restores up to 10 troops lost in that fight to the victorious army. |
| 29 | Spoils of Battle | Win a world event | Bloodlust + Empire | After an event, return 20% of your own event casualties to your capital or strongest surviving country, capped at 30. |
| 30 | Last Push | Reach a 5-capture combo | Momentum + Hold the line | At combo 5, reset the timed Rally ability if learned, once per chain. |

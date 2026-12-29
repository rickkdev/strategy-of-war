# Paired baselines

The four files here use runner `1d2dfcb449571bab` on the same two game snapshots as the original evaluation below. They were regenerated after the expert strategy changed. Keep the two game fingerprints fixed when measuring a player change. The checkout can continue changing independently.

## Expert strategy check

Expert now waits for recruits when a solo attack has a negative estimated margin. The opening order, group attacks, occasional mistakes and defensive moves retain their existing rules. The base decision interval remains 0.78 simulated seconds. After a regional order, expert takes an extra 0.55 seconds to reassess the board. No production rules changed in this experiment.

On game `613835364b69e1de`, the first 60 fresh-account seeds gave 34 clears for the original expert and 43 for regular through map 15. Slowing expert to regular cadence gave 47 clears. Keeping expert cadence and declining understrength solo attacks gave 50. After adding the regional delay, the following comparison used separate seeds 80001 through 80300, fresh Marshal, balanced build and no spending.

| Player | Cleared map 15 | Lost on 9 | Lost on 10 |
| --- | ---: | ---: | ---: |
| Regular | 171/300 | 80 | 2 |
| Original expert | 181/300 | 65 | 22 |
| Revised expert | 233/300 | 45 | 4 |

Of the paired expert outcomes, 81 failures became clears and 29 clears became failures. The two-sided exact sign test on these differences gives p < 0.000001. All runs ended at defeat or the map cap. On the regenerated current baseline, expert clears 10/12 fresh, 11/12 moderate and 12/12 full. Regular clears 10/12, 9/12 and 11/12 respectively. Use larger samples to assess player strength.

A final independent test used seeds 160001 through 160150 on a second frozen game version, `fa249fa856820139`. Original expert cleared 61, revised expert 106 and regular 82. Map 10 losses fell from 39 to 14. These are fresh-account results, not estimates of human performance.

## Original evaluation with the previous player

Captured 29 December 2026 on an Apple M3 Pro with 12 logical CPUs and Node 22.18.0. The game changed concurrently during development. Two separate production snapshots preserve both reference points. The simulator work changed no balance values.

- **before** uses the complete pre-overhaul game at .audit/rebalance/before, fingerprint `6212932d5e752ab3`. Its 115 tests passed. The isolated copy included the shared gameplay.js extracted from the same UI logic. The old engine has no save normalization or exported perk limits.
- **current** uses the checkout after concurrent tuning, fingerprint `613835364b69e1de`. The current files serve as the reference for the next edit. The simulator fingerprint is `fee18855201c6114` for both. The game hash covers top-level non-test JavaScript including UI. The runner hash covers simulation, options and player code. A hash identifies a version but cannot restore its source.

```sh
npm run simulate -- --compare simulator/baselines/current.json.gz
npm run simulate -- --compare simulator/baselines/before.json.gz
npm run simulate -- --compare simulator/baselines/before-long.json.gz
```

The two main files use `--balance --coins 0,250,full`. Each combines the same 12 seeds, 48291 through 48302, across nine conditions. All start with Marshal, balanced preferences and no subsequent spending. These are 12 distinct seeds, not 108 independent worlds. Each campaign ended at defeat or after clearing map 15. There were no incomplete results. The archived batch took 3.978 seconds and the current batch 4.959 seconds. All 108 current rows replayed identically with three workers instead of four after excluding computational time.

| Cleared map 15 | Fresh | 250 coins | Full |
| --- | ---: | ---: | ---: |
| Archived, each profile | 12/12 | 12/12 | 12/12 |
| Current casual | 1/12 | 6/12 | 10/12 |
| Current regular | 10/12 | 9/12 | 11/12 |
| Current expert | 8/12 | 9/12 | 12/12 |

**Harder** for these players across all 12 seed votes, two-sided sign p = 0.00049. Mean clears fell from 15 to 13.19. Among 76 matched full clears, mean simulated duration rose from 712 to 922 seconds. Capital losses account for 21 of the 32 current defeats. Elimination accounts for 11. The versions differ in multiple mechanics, including the number of regions, so the result cannot identify the effect of one change. Expert lost more often than regular on fresh accounts. Check Survival openings and event commitments against real play before treating profile labels as human percentiles.

| Event | Archived wins / entries / encounters | Current wins / entries / encounters |
| --- | ---: | ---: |
| Devourer | 172 / 179 / 179 | 128 / 159 / 163 |
| Crownwatch | 189 / 189 / 189 | 111 / 163 / 164 |
| Toll Gate | 171 / 172 / 172 | 135 / 153 / 156 |

Elimination finished 647 of 648 timed objectives in the archive and 526 of 590 current attempts. An early loss changes the mix of later events. Use event fixtures to separate bidding from the strength brought into the encounter.

The two long files use `--endurance --upgrades none` on seed 48291. The archive cleared 300 maps across 475 phases, unbeaten at level 1206. It entered map 295 at level 1174, the same milestone as the previous unseeded browser campaign. This is a plausibility check, not an identical replay. The current player was eliminated in the second phase of map 25 at level 52. One pair is inconclusive about typical endurance.

## Speed

Five alternating invocations of each version's `--benchmark`, fresh worker per single campaign and four for the batch. Median wall milliseconds with observed range, including worker setup and teardown. No errors or timeouts. A separate CPU profile of the archived long run placed game.js step first by self samples. These measurements include the actual simulation and exclude npm startup and report output.

| Work | Archived ms | Current ms |
| --- | ---: | ---: |
| 1 clear | 61 (60 to 65) | 59 (57 to 61) |
| 15 clears | 219 (189 to 220) | 292 (289 to 297) |
| 300 cap | 2256 (2183 to 2307), 300 clears | 537 (529 to 569), defeat on 25 |
| 100 campaigns capped at 5 | 904 (829 to 931), 500 clears | 1101 (1067 to 1244), 498 clears and 1 defeat |

To reproduce the archived run while that local copy exists, copy its JavaScript and package.json to a disposable directory. Copy gameplay.js and the simulator directory there, then run `node simulator/cli.js --benchmark` from that directory. Keep the archived engine intact. The saved files remain usable for paired comparisons without the archive.

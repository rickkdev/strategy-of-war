# Balance simulations

Use Node 22 or newer from the project root. No install, browser, server, graphics, audio or save data is required. Start with a quick screen. Use the paired run for a verdict.

```sh
npm run simulate -- --quick
npm run simulate -- --compare simulator/baselines/current.json.gz
npm run simulate -- --help
```

## Measure one change

Before editing, choose the smallest course that exposes the mechanic. Keep the output file. After editing, replay it.

```sh
npm run simulate -- --max-map 5 --runs 20 --out .audit/game-tester/rally.json
npm run simulate -- --compare .audit/game-tester/rally.json --out after.json
npm run simulate -- --compare after.json --index 4 --trace --out fourth.json
```

The last command reruns the fourth campaign on the **checked-out** game. Use the original game to reproduce a historical trace. Each trace entry contains frame, stage, phase and an action or observation. Multiply the frame by 0.025 for simulated seconds. Land indices refer to the current generated board. Check orders, impacts, force totals, incidents and card offers around the loss. An animation, pause or reward menu consumes no simulation time. A truce consumes simulation time while battle time stands still.

One invocation without options runs a single regular player through map 5. Quick runs three seeds for each profile. Balance runs twelve each through map 15. Lists form a Cartesian product with the same consecutive seeds in every cell. Limit parallelism with `--workers 2`. Each batch has a 180 second wall budget unless overridden. Worker startup and shutdown are included in reported wall time. Console output, npm startup and writing results are excluded.

```sh
npm run simulate -- --runs 100 --max-map 30 --workers 4
npm run simulate -- --balance --coins 0,250,full --out study.json.gz
npm run simulate -- --commander all --build offensive,defensive,economic,balanced --runs 12
npm run simulate -- --upgrades army:2,speed:1 --priority rally,muster --runs 12
npm run simulate -- --coins 0 --spend --max-map 20
npm run simulate -- --endurance --upgrades none --seconds 60 --milestones 10,30,100,300
npm run simulate -- --until-defeat --seconds 90 --out long.json
npm run simulate -- --benchmark
```

A fresh account uses Marshal, no record, no coins, no purchases and normal rewards. Other commanders assume the minimum record to unlock them, which affects first-win income. A budget buys legal ranks with production prices. Auto buys one rank per pass in build priority then catalog order. Full funds every rank. An explicit rank list caps purchases and defaults to its total cost. A lower explicit budget can leave some ranks unbought. Include prerequisites. Earned coins accumulate unless you pass `--spend`, which shops between numbered maps before generating the next army. A permanent rank is recorded as a purchase only if the shop accepted it. Do not equate buying a control with using it.

### Stops and recovery

A map cap stops after all its regions, rewards and payout. Only a production loss counts as a defeat. A phase reaching 600 battle seconds stops as stalled. Adjust that guard with `--phase-seconds`. Only `--until-defeat --seconds 0` removes both the map and wall caps. An undefeated campaign could exhaust memory in that mode, especially with tracing. Use it only when expressly requested.

Ctrl-C requests a cooperative stop. Incomplete batches exit 2 and save results even without `--out`. Invalid arguments exit 1. Use `npm run simulate -- --resume partial.json --out recovered.json` on the same game and runner. It retains finished rows and restarts incomplete seeds from the beginning. There are no disk checkpoints inside a campaign. A crash or forced kill before final serialization loses the batch. JSON is compressed when a filename ends in .gz.

## Isolate a mechanic

```sh
npm run simulate -- --scenario devourer --runs 100
npm run simulate -- --scenario survival --skills casual,expert --runs 12
npm run simulate -- --scenario raider --commander all
npm run simulate -- --map 15 --perks reserve:3,muster:3 --evolution 21
npm run simulate -- --scenario ward --evolution 26 --trace
```

All scenarios, explicit maps, perk grants and experimental evolutions are **constructed practice**. They never enter a natural cohort. Map fixtures use a practice predecessor, the production generator and no earlier XP, conquests or regional history. Named objectives select representative map numbers. Event fixtures start the specified truce immediately on map 3 by default and end after the result. A normal campaign can encounter a different force distribution and follow-up battle. Rival personalities and hero setups use the existing lab functions. Supply the desired experimental evolution explicitly. For a natural late build run from map 1 and inspect that stage in the output.

## What the numbers mean

Each JSON result contains its configuration, terminal status, cause, level, coins, income, purchases, final build, reward frequencies, action counts, world events and one maps entry per battle phase. Results stay in request order. Peak forces sample once per battle second and at exit, so momentary spikes can be missed. Each territory tuple records owned lands, blue strength, combined rival strength and blue recruitment per second at ticks 0, 10, 20 and so on. Armies include marches. Threats count samples with a hostile march targeting the owned home. Near counts samples with at most one land and either fewer than 15 troops or incoming home attacks at least as large as total blue strength. These measures are diagnostic only. They never reach the player.

Reached statistics describe observed progress. Milestone ranges put all unknown continuations first below and then above the milestone. Earlier losses are known misses. Caps before the milestone, interruptions and failures remain uncertain. A median cap is a lower bound on survival. Treat a fast loss separately from a fast win.

Comparison uses ordered, identical configurations. It excludes incomplete pairs and reports matched means, absolute and relative changes and sample sizes. Relative change from zero is undefined. More clears take precedence. If both win the same course, a time ratio above 1.05 breaks the tie. Event fixtures use wins. Each distinct seed votes once by majority across cells. An exact two-sided sign test ignores ties. A directional verdict needs at least ten seeds, at least half voting, no incomplete pairs and p below 0.05. Unchanged requires agreement on the measured outcomes and pressure within the checks in report.js. The test measures agreement across seeds, not human difficulty or causality. Compare individual cells before drawing conclusions from pooled data. Event mixtures can shift after an earlier loss. Compare like events and check participation. Frequent opening cards, high force ratios, timed wins by elimination and orders per minute are leads for further tests.

## How to extend it

The browser and runner import gameplay.js for frame slicing, progression decisions, reward application, event deployment amounts and hero rotation. Each headless frame takes the production maximum 25 ms step. Real animation frames may have fractional final steps. The simulator preserves the extra frame before a pending capture reward. The production engine owns map creation, combat, AI, events, logistics, objectives and coins. The runner drains presentation events and makes menu choices. A worker runs one synchronous campaign at a time and restores Math.random in a finally block. Creation, battle, level draws and player decisions use independent seeded streams. Enemy draws and legendary chests consume battle randomness. Changed orders, eligibility, map generation or event timing can shift subsequent draws. A matched seed is a common starting condition, not a promise of identical downstream samples.

- To add a profile, edit profiles in player.js. Intervals are simulated seconds with 25% jitter. The opening order starts the battle. Later decisions consider the strongest 3, 6 or 10 sources and can select a second choice. A group costs another 0.35 seconds per extra source. Expert skips solo attacks it expects to lose after the opening order, except on mistake rolls. After issuing an order on a regional map, expert takes another 0.55 simulated seconds to reassess. The policy uses hero counters, abilities, reinforcement, objective priorities, sync and doctrines. It does not operate every optional control or deliberately route every coin pickup.
- To replace the policy, pass `simulate(config, {strategy: {decide, pick}})`. decide receives a copied observation, profile, mistake flag and previous hero rotation flag. Return an order with source indices, destination index and integer percent, an event pledge, hero rotation, ability or nothing. pick receives copied offers, own ranks, build preferences and mistake flag and returns an offer index. Keep hidden state out of observation.js. Extend the concealed-bid and destination tests when exposing information. Strategies are trusted local code, not sandboxed plugins.
- To add a fixture, register its default map in options.js and invoke the production setup in setup.js inside the practice branch. Test its terminal condition, lack of income and a natural control. Never write units or grant perks in the natural runner.
- Run `npm test` and `node simulator/parity.cjs`. The latter uses an isolated Playwright Chromium context, existing local Playwright, in-memory routing, fixed frame times and seeded draws. It compares a real drag through combat, recruitment, capture and a card choice with Node. It does not verify every campaign state. Use the game-tester browser runner for human interaction. Profiles are uncalibrated heuristics. Neither speed nor success measures readability, actual mouse control, UI usability or enjoyment.

See [baseline measurements](baselines/README.md) for the two captured versions.

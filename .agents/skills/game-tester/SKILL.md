---
name: game-tester
description: Evaluate Strategy of War balance, difficulty, progression, commanders, rewards and world events with the seeded Node simulator. Use isolated Playwright for UI and human calibration.
---

# Game tester

Start a wall timer. Default to the smallest useful seeded test, within 15 minutes total unless Rick asks for more. Run from the repository root with Node 22+. Read the change and relevant gameplay.md section first. Name the affected map or event and one pressure indicator. Check actual production code if the guide differs.

Use `npm run simulate -- --help` and the guide at `simulator/README.md`. No server, personal profile, save files, or HTML report. Keep natural rewards, powers, and events enabled.

| Question | Starting command after `npm run simulate --` |
| --- | --- |
| Quick check | `--quick` |
| Did reducing Rally make battles harder? | `--runs 12 --max-map 5 --out .audit/game-tester/rally.json`. Check Rally activations, the Rally card separately, clears and threatened seconds. |
| How far can a fresh account go? | `--endurance --upgrades none --runs 5 --seconds 60`. Report caps as lower bounds. |
| Are events easy? | `--runs 12 --max-map 9`. Compare participation and wins by type. Isolate with e.g. `--scenario toll --runs 20`. |
| Compare commanders | `--commander all --runs 12 --max-map 5`. Mention the assumed unlock records. |
| Dominant strategy | `--build balanced,offensive,defensive,economic --runs 12 --max-map 10`. Compare the same seeds and inspect opening cards. |
| Specific late fight | `--map 15 --perks reserve:3,muster:3 --runs 12`. Label practice. Confirm with natural runs if feasible. |

For a before/after question, reuse matching conditions under simulator/baselines or .audit/game-tester. Check the original game fingerprint and intent. The shipped before file measures the archived game, current measures the checkout at capture. Never attribute all intervening changes to one adjustment. Run `npm run simulate -- --compare FILE --out NEW.json` to replay the same seeds and conditions. Runner mismatch requires rebuilding both sides with one runner. If no baseline matches, use a verified complete pre-change directory and the same simulator. Never reset the checkout, assume HEAD is complete, or invent a baseline. With only one version report measurements and an inconclusive change verdict.

Check that the mechanic occurred in results[].maps, actions, events or purchases. Separate earlier losses from target attempts. Use `--compare FILE --index N --trace` to inspect one row on the checked-out game. Separate constructed fixtures, timeouts, stalls, player failures, errors, interruptions and unbeaten caps from genuine campaign losses. Compare like events. Check clear times on matched clears, pressure, sample size and seed votes. Treat sparse or contradictory evidence as inconclusive. Use a larger batch only if it can resolve the question. No indefinite mode without an explicit request.

Use `node simulator/parity.cjs` for a short isolated Chromium check of real input, combat and rewards. For UI, human input, or bot calibration keep the existing visible-board Playwright runner. Set `deadline=$(( $(date +%s) + 540 ))` at browser start. Run `python3 .agents/skills/game-tester/scripts/check.py --check .` then `python3 .agents/skills/game-tester/scripts/check.py --deadline "$deadline" --map 1 .` with an optional verified old root before the dot. It runs two unseeded regular players per side. Inspect screenshots, warnings, missed inputs and orders. Keep browser verification under ten minutes. Both tools accept the existing .audit/field Playwright install. If missing, install Playwright locally in the skill scripts' parent and its Chromium in the time budget. Never use personal profiles or hidden state for decisions.

Reply briefly with **easier**, **harder**, **unchanged** or **inconclusive**, paired numbers, one limitation and one concrete next test or tuning suggestion. Do not edit the game when answering a question.

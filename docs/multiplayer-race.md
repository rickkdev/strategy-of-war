# Private multiplayer races

Two friends race through the same maps at their own pace. Each chooses orders and rewards independently. The farther map wins. If both fall on the same map, whoever entered it first wins. Neither player's campaign changes.

Land R1, R2, R3, R4, then R5. R1 and R2 can branch independently from main. R3 needs both. R4 needs R3. R5 needs R4. These are proposed PR labels. Each checklist scopes its files, including matching tests. Rick reviews the interactions in R4 and R5 before merge.

## What players see

1. Choose Multiplayer from the main menu. Create a room or enter a code. Opening an invite link takes you straight to the same join screen with the code filled in. Pick a display name. The creator hosts and plays in the first seat.
2. The host chooses Random, Custom or All. Both players see the exact upgrades and ranks before readying up. Random rolls once for the room. The host can reroll or edit that selection. Custom starts empty and allows individual ranks. All grants every purchasable rank. Show required unlocks as they are added. Changing anything clears both ready checks.
3. Once both are ready, the host starts a shared countdown. Each player gets a full battlefield. A small strip on the right shows the friend's name, map number, realm, regional phase, arrival time and status. For example, “Sam · Map 7 · entered at 04:12 · choosing a reward”. Keep it clear of orders and the faction list. Collapse to a right-edge badge on narrow screens. Never reveal future offers.
4. Defeat returns you to the same room immediately. Your row freezes and your friend's row keeps updating. The survivor can keep playing for distance. Once the winner is certain, offer the survivor “Finish and return” without forfeiting. When both runs end, show the result and why. Keep the invite and settings for a rematch. Reset ready checks, rolls and scores. The host can reroll the upgrades separately.

## What counts as fair

The server starts one clock at the end of the countdown. Map 1 starts at zero for both. Record the first server tick each player enters a higher numbered map, before its briefing or first order. Map 10's regional expansion still counts as Map 10. Show the phase for context only. Both play at 1×. Briefings, decisions and reconnects cost elapsed time. Skip animations without changing rolls. Disable manual pause, restart, rewind and debug controls.

| First run | Second run | Result |
| --- | --- | --- |
| Map 8 at 07:10 | Map 7 at 05:00 | First wins on distance |
| Map 8 at 07:10 | Map 8 at 06:55 | Second wins by 15 seconds, even if they died first |
| Map 8, same entry tick | Map 8, same entry tick | Draw, including two Map 1 defeats |

Use the same random inputs at matching opportunities. For example, the fifth level-up always offers the same three cards in the same order and rarity, even if one player has already reached the next map. The same incident can hit different armies because the players own different land. Identical orders at identical ticks must reproduce identical outcomes. Different orders can change the battle.

A local probe with seed 123 produced Frontline, Reinforcement and Empire. After an extra draw and a capped Frontline, a sequential stream produced Fortress, Empire and Industry. Resetting the seed alone still produced Rally, Scorched and Empire. Resetting the seed and using the same pool restored all three cards and ranks. This is why R1 controls eligibility as well as randomness.

## Delivery checks

For each PR, use its own worktree. Run the focused Node tests and then `npm test`. Use the game-tester browser workflow with isolated profiles against local services for live checks. For server-only changes drive the real local service with two scripted clients. Save the trace, result and timings with the PR. Measure main first on the same machine and seed. Where main lacks the feature, record the equivalent solo workload and use the absolute budget below. These are proposed failure thresholds. All three checks must pass before moving on.

### R1. Give both runs the same opportunities

- [ ] Branch from main. Scope changes to `race/rules.js`, `progression.js`, `game.js`, `world.js`, `campaign.js`, `heroes.js`, `coins.js`, `truce.js`, `discovery.js`, `gameplay.js` and `simulator/run.js`.
- [ ] Freeze a round ID, rules version, seed, ranks and common starter commander. Build ranks from `purchases` and its prerequisites. For Random, sample zero through maximum for each item, then satisfy prerequisites. Show the resolved list. Exclude campaign records, wallets, discoveries, saved runs and personal unlocks. Keep earned XP, tactics and rewards inside the run. Discard currency at exit.
- [ ] Reuse the simulator's generator with independent keys for map and phase, reward number and reroll index, incident slot, truce, hero, coin spawn and AI actor and turn. Keep cosmetic draws separate. Generate common map layouts before applying carried bonuses. Use stable candidate ordering and deterministic targeting when a target is gone.
- [ ] Generate reward menus from a common pool and shared level table. Apply capped ranks as Field Drill. Omit personal evolution offers from races. Preserve campaign behavior.
- [ ] Unit check. Reproduce the probe above. Diverge picks, skip animations and consume extra AI draws. Compare later cards, maps and events. Test prerequisite removal and rank caps.
- [ ] Live check. Run two local simulator players with different strategies. Compare matching opportunity logs through a truce and a regional map. Repeat identical inputs and compare state.
- [ ] Performance check. Time the same seeded simulator workload with Node's performance clock. Fail if median campaign runtime rises over 10% across five runs.

### R2. Run private rooms on a server

- [ ] Branch from main. Limit changes to `server/rooms.js`, `server/index.js`, `package.json`, the lockfile and `README.md`.
- [ ] Keep the static game on Vercel. Run one long-lived Node process with WebSockets and in-memory rooms. The host controls the lobby. The service runs the match even if the host closes the tab. Document local startup and the public service address. A restart ends active rooms in this first version.
- [ ] Give each room a short unique code and a link carrying that code. Issue a private reconnect token per seat. Keep tokens out of links and logs. Validate host actions, names, capacity, versions and settings. Rate-limit join attempts. Expire empty rooms.
- [ ] Unit check. Reject a third player, stale ready messages, guest edits and duplicate starts. A reconnect reclaims only its original seat.
- [ ] Live check. Create a local room, join by code, change settings, ready both clients and start once. Confirm both see the same locked configuration and countdown.
- [ ] Performance check. Record main's local static request latency for context. Time 100 local settings updates from send to peer receipt. Fail above 100 ms at p95.

### R3. Simulate and score both runs

- [ ] Wait for R1 and R2. Edit `server/rooms.js`, `server/match.js`, `race/rules.js` and `gameplay.js`.
- [ ] Run two separate game states on the same 25 ms server tick. Accept ordered player commands, validate them against that seat's state and ignore duplicate sequence numbers. Send each seat its own state and only a progress summary for the opponent. Clients interpolate frames. Never accept a client score or arrival timestamp.
- [ ] Store highest stage and its first entry tick per seat. Compare stage descending, then entry tick ascending. Lock results once. If a player disconnects, continue simulation and allow 30 seconds to resume from a fresh snapshot. On timeout score the last stage reached as a defeat. Transfer lobby control to a remaining guest if the host leaves permanently.
- [ ] Unit check. Cover all table rows, phase changes, simultaneous deaths, duplicate commands, stale round IDs and a dead player who still leads on time.
- [ ] Live check. Race two local clients. Drop the host connection, reconnect and finish. Confirm the result matches the server trace and the room survives.
- [ ] Performance check. Time two solo simulation steps together on main. Replay the same regional battle on the service for 60 seconds. Fail if p95 work per paired tick reaches 25 ms.

### R4. Invite a friend and start

- [ ] Wait for R3. Edit `index.html`, `menu.css`, `ui.js`, `race/client.js`, `race/lobby.js` and `saves.js`.
- [ ] Build the lobby flow above with clear full, expired and incompatible room messages. Mount a separate race session. Keep campaign autosave, cloud writes, coins, records and store actions outside that session. Preserve sound and input preferences. Keep the entry behind a local flag until R5.
- [ ] Unit check. Spy on persistence during join, start, reload and leave. Assert zero campaign mutations, including writes that clear the current slot.
- [ ] Live check. Use profiles with different campaign purchases. Join by link, then by code. Try each upgrade mode. Verify both starts match and both original campaigns resume unchanged.
- [ ] Performance check. Compare main menu time to first usable button over ten cold local loads using the browser performance trace. Fail if median increases by more than 100 ms.
- [ ] Obtain Rick's review of the lobby and invitation flow.

### R5. Show the race and return to the room

- [ ] Wait for R4. Edit `ui.js`, `index.html`, `style.css`, `race/client.js`, `race/lobby.js`, `race/standings.js` and `README.md`.
- [ ] Connect orders and reward picks to the server. Render the right-side progress strip, reconnect state, defeat return, results and rematch. Enable Multiplayer only where the service is configured. Keep solo play available during outages.
- [ ] Unit check. Ignore late updates from prior rounds. Verify the winner explanation, defeated seat controls and rematch resets.
- [ ] Live check. Drive two browsers through a same-map loss, a farther-map win and a rematch. Confirm the first player back sees live progress, both see the same verdict, and the original saves and balances survive. Check narrow screens and a server outage.
- [ ] Performance check. Capture a 60-second browser trace of the same busy map on main and in a race. Fail if p95 frame time rises over 5 ms or a local stage update takes over 500 ms to appear.
- [ ] Obtain Rick's review of battle and results. Before release, verify a full race over the deployed secure connection from two devices.

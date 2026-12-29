<img src="assets/icon.svg" width="64" height="64" alt="">

# Strategy of War

A real-time strategy game for the browser. March armies between castles, recruit heroes and compete for legendary rewards across a procedural campaign.

## Play locally

With Node.js 22+ and Python 3 installed, run `npm start` and open [localhost:8080](http://127.0.0.1:8080). Solo play needs no package installation. Start a new campaign and drag from a blue castle to issue your first order.

Read the [gameplay guide](gameplay.md) for objectives, commanders and upgrades.

## Private races

Run `npm ci`, start `npm run race` and keep `npm start` running in another terminal. Open [the game](http://127.0.0.1:8080) in two separate browser profiles. Choose **Multiplayer**, create a room and share its link or six-character code. A loopback link works only on the same computer.

The host rolls, selects or enables all upgrades. Both players ready up after the last change. The countdown starts two independent battles with the same maps and level-up offers. The server counts elapsed time during choices, briefings and disconnects. Tactical orders queue while the battle continues. Refresh within 30 seconds to reclaim a disconnected seat in the same tab. Defeat sends you back to the room. Distance wins, then first arrival at that numbered map. Equal arrival ticks draw. A rematch keeps the selected ranks and draws a new seed. Race rewards never change a campaign.

### Host a public game

1. Run one instance of `node server/index.js` with Node 22 or later after `npm ci --omit=dev`. The included Dockerfile packages the same service. The Node command listens on loopback by default. Set `HOST=0.0.0.0` for container networking and set `PORT` if the host requires a port other than 8081. Route secure WebSocket traffic to it through a TLS proxy that supports connection upgrades.
2. Set `RACE_SERVER_URL` to that public `wss://` address in the static site's build environment. Use the same revision for the server and site. Run `npm ci && npm run build` and serve `dist/`. The URL is public. Omit it to keep multiplayer off the public menu. Localhost defaults to port 8081.
3. Join from two devices, verify both maps and the result, then rematch. Rooms live in memory. Restarting the process closes them. Multiple replicas require shared routing and state before they can accept the same room codes. The server limits joins by socket address, so configure proxy-level rate limits and consider shared proxy traffic before exposing it broadly.

## Test and simulate

```sh
npm test
npm run simulate -- --quick
npm run simulate -- --endurance --skills expert --upgrades none
```

With Playwright and its Chromium installed, run `npm run build && node simulator/race.mjs` for the two-browser check. It uses disposable profiles, a loopback service and scripted map endings after the opening battle.

See the [simulator guide](simulator/README.md) for seeded campaigns, saved baselines and comparisons. The [game-tester skill](.agents/skills/game-tester/SKILL.md) includes optional browser checks.

## License

The source code is available under the [MIT License](LICENSE). Bundled fonts have their own licenses in [assets](assets/). The MIT grant excludes audio recordings.

Created in [T3 Code](https://t3.codes).

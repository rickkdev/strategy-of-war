<img src="assets/icon.svg" width="64" height="64" alt="">

# Strategy of War

A real-time strategy game for the browser. March armies between castles, recruit heroes and compete for legendary rewards across a procedural campaign.

## Play locally

With Node.js 22+ and Python 3 installed, run `npm start` and open [localhost:8080](http://127.0.0.1:8080). No package installation is required. Start a new campaign and drag from a blue castle to issue your first order.

Read the [gameplay guide](gameplay.md) for objectives, commanders and upgrades.

## Test and simulate

```sh
npm test
npm run simulate -- --quick
npm run simulate -- --endurance --skills expert --upgrades none
```

See the [simulator guide](simulator/README.md) for seeded campaigns, saved baselines and comparisons. The [game-tester skill](.agents/skills/game-tester/SKILL.md) includes optional browser checks.

## License

The source code is available under the [MIT License](LICENSE). Bundled fonts have their own licenses in [assets](assets/). The MIT grant excludes audio recordings.

Created in [T3 Code](https://t3.codes).

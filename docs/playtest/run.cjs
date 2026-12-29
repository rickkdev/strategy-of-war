// From the project root, serve the game with python3 -m http.server 18743 --bind 127.0.0.1
// With Playwright and Chrome installed, run e.g. OUT=/tmp N=25 CAP=9 node docs/playtest/run.cjs bare fresh casual
// Variant IDs match the build selector values in report.html. N counts seeds from 101.
// CAP limits numbered maps. Use separate output folders when repeating shorter checkpoints.
const { chromium } = require("playwright"),
  fs = require("node:fs");
const { join } = require("node:path");
const out = process.env.OUT || __dirname;
const variants = [
  "bare",
  "fresh",
  "defense",
  "economy",
  "army1",
  "army5",
  "training",
  "full",
  "Ranger",
  "Castellan",
  "Reaver",
  "Sovereign",
  "slow",
  "greedy",
  "jump",
];
const url = "http://127.0.0.1:18743/";
async function main() {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const jobs = Array.from({ length: +process.env.N || 5 }, (_, i) =>
      (process.argv.slice(2).length ? process.argv.slice(2) : variants).map(
        (v) => [v, 101 + i],
      ),
    ).flat();
    await Promise.all(
      Array.from({ length: Math.min(5, jobs.length) }, async () => {
        while (jobs.length) {
          const [v, seed] = jobs.shift();
          const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
          const errors = [];
          p.on("pageerror", (e) => errors.push(e.stack));
          await p.route("**/ui.js", async (route) => {
            const response = await route.fetch();
            await route.fulfill({
              response,
              body:
                (await response.text()) +
                "\n" +
                fs.readFileSync(join(__dirname, "play.js"), "utf8"),
            });
          });
          await p.goto(url);
          const data = await p.evaluate(
            ([v, s, cap]) => window.play(v, s, cap),
            [v, seed, +process.env.CAP || 20],
          );
          if (errors.length) throw Error(v + errors[0]);
          fs.writeFileSync(join(out, v + seed + ".json"), JSON.stringify(data));
          console.log(
            v,
            seed,
            data
              .map(
                (x) =>
                  x.map +
                  "." +
                  x.phase +
                  " " +
                  x.outcome +
                  " " +
                  x.orders +
                  "/" +
                  x.miss,
              )
              .join(" | "),
          );
          await p.close();
        }
      }),
    );
  } finally {
    await b.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

// Optional browser check. Playwright intercepts a disposable origin in memory.
// Only the frame clock and the seeded random source change in the browser.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const { chromium } = require(
  require.resolve("playwright", {
    paths: [
      root,
      path.join(root, ".audit/field"),
      path.join(root, ".agents/skills/game-tester"),
    ],
  }),
);

function seeded() {
  let state = 48291;
  return () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}

function snapshot(g) {
  return {
    seed: g.seed,
    time: g.time,
    tick: g.tick,
    coins: g.progress.coins,
    xp: g.factions[1].xp,
    level: g.factions[1].level,
    build: g.factions[1].build,
    lands: g.lands.map((c) => [c.name, c.owner, c.n, c.heroes]),
    units: g.units.map((u) => [u.owner, u.n, u.x, u.y, u.to.name]),
  };
}

const hooks = `
  document.addEventListener("click", e => {
    if (e.target.id === "new-game") Math.random = (${seeded})();
  }, true);
  window.points = () => {
    performance.now = () => last;
    last = 0;
    frame(0);
    const rect = board.getBoundingClientRect();
    return [game.home, game.lands[4]].map(c => [
      rect.left + x0 + c.x * scale, rect.top + y0 + c.y * scaleY,
    ]);
  };
  window.seedReward = () => { Math.random = (${seeded})(); };
  window.advanceFrames = (count) => {
    for (let i = 0; i < count; i++) frame(last + 25);
    return (${snapshot})(game);
  };
`;

async function main() {
  const { beginDiscovery, campaignOffers } = await import("../discovery.js");
  const { advance, takeReward } = await import("../gameplay.js");
  const { create } = await import("../game.js");
  const { issue } = await import("../commands.js");
  const browser = await chromium.launch();
  const timeout = setTimeout(() => browser.close(), 60000);
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      const file = path.join(
        root,
        url.pathname === "/" ? "index.html" : url.pathname,
      );
      if (
        url.origin !== "http://127.0.0.1" ||
        !file.startsWith(root + path.sep)
      )
        return route.abort();
      if (url.pathname === "/ui.js") {
        const source = fs.readFileSync(file, "utf8");
        return route.fulfill({
          contentType: "text/javascript",
          body: source.replaceAll("requestAnimationFrame(frame);", "") + hooks,
        });
      }
      return fs.existsSync(file)
        ? route.fulfill({ path: file })
        : route.fulfill({ status: 404 });
    });
    await page.goto("http://127.0.0.1/");
    await page.click("#new-game");
    await page.click("#ok");
    const [home, target] = await page.evaluate(() => window.points());
    await page.mouse.move(...home);
    await page.mouse.down();
    await page.mouse.move(...target, { steps: 5 });
    await page.mouse.up();

    const original = Math.random;
    let g;
    try {
      Math.random = seeded();
      g = create();
    } finally {
      Math.random = original;
    }
    beginDiscovery(g);
    assert.ok(issue(g, [g.home], g.lands[4], 50));
    let frames = 0;
    while (!g.factions[1].xp && frames < 200) {
      let count = 0;
      do {
        advance(g, 0.025);
        count++;
      } while (count < 5 && !g.factions[1].xp);
      frames += count;
      const actual = await page.evaluate((n) => window.advanceFrames(n), count);
      assert.deepEqual(actual, snapshot(g), "Mismatch at frame " + frames);
    }
    assert.equal(g.lands[4].owner, 1);
    assert.ok(g.home.n > 30, "Home should have recruited during travel");
    assert.ok(g.factions[1].xp > 0);
    // While waiting for the capture reveal the UI pauses, then advances
    // one frame before offering the chest.
    await page.evaluate(() => {
      window.seedReward();
      window.advanceFrames(32);
    });
    advance(g, 0.025);
    const offer = campaignOffers(g, seeded())[0];
    await page.click("#skip");
    await page.click("#choices button:first-child");
    takeReward(g, offer.key, offer.rank, offer.evolution);
    assert.equal(g.factions[1].level, 2);
    assert.deepEqual(
      await page.evaluate(() => window.advanceFrames(0)),
      snapshot(g),
    );
    assert.deepEqual(errors, []);
    console.log(
      "Matched UI drag and Node order through capture and level 2 reward at frame",
      frames + 32,
    );
  } finally {
    clearTimeout(timeout);
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

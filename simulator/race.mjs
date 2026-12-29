import { createServer } from "node:http";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve, sep } from "node:path";
import { serve } from "../server/index.js";
import * as engine from "../race/run.js";
import { raceRanks } from "../race/rules.js";

const require = createRequire(import.meta.url);
const { chromium } = require(
  require.resolve("playwright", {
    paths: [process.cwd(), resolve(".audit/field")],
  }),
);
const root = resolve("dist");
const runs = [];
const service = serve(
  {
    ...engine,
    raceRanks,
    createRun(config) {
      const run = engine.createRun(config);
      runs.push(run);
      return run;
    },
  },
  0,
  "127.0.0.1",
);
await once(service, "listening");
const browser = await chromium.launch();
const errors = [];
const site = createServer((req, res) => {
  if (new URL(req.url, "http://localhost").pathname !== "/") {
    res.writeHead(404).end();
    return;
  }
  res.setHeader("Content-Type", "text/html");
  res.end(
    readFileSync(root + "/index.html", "utf8").replace(
      "<head>",
      `<head><meta name="race-server" content="ws://127.0.0.1:${service.address().port}">`,
    ),
  );
});
site.listen(0, "127.0.0.1");
await once(site, "listening");
const origin = "http://127.0.0.1:" + site.address().port;
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
const screenshot = (p, name) =>
  process.env.RACE_SCREENSHOTS &&
  p.screenshot({ path: resolve(process.env.RACE_SCREENSHOTS, name + ".png") });
const hooks = `
window.points=()=>[game.home,game.lands[4]].map(c=>{
 const r=board.getBoundingClientRect();
 return [r.left+x0+c.x*scale,r.top+y0+c.y*scaleY];
});
window.view=()=>({level:game.factions[1].level,map:game.stage,seed:game.seed,ranks:progress.ranks});
`;
async function player(coins) {
  const p = await browser.newPage({ viewport: { width: 1360, height: 840 } });
  p.setDefaultTimeout(9000);

  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  await p.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/") return route.continue();
    const file = resolve(root, "." + url.pathname);
    if (url.origin !== origin || !file.startsWith(root + sep))
      return route.abort();
    if (url.pathname === "/ui.js")
      return route.fulfill({
        contentType: "text/javascript",
        body: readFileSync(file, "utf8") + hooks,
      });
    return route.fulfill({ path: file });
  });
  await p.goto(origin);
  await p.waitForSelector("#multiplayer");
  await p.evaluate(
    (n) =>
      localStorage.setItem(
        "war-progress",
        JSON.stringify({ coins: n, ranks: { army: n % 5 } }),
      ),
    coins,
  );
  await p.reload();
  await p.click("#new-game");
  await p.click("#ok");
  await p.reload();
  await p.waitForSelector("#continue:enabled");
  return p;
}
async function saved(p) {
  return p.evaluate(async () => {
    const { readCampaign } = await import("/saves.js");
    const { serialize } = await import("@ungap/structured-clone");
    return JSON.stringify([
      localStorage.getItem("war-progress"),
      localStorage.getItem("war-best"),
      localStorage.getItem("war-best-run"),
      serialize(await readCampaign()),
    ]);
  });
}
async function attack(p) {
  const [from, to] = await p.evaluate(() => window.points());
  await p.mouse.move(...from);
  await p.mouse.down();
  await p.mouse.move(...to, { steps: 5 });
  await p.mouse.up();
  await p.waitForSelector("#choices");
  await p.click("#skip");
  return p.locator("#choices button").allTextContents();
}
try {
  const players = await Promise.all([player(121), player(293)]);
  const [a, b] = players;
  const before = await Promise.all(players.map(saved));
  await a.click("#multiplayer");
  await a.getByLabel("Display name").fill("Ash");
  await click(a, "Create room");

  const code = (
    await a.locator("#race-lobby strong").first().innerText()
  ).split(" ")[1];
  await b.goto(origin + "/?room=" + code);
  await b.getByLabel("Display name").fill("Blair");
  assert.equal(await b.getByLabel("Room code").inputValue(), code);
  await click(b, "Join room");
  await click(b, "Leave room");
  await b.click("#multiplayer");
  await b.getByLabel("Display name").fill("Blair");
  await b.getByLabel("Room code").fill(code.toLowerCase());
  await click(b, "Join room");
  await click(b, "Ready");
  await b.getByRole("button", { name: "Unready", exact: true }).waitFor();
  const selected = (p, count) =>
    p.waitForFunction(
      (n) =>
        document.querySelectorAll('.race-icons [aria-pressed="true"]')
          .length === n,
      count,
    );
  await screenshot(a, "initial-picker");
  await click(a, "No upgrades");
  await b.getByRole("button", { name: "Ready", exact: true }).waitFor();
  await selected(b, 0);
  await a.locator('[name="priority"]').hover();
  await a
    .locator(".race-info")
    .getByText(/Requires Quartermaster/)
    .waitFor();
  await a.locator('[name="priority"]').click();
  await selected(b, 2);
  assert.equal(
    await b.locator('[name="quartermaster"]').getAttribute("aria-pressed"),
    "true",
  );
  await a.locator('[name="quartermaster"]').click();
  await selected(b, 0);
  await click(a, "Medium");
  await selected(b, 18);
  await a.locator('[name="army"]').hover();
  await screenshot(a, "lobby");
  await b.setViewportSize({ width: 390, height: 844 });
  await screenshot(b, "picker-mobile");
  await b.setViewportSize({ width: 1360, height: 840 });
  await click(a, "All in");
  await selected(b, 37);
  await selected(a, 37);
  async function start() {
    for (const p of players) await click(p, "Ready");
    await click(a, "Start race");
    for (const p of players) await p.waitForSelector("#race-strip");
  }
  await start();
  assert.deepEqual(
    await a.evaluate(() => window.view()),
    await b.evaluate(() => window.view()),
  );
  await screenshot(a, "board");
  const [first, second] = await Promise.all(players.map(attack));
  assert.equal(first.length, 3);
  assert.deepEqual(first, second);
  await screenshot(a, "cards");
  await a.locator("#choices button").first().click();
  await b.locator("#choices button").last().click();
  for (const p of players)
    await p.waitForFunction(() => window.view().level === 2);
  await a.reload();
  await a.waitForSelector("#race-strip");
  assert.equal(await a.evaluate(() => window.view().level), 2);
  await b.setViewportSize({ width: 390, height: 844 });
  await b.waitForSelector("#race-strip:not([open])");
  await screenshot(b, "narrow");
  // Set only the endpoints of long runs. Actual room scoring and all UI stay live.
  const entered = performance.now();
  runs[0].game.ends = true;
  await b.waitForFunction(() =>
    document.querySelector("#race-strip").textContent.includes("Map 2"),
  );
  assert.ok(
    performance.now() - entered < 500,
    "Map change did not reach the other player in 500 ms",
  );
  await a.reload();
  await a.waitForFunction(() => window.view().map === 2);
  runs[1].game.ends = false;
  await b.getByText("Run complete").waitFor();
  await click(a, "Finish and return");
  for (const p of players)
    await p.getByText(/Ash wins by reaching Map 2/).waitFor();
  await a.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((x) => x.effect.target.id === "race-lobby")
        .map((x) => x.finished),
    ),
  );
  await screenshot(a, "results");
  await click(a, "Rematch");
  await start();
  runs[3].game.ends = true;
  await a.waitForFunction(() =>
    document.querySelector("#race-strip").textContent.includes("Map 2"),
  );
  runs[2].game.ends = true;
  await b.waitForFunction(() =>
    document.querySelector("#race-strip").textContent.includes("Map 2"),
  );
  runs[2].game.ends = false;
  runs[3].game.ends = false;
  for (const p of players)
    await p.getByText(/Blair wins by entering Map 2/).waitFor();
  for (const p of players) {
    await click(p, "Leave room");
    await p.waitForSelector("#continue:enabled");
  }
  assert.deepEqual(await Promise.all(players.map(saved)), before);
  await a.click("#continue");
  await a.waitForSelector("#menu:visible");
  assert.equal(await a.evaluate(() => window.view().ranks.army), 1);
  assert.deepEqual(errors, []);
  console.log(
    "Two profiles matched cards, chose independently, reconnected, scored distance and first arrival, rematched and retained both campaigns.",
  );
} finally {
  await browser.close();
  for (const socket of service.clients) socket.terminate();
  service.close();
  site.close();
}

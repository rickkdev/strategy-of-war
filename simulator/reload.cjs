// Start the local server with npm start, then run node simulator/reload.cjs.
const assert = require("node:assert/strict");
const path = require("node:path");
const { chromium } = require(
  require.resolve("playwright", {
    paths: [
      __dirname,
      path.resolve(__dirname, "../.audit/field"),
      path.resolve(__dirname, "../.agents/skills/game-tester"),
    ],
  }),
);

async function main() {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.addInitScript(() => {
      if (!localStorage.getItem("war-progress"))
        localStorage.setItem("war-progress", JSON.stringify({ coins: 60 }));
    });
    const url = process.argv[2] ?? "http://127.0.0.1:8080/";
    await page.goto(url);
    await page.click("#title-shop");
    await page.click('[data-buy="command"]');
    await page.click('[aria-label="Close armory"]');
    await page.click("#new-game");
    await page.click("#ok");
    await page.click("#speed");
    await page.click("#pause");
    await page.waitForFunction(
      () => document.querySelector("#timer").textContent !== "00:00",
    );
    await page.click("#pause");
    const time = await page.innerText("#timer");
    await page.press("#range", "End");
    await page.reload();

    assert.equal(await page.innerText("#title-shop small"), "10 coins");
    await page.click("#title-shop");
    assert.equal(await page.innerText('[data-buy="command"]'), "Owned");
    await page.click('[aria-label="Close armory"]');
    console.log("Permanent upgrade and balance restored");
    const campaign = await page.innerText("#continue small");
    assert.match(campaign, /Map 1 · .+ · Level 1/);
    await page.click("#continue");
    await page.waitForSelector("dialog", { state: "hidden" });
    assert.equal(await page.innerText("#timer"), time);
    assert.equal(await page.innerText("#speed"), "2×");
    assert.equal(await page.inputValue("#range"), "100");
    console.log(campaign, time, "2×", "100%");

    const other = await context.newPage();
    await other.goto(url);
    await other.click("#new-game");
    await other.click("#replace");
    await other.click("#ok");
    await other.press("#range", "Home");
    await other.reload();
    await other.waitForSelector("#continue");
    await page.reload();
    await page.click("#continue");
    await page.waitForSelector("dialog", { state: "hidden" });
    assert.equal(await page.inputValue("#range"), "1");
    console.log("New campaign survived reload in the older tab");
  } finally {
    await browser.close();
  }
}

main();

const { chromium } = require("playwright"),
  fs = require("fs"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 940 },
    reducedMotion: "reduce",
  });
  page.on("pageerror", (e) => {
    console.log("ERROR", e.stack);
    process.exitCode = 1;
  });
  page.setDefaultTimeout(4000);
  await page.route("http://localhost/**", (r) => {
    const f = "." + new URL(r.request().url()).pathname;
    return fs.existsSync(f) ? r.fulfill({ path: f }) : r.abort();
  });
  const click = (s) => page.locator(s).first().click(),
    shot = async (name) => {
      await page.waitForTimeout(140);
      await page.screenshot({ path: ".audit/play/" + name + ".png" });
    },
    lab = async () => {
      await click("#debug summary");
      await click("#debug-meta");
    };
  const state = () =>
    page.evaluate(async () => {
      const { readCampaign } = await import("./saves.js");
      const save = await readCampaign();
      return [
        localStorage.getItem("war-progress"),
        save?.game.seed,
        save?.game.time,
        save?.game.home.n,
        save?.game.activeEvolutions,
      ];
    });
  try {
    fs.mkdirSync(".audit/play", { recursive: true });
    await page.goto("http://localhost/index.html");
    await click("#new-game");
    await click("#ok");
    await click("#menu");
    await click("#save-exit");
    await page.waitForSelector("#continue");
    await page.evaluate(async () => {
      const { readCampaign, writeCampaign } = await import("./saves.js");
      const save = await readCampaign();
      for (const key of ["combo", "feats", "discovery", "activeEvolutions"])
        delete save.game[key];
      for (const c of save.game.lands) delete c.heroes;
      for (const ai of save.game.commanders) delete ai.personality;
      await writeCampaign(save);
    });
    await page.reload();
    await click("#continue");
    const before = await state();
    console.log("baseline", before);
    await lab();
    await shot("lab");
    await page.setViewportSize({ width: 390, height: 844 });
    await shot("mobile");
    await page.fill("#lab input[type=search]", "field hospital");
    assert.equal(await page.locator("[data-grant]").count(), 1);
    await page.fill("#lab input[type=search]", "");
    await page.setViewportSize({ width: 1440, height: 940 });
    assert.equal(await page.locator("[data-grant]").count(), 30);
    for (let id = 1; id <= 30; id++) {
      const selector = '[data-grant="' + id + '"]';
      await click(selector);
      assert.equal(
        await page.locator(selector).getAttribute("aria-pressed"),
        "true",
      );
      await click(selector);
      assert.equal(
        await page.locator(selector).getAttribute("aria-pressed"),
        "false",
      );
    }
    console.log("30 grants and removals passed");
    await click('[data-grant="24"]');
    await click('[data-grant="4"]');
    await click('[data-grant="4"]');
    assert.equal(await page.locator("#lab [aria-pressed=true]").count(), 1);
    await click('[data-pool="24"]');
    await shot("shortlist");
    await click('[data-action="setup"]');
    await lab();
    await click('[data-action="replay"]');
    await lab();
    assert.equal(await page.locator("#lab [aria-pressed=true]").count(), 1);
    await click('[data-action="reset"]');
    await lab();
    assert.equal(await page.locator("#lab [aria-pressed=true]").count(), 0);
    await click("[data-action=fresh]");
    await click("#ok");
    await lab();
    await page.selectOption("#lab select", "chain");
    await click("[data-action=setup]");
    await page.waitForSelector("#choices");
    await shot("combo-roll");
    while (await page.locator("dialog[open] #choices").count()) {
      await click("#choices button");
      await page.waitForTimeout(250);
    }
    await shot("combo");
    assert.match(await page.locator("#chain").innerText(), /×5/);
    await lab();
    await page.selectOption("#lab select", "defeat");
    await click("[data-action=setup]");
    await page.waitForSelector("#next-find", { timeout: 12000 });
    await shot("discovery");
    assert.match(await page.locator("#details").innerText(), /Expedition/);
    await click("#next-find");
    await click("#ok");
    await click("#ok");
    await lab();
    await click('[data-trial="24"]');
    await shot("eligible");
    assert.match(await page.locator("#choices").innerText(), /Expedition/i);
    await click("#choices button:nth-child(3)");
    await click("#campaign");
    await shot("activated");
    assert.match(
      await page.locator("#details").innerText(),
      /Expedition · Active/i,
    );
    await click("#ok");
    await lab();
    await click("[data-action=setup]");
    await shot("heroes");
    await page.mouse.move(350, 350);
    await page.mouse.down();
    await page.mouse.move(1027, 216, { steps: 10 });
    await shot("planning");
    assert.match(await page.locator("#hint").innerText(), /archer \+20%/i);
    await page.mouse.up();
    await page.waitForTimeout(1200);
    await shot("march");
    assert.match(
      await page.locator("#lab-status").innerText(),
      /Expedition added 8/,
    );
    await lab();
    await page.selectOption("#lab select", "devourer");
    await click("[data-action=setup]");
    const attackSite = async (preset) => {
      await page.waitForSelector('#truce[data-phase="active"]');
      await click('#presets button[value="' + preset + '"]');
      const box = await page.locator("#board").boundingBox();
      const scale = (box.height - 242) / 720;
      const x = box.width / 2,
        y = box.y + box.height / 2 - 15;
      await page.mouse.move(x - 467 * scale, y - 106 * scale);
      await page.mouse.down();
      await page.mouse.move(x, y, { steps: 5 });
      assert.match(
        await page.locator("#hint").innerText(),
        /Release to attack/,
      );
      await page.mouse.up();
    };
    await attackSite(25);
    await shot("truce");
    await click("#menu");
    await click("#save-exit");
    await page.waitForTimeout(300);
    await page.reload();
    await click("#continue");
    assert.deepEqual(await state(), before);
    await lab();
    await click("[data-action=resume]");
    await page.waitForSelector('#truce[data-phase="active"]');
    await shot("resumed");
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll("#truce-scores div")].some((row) =>
          /^You[\s\S]*[1-9]\d* damage/.test(row.textContent),
        ),
      null,
      { timeout: 8500 },
    );
    console.log("resumed", await page.locator("#truce").innerText());
    await attackSite(100);
    await page.waitForSelector("#truce-controls strong", { timeout: 35000 });
    await shot("prize");
    const won = await page.locator("#truce-controls").innerText();
    await click("#truce button");
    if (won.includes("Open legendary")) {
      await page.waitForSelector("#choices button:enabled");
      assert.equal(
        await page.locator('#choices button[data-rank="4"]').count(),
        3,
      );
      await click("#choices button:enabled:first-child");
    }
    for (const mode of ["crownwatch", "toll"]) {
      await lab();
      await click("[data-action=fresh]");
      await click("#ok");
      await lab();
      await page.selectOption("#lab select", mode);
      await click("[data-action=setup]");
      await attackSite(25);
      await shot(mode);
      await click("#speed");
      await page.waitForSelector("#truce-controls strong", { timeout: 35000 });
      console.log(mode, await page.locator("#truce-controls").innerText());
      await shot(mode + "-result");
      await click("#truce button");
    }
    assert.deepEqual(await state(), before);
  } catch (e) {
    console.log(e.message);
    await shot("error");
    console.log((await page.locator("body").innerText()).slice(-800));
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();

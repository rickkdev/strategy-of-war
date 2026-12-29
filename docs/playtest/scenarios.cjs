const { chromium } = require("playwright"),
  fs = require("node:fs");
async function main() {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.stack));
    await p.route("**/ui.js", async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
window.observe=()=>game
window.xy=c=>[board.getBoundingClientRect().left+x0+scale*c.x,board.getBoundingClientRect().top+y0+scaleY*c.y]
window.scenarios=()=>{
const results={}
for(const mode of ['chain','ward','rescue','raider','warden','tactician','defeat','duel']){
for(const on of [false,true]){
const g=create()
seedHeroes(g)
if(on)g.activeEvolutions=[4,26,27,30]
if(Object.hasOwn(tendencies,mode))setupRival(g,mode)
else setup(g,mode)
const foe=g.lands.find(c=>c.owner>1)
if(mode==='duel'){
if(on)g.home.heroes.reverse()
results['match'+on]=matchup(g,g.home.heroes[0],foe.heroes[0],foe)
}
for(let i=0;i<20;i++)step(g,.025)
results[mode+on]={home:g.home.owner,end:g.ends,combo:g.combo?.count,blitz:g.blitzUntil,rally:g.cooldown.rally,trigger:g.lastTrigger,heroes:g.lands.filter(c=>c.owner===1).map(c=>[c.name,c.heroes.map(h=>h.type)]),orders:g.units.filter(u=>u.owner>1).map(u=>[u.to.name,u.n,u.hero?.type]),fort:foe.heroes.map(h=>h.type)}
}}
return results}
`,
      });
    });
    const goto = async () => {
      await p.goto("about:blank");
      await p.goto("http://127.0.0.1:18743/#debug");
    };
    const click = (s) => p.click(s);
    const open = async (mode) => {
      await goto();
      await click('[data-test="' + mode + '"]');
    };
    const result = {};
    await open("lab");
    result.grants = await p.evaluate(() => {
      const ids = [];
      for (let i = 1; i <= 30; i++) {
        const button = () => document.querySelector('[data-grant="' + i + '"]');
        button().click();
        if (observe().activeEvolutions.includes(i)) ids.push(i);
        button().click();
        if (observe().activeEvolutions.length) throw Error("remove");
      }
      return ids;
    });
    result.setups = await p.evaluate(() => scenarios());
    await open("pick");
    await click("#skip");
    result.pick = await p.innerText("#choices");
    await open("loss");
    await p.waitForFunction(() =>
      document.querySelector("dialog[open]")?.innerText.includes("Expedition"),
    );
    result.loss = await p.innerText("dialog[open]");
    await open("duel");
    const drag = async (a, b) => {
      await p.mouse.move(...a);
      await p.mouse.down();
      await p.mouse.move(...b, { steps: 10 });
      await p.waitForTimeout(320);
      const hint = await p.innerText("#hint");
      await p.mouse.up();
      return hint;
    };
    for (const swap of [false, true]) {
      if (swap) await open("duel");
      await p.waitForTimeout(350);
      const [a, b] = await p.evaluate(() => [
        xy(observe().home),
        xy(observe().lands.find((c) => c.owner > 1)),
      ]);
      if (swap) await p.mouse.click(a[0] + 35, a[1] - 30);
      result["preview" + swap] = await drag(a, b);
    }
    await p.goto("about:blank");
    await p.goto("http://127.0.0.1:18743/");
    await click("#new-game");
    await click("#ok");
    await click('button[value="75"]');
    const points = await p.evaluate(() => [
      xy(observe().home),
      xy(observe().lands[4]),
    ]);
    result.opening = await drag(...points);
    await p.waitForFunction(() => observe().lands[4].owner === 1);
    result.firstCapture = await p.evaluate(() => [
      observe().time,
      observe().factions[1].xp,
    ]);
    await click("#skip");
    await click("#choices button");
    await click("#debug summary");
    await click("#replay");
    await click("#skip");
    result.roll = await p.innerText("#choices");
    await click("#replay");
    await click("#skip");
    result.same = result.roll === (await p.innerText("#choices"));
    await click("#reroll");
    await click("#skip");
    result.rerolled = await p.innerText("#choices");
    await click("#exit-test");
    result.level = await p.evaluate(() => observe().factions[1].level);
    if (!(await p.isVisible("#jump-ten"))) await click("#debug summary");
    await click("#jump-ten");
    result.jump = await p.evaluate(() => [
      observe().stage,
      observe().factions[1].level,
      observe().practice,
    ]);
    result.errors = errors;
    fs.writeFileSync(
      __dirname + "/scenarios.json",
      JSON.stringify(result, null, 2),
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

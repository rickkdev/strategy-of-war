const { chromium } = require("playwright"),
  fs = require("node:fs");
async function main() {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    const actions = [];
    p.on("pageerror", (e) => actions.push({ error: e.message }));
    await p.route("**/ui.js", async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
window.observe=()=>{
const g=game
const xy=c=>[board.getBoundingClientRect().left+x0+scale*c.x,board.getBoundingClientRect().top+y0+scaleY*c.y]
const a=g.lands.filter(c=>c.owner===1).sort((a,b)=>b.n-a.n)[0]
const state={map:g.stage,seconds:g.time,end:g.ends,level:g.factions[1].level}
if(!a||g.sweep||g.ends!==null)return state
const value=c=>(c.owner?29:0)+(c.star?13:0)-Math.hypot(a.x-c.x,a.y-c.y)*.085-c.n-(c.n+3>a.n*.75?65:0)
const dest=g.lands.filter(c=>c.owner!==1&&!g.units.some(u=>u.owner===1&&u.to===c&&u.n>c.n+3)).sort((a,b)=>value(b)-value(a))[0]
return dest&&a.n>=12?{...state,from:a.name,to:dest.name,points:[xy(a),xy(dest)]}:state}
`,
      });
    });
    await p.goto("http://127.0.0.1:18743/");
    for (const s of ["#new-game", "#ok", 'button[value="75"]'])
      await p.click(s);
    for (let i = 0; i < 130; i++) {
      await p.waitForTimeout(1200);
      const state = await p.evaluate(() => observe());
      actions.push(state);
      if (state.map === 2 || state.end === false) break;
      if (await p.isVisible("#skip")) await p.click("#skip");
      if (await p.isVisible("#choices button")) {
        const labels = await p.locator("#choices button").allInnerTexts();
        const fav =
          [
            "Rally",
            "Vanguard",
            "Recruiters",
            "Bloodlust",
            "Forced march",
            "Empire",
          ]
            .map((k) =>
              labels.findIndex((l) =>
                l.toLowerCase().includes(k.toLowerCase()),
              ),
            )
            .find((i) => i >= 0) ?? 0;
        state.card = labels[fav];
        await p.locator("#choices button").nth(fav).click();
        continue;
      }
      if (await p.isVisible("dialog[open]")) continue;
      if ((await p.isEnabled("#rally")) && (await p.isVisible("#rally"))) {
        await p.click("#rally");
        state.action = "rally";
        continue;
      }
      if (state.points) {
        const [a, z] = state.points;
        await p.mouse.move(...a, { steps: 5 });
        await p.mouse.down();
        await p.mouse.move(...z, { steps: 14 });
        await p.mouse.up();
        state.action = "drag";
      }
    }
    fs.writeFileSync(
      __dirname + "/live.json",
      JSON.stringify(actions, null, 2),
    );
    console.log(actions.length, actions.at(-1));
  } finally {
    await b.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

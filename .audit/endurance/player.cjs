const { chromium } = require("playwright"),
  fs = require("fs");
const wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  random = Math.random;
function display() {
  const proto = CanvasRenderingContext2D.prototype;
  let labels = [];
  for (const k of ["clearRect", "fillText"]) {
    const original = proto[k];
    proto[k] = function (...args) {
      const result = original.apply(this, args);
      if (this.canvas.id === "board") {
        if (k === "clearRect") labels = [];
        else {
          const [s, x, y] = args,
            m = this.getTransform(),
            b = this.canvas.getBoundingClientRect();
          const X =
              b.left +
              ((m.a * x + m.c * y + m.e) * b.width) / this.canvas.width,
            Y =
              b.top +
              ((m.b * x + m.d * y + m.f) * b.height) / this.canvas.height;
          if (
            X > 5 &&
            X < innerWidth - 5 &&
            Y > 5 &&
            Y < innerHeight - 5 &&
            this.globalAlpha > 0.65
          )
            labels.push({
              s: String(s),
              x: X,
              y: Y,
              color: this.strokeStyle,
              font: this.font,
            });
        }
      }
      return result;
    };
  }
  window.readDisplay = () =>
    labels.filter((l) => document.elementFromPoint(l.x, l.y)?.id === "board");
}
async function run(id, skill = 2, record = false, config = {}) {
  const dir = "raw/" + id;
  const resume=process.argv.includes('--resume')
  fs.mkdirSync(dir,{recursive:resume})
  const ctx=await chromium.launchPersistentContext(dir+'/isolated',{chromiumSandbox:true,headless:true,viewport:{width:1360,height:850}})
  if(!resume)fs.writeFileSync(dir+'/start',String(Date.now()))
  let checkpoint=resume?205:0,started=resume,lastShot=0
  const p = await ctx.newPage(),
    start = Number(fs.readFileSync(dir+"/start")),
    log = (type,data)=>{
      if(type==='view'||type==='waiting'||(type==='hud'&&Date.now()-lastHud<5000))return
      if(type==='hud')lastHud=Date.now()
      const line=JSON.stringify([Date.now()-start,type,data])+'\n'
      try{fs.appendFileSync(dir+'/log',line)}catch(e){if(e.code!=='ENOSPC')throw e;if(['map','defeat','stall','error'].includes(type))console.log(line)}
    };
  let lastHud=0
  let x = 0,
    y = 0,
    map = 0,
    last = "",
    opened = 0,
    orders = [],
    pct = 50;
  const pace = [1.85, 1.3, 1][skill];
  async function move(a, b) {
    const t =
      pace * (110 + Math.hypot(a - x, b - y) * 0.34) * (1 + random() * 0.35);
    const steps = Math.ceil(t / 35);
    for (let i = 1; i <= steps; i++) {
      let f = i / steps;
      await p.mouse.move(x + (a - x) * f, y + (b - y) * f);
      await wait(t / steps);
    }
    x = a;
    y = b;
  }
  async function click(b) {
    await move(b.x, b.y);
    await p.mouse.click(x, y, { delay: 75 });
    log("click", b.s);
  }
  try {
    log("config", config);
    let lastFit = 0,
      pending = null,
      lastMap = 0,
      stuck = Date.now();
    await p.addInitScript(display);
    await p.goto(config.url);
    await wait(900);
    for (;;) {
      await wait((275 + random() * 240) * pace);
      const v = await p.evaluate(() => {
        const txt = (s) => document.querySelector(s)?.innerText || "";
        const modal = [...document.querySelectorAll("dialog[open]")].at(-1);
        const buttons = [
          ...(modal || document).querySelectorAll("button"),
        ].flatMap((b) => {
          const r = b.getBoundingClientRect(),
            x = r.x + r.width / 2,
            y = r.y + r.height / 2;
          return !b.disabled &&
            r.width &&
            b.contains(document.elementFromPoint(x, y))
            ? [
                {
                  x,
                  y,
                  s: b.innerText,
                  id: b.id,
                  card: b.querySelector("strong")?.innerText,
                },
              ]
            : [];
        });
        return {
          clock: txt("#timer"),
          buttons,
          modal: modal?.innerText,
          truce: document.querySelector("#truce")?.getBoundingClientRect().width
            ? txt("#truce")
            : "",
          hud: txt("main"),
          news: txt("#news"),
          labels: modal ? [] : window.readDisplay(),
        };
      });
      const btn = (id) => v.buttons.find((b) => b.id === id);
      if(Date.now()-lastShot>1800000 || Date.now()-stuck>90000){
        await p.screenshot({path:dir+'/latest.jpg'}).catch(()=>{})
        lastShot=Date.now()
        if(Date.now()-stuck>90000){
          log('stall',v.modal||v.hud)
          stuck=Date.now()
          if(!v.modal&&!v.truce&&btn('fit'))await click(btn('fit'))
        }
      }
      if (v.modal) {
        if (v.modal !== last) {
          log("dialog", v.modal);
          last = v.modal;
        }
        if (/run ended/i.test(v.modal)) {
          await p.screenshot({ path: dir + "/end.jpg" }).catch(()=>{});
          log("defeat", v.modal);
          break;
        }
        if(btn('continue')&&started){
          if(map===0) pct=75;
          log('resume',btn('continue').s)
          await click(btn('continue'))
          continue
        }
        if(btn('save-exit')&&checkpoint===map&&map>0){
          await click(btn('save-exit'))
          await wait(850)
          continue
        }
        if (btn("resume")) {
          await click(btn("resume"));
          continue;
        }
        if (btn("new-game")&&!started) {
          started=true;
          await click(btn("new-game"));
          continue;
        }
        if (btn("skip")) {
          await click(btn("skip"));
          continue;
        }
        let cards = v.buttons.filter((b) => b.card && b.s.includes("✦"));
        if (cards.length === 3) {
          const weights = {
            offense: ["Vanguard", "Forced march", "Bloodlust"],
            defense: ["Fortress", "Hold the line", "Reinforcement"],
            economy: ["Recruiters", "Foundries", "Empire"],
          };
          const score = (b) =>
            (weights[config.style]?.includes(b.card) ? 1.65 : 1) *
            ({
              Vanguard: 11,
              Rally: 12,
              "Rally perk": 12,
              Recruiters: 9,
              "Forced march": 7,
              Bloodlust: 8,
              Empire: 6,
              Foundries: 5,
              Momentum: 4,
              "Hold the line": 5,
              Fortress: 3,
              Reinforcement: 2,
              "Scorched Earth": 2,
            }[b.card] || 3) *
            Math.pow(b.s.split("✦").length - 1, 0.78);
          await wait(800 + pace * random() * 850);
          await click(cards.sort((a, b) => score(b) - score(a))[0]);
          continue;
        }
        if (btn("ok") && !/Rolling|reveal/i.test(v.modal)) {
          await wait(650);
          await click(btn("ok"));
          orders = [];
          continue;
        }
        if (!cards.length) log("waiting", v.buttons);
        continue;
      }
      last = "";
      if (v.clock !== lastMap) {
        stuck = Date.now();
        lastMap = v.clock;
      }
      const stage = Number(v.hud.match(/map (\d+)/i)?.[1]);
      if (stage && stage !== map) {
        map = stage;
        opened = Date.now();
        log("map", map);
        orders = [];
      }
      if(map>0 && map%5===0 && checkpoint!==map && v.clock==='00:00' && btn('menu') && !v.truce){
        checkpoint=map
        await click(btn('menu'))
        continue
      }
      const lands = v.labels
        .filter((l) => /^(19|12)px Barlow/.test(l.font) && /^\d+$/.test(l.s))
        .map((l) => ({
          ...l,
          n: +l.s,
          blue: l.color === "#469aff",
          gray: l.color === "#a2b3c5",
        }));
      if (!orders.length && Date.now() - opened < 1800) log("view", v);
      if (pending) {
        let a = lands.find(
          (l) => Math.hypot(l.x - pending.a.x, l.y - pending.a.y) < 10,
        );
        if (a && a.n >= pending.a.n) {
          log("miss", pending);
          orders = orders.filter((o) => o !== pending);
        }
        pending = null;
      }
      log("hud", [
        map,
        v.hud.slice(0, 250),
        v.truce,
        v.news,
        v.clock,
        lands.length,
        lands.filter((l) => l.blue).length,
      ]);
      let resume = v.buttons.find((b) =>
        /resume battle|open legendary/i.test(b.s),
      );
      if (resume) {
        await click(resume);
        continue;
      }
      const mine = lands.filter((l) => l.blue).sort((a, b) => b.n - a.n);
      if (!mine.length) {
        if (!v.truce && btn("fit") && random() < 0.18) await click(btn("fit"));
        continue;
      }
      if (!v.truce) {
        const power = btn("rally") || btn("freeze");
        if (power) {
          await click(power);
          continue;
        }
      }
      const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
      const mark = (a, re) =>
        v.labels.some((l) => re.test(l.s) && dist(a, l) < 55);
      const home = mine.find((l) => mark(l, /DEFEND/));
      const wave = Number(v.hud.match(/Wave (\d)/)?.[1] || 1);
      const reserve = Math.max(
        100,
        Math.ceil((20 + 3 * map + 11 * wave) * 1.65),
      );
      let targetPct =
        home && !v.truce && home.n < reserve * 4
          ? 25
          : v.truce
            ? /toll/i.test(v.truce)
              ? 25
              : 75
            : 75;
      let preset = v.buttons.find((b) => b.s === targetPct + "%");
      if (preset && pct !== targetPct) {
        await click(preset);
        pct = targetPct;
        continue;
      }
      let now = Date.now();
      orders = orders.filter(
        (o) => now - o.t < Math.min(6000, 1000 + dist(o.a, o.b) * 13),
      );
      let options = [];
      for (let a of mine.slice(0, [3, 6, 10][skill])) {
        if (
          a.n < 9 ||
          orders.some((o) => dist(o.a, a) < 15 && now - o.t < 1400)
        )
          continue;
        if (v.truce) {
          if (a === home || mark(a, /DEFEND/)) continue;
          if (
            Number(v.truce.match(/You · (\d+) guards/)?.[1]) >=
            Math.max(45, 5 * map)
          )
            continue;
          if (
            /Gate (\d)/.test(v.truce) &&
            Number(v.truce.match(/Your bid (\d+)/)?.[1]) >
              Number(v.truce.match(/Costs (\d+)/)?.[1]) * 1.5
          )
            continue;
          if (!orders.some((o) => dist(o.a, a) < 15))
            options.push({ a, b: { x: 680, y: 410 }, score: a.n });
          continue;
        }
        if (home && mine.length > 1 && a === home && home.n < reserve * 1.35)
          continue;
        if (home && a !== home && home.n < reserve && a.n >= 17)
          options.push({ a, b: home, score: 55 + a.n * 0.1 });
        if (
          home === a &&
          mine.length === 1 &&
          a.n < reserve &&
          v.clock !== "00:00"
        )
          continue;
        for (let b of lands.filter((l) => !l.blue)) {
          if (orders.some((o) => dist(o.b, b) < 20)) continue;
          let d = dist(a, b),
            margin = (a.n * pct) / 100 - b.n * (b.gray ? 1 : 1.15),
            priority = v.labels.some(
              (l) => /CAPTURE|RETAKE/.test(l.s) && dist(l, b) < 60,
            );
          let score =
            (mark(b, /★/) ? 10 : 0) -
            d * 0.1 -
            b.n * 0.5 +
            Math.min(15, margin * 0.3) +
            (b.gray ? 0 : 24) +
            (priority ? 35 : 0) +
            Math.min(0, margin - 2) * 4;
          if (home === a && mine.length === 1 && v.clock === "00:00")
            score += 20;
          if (
            (home === a && mine.length === 1) ||
            margin > 0 ||
            (!b.gray && a.n >= 20)
          )
            options.push({ a, b, score });
        }
      }
      if (!options.length) {
        if (
          !v.truce &&
          lands.length === mine.length &&
          btn("fit") &&
          Date.now() - lastFit > 6500 &&
          /rivals? left|Crimson|Jade|Amber|Violet|Copper/.test(v.hud) &&
          !/Map conquered|Claiming neutral/.test(v.hud)
        ) {
          lastFit = Date.now();
          await click({ ...btn("fit"), s: "Fit map" });
        }
        continue;
      }
      const { a, b } = options.sort((a, b) => b.score - a.score)[0];
      const jitter = () => (random() - 0.5) * (random() < 0.035 ? 90 : 12);
      await move(a.x + jitter(), a.y + jitter());
      await p.mouse.down();
      await wait(85);
      await move(b.x + jitter(), b.y + jitter());
      await wait(60);
      await p.mouse.up();
      pending = { a, b, t: Date.now() };
      orders.push(pending);
      log("drag", [a, b, x, y]);
    }
  } catch (e) {
    log("error", String(e));
  } finally {
    await ctx.close();

  }
}
run('single',2,false,{url:'http://127.0.0.1:18745',stage:'fresh',style:'balanced',skill:2})

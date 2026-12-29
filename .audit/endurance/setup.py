from pathlib import Path
s=Path('../../.agents/skills/game-tester/scripts/player.cjs').read_text()
def replace(a,b,new):
 global s
 i=s.index(a);j=s.index(b,i);s=s[:i]+new+s[j:]
replace('  fs.mkdirSync(dir);','  const p = await ctx.newPage()',"""  const resume=process.argv.includes('--resume')
  fs.mkdirSync(dir,{recursive:resume})
  const ctx=await chromium.launchPersistentContext(dir+'/isolated',{chromiumSandbox:true,headless:true,viewport:{width:1360,height:850}})
  if(!resume)fs.writeFileSync(dir+'/start',String(Date.now()))
  let checkpoint=0,started=resume,lastShot=0
""")
s=s.replace('start = Date.now(),','start = Number(fs.readFileSync(dir+"/start")),')
replace('      if (Date.now() - stuck','      if (v.modal) {',"""      if(Date.now()-lastShot>60000 || Date.now()-stuck>90000){
        await p.screenshot({path:dir+'/latest.jpg'}).catch(()=>{})
        lastShot=Date.now()
        if(Date.now()-stuck>90000){
          log('stall',v.modal||v.hud)
          stuck=Date.now()
          if(!v.modal&&!v.truce&&btn('fit'))await click(btn('fit'))
        }
      }
""")
replace('        if (\n          map === config.target','        if (btn("resume"))',"""        if(btn('continue')&&started){
          log('resume',btn('continue').s)
          await click(btn('continue'))
          continue
        }
        if(btn('save-exit')&&checkpoint===map&&map>0){
          await click(btn('save-exit'))
          await wait(850)
          continue
        }
""")
s=s.replace('if (btn("new-game")) {','if (btn("new-game")&&!started) {\n          started=true;')
replace('      if (Date.now() - opened','      const lands =',"""      if(map>0 && map%5===0 && checkpoint!==map && v.clock==='00:00' && btn('menu') && !v.truce){
        checkpoint=map
        await click(btn('menu'))
        continue
      }
""")
s=s.replace('    await browser.close();','').split('module.exports = run;')[0]+"""run('single',2,false,{url:'http://127.0.0.1:18745',stage:'fresh',style:'balanced',skill:2})
"""
Path('player.cjs').write_text(s)

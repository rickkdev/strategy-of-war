p='play.cjs'
s=open(p).read().replace("let lastFit=0","let toggled=0,planning=false,mobilized=0,lastFit=0").replace("async function click(b)", """const focus=config.stage?.startsWith('only-')?config.stage.slice(5):''
 async function hit(l,s){
 if(!await l.isVisible())return false
 await l.scrollIntoViewIfNeeded({timeout:1500})
 const rect=await l.boundingBox()
 if(!rect)return false
 await click({x:rect.x+rect.width/2,y:rect.y+rect.height/2,s});await wait(370);return true
 }
 async function command(name){
 if(!await p.locator('#command-panel[open]').count())await hit(p.locator('#command-panel summary'),'Orders')
 const used=await hit(p.locator('#command-panel button:text-is("'+name+'")'),name)
 if(await p.locator('#command-panel[open]').count())await hit(p.locator('#command-panel summary'),'Close orders')
 return used
 }
 async function click(b)""")
s=s.replace("if(!v.truce&&map!==configured&&btn('logistics-button'))", """const toggle={sync:'Sync arrivals',repeat:'Repeat orders',war:'War room',intel:'Intelligence',tactics:'Plan orders'}[focus]
 if(!v.truce&&map!==toggled&&toggle){toggled=map;planning=await command(toggle)&&focus==='tactics';continue}
 if(planning&&v.hud.includes('Queued · 1')){await command('Resume');planning=false;continue}
 if(!v.truce&&focus==='mobilize'&&mine.length>=5&&map!==mobilized){mobilized=map;if(await command('Mobilize'))await click(mine.at(-1));continue}
 if(!v.truce&&map!==configured&&btn('logistics-button')&&(!['routes','advance'].includes(focus)||mine.length>=2))""")
s=s.replace("for(let [name,key] of [['Doctrine'", """if(focus==='protected')await hit(panel.locator('input[type=checkbox]'),'Protect garrison')
 if(['reserveDoctrine','regions'].includes(focus))await hit(panel.locator('input[type=range]').first(),'Adjust slider')
 const fields=focus==='strategic'?[['Reserve depot','End']]:focus==='rallyPoint'?[['Rally recruits','End']]:['routes','advance'].includes(focus)?[['Supply to','End']]:[['Doctrine'""").replace("['Standing order','r']]){","['Standing order','r']]\n for(let [name,key] of fields){")
s=s.replace("let now=Date.now()", """if(focus==='presets'&&pct===75&&toggled!==map){toggled=map;await command('Replace 50%');continue}
 let now=Date.now()""").replace("await click(a);await wait(300);await click(mine.find(l=>l!==a));await wait(340)", """if(focus==='smart'){await move(a.x,a.y);await p.mouse.dblclick(x,y,{delay:90});log('smart',a)}
 else if(focus==='box'){
 const c=mine.find(l=>l!==a)
 await move(Math.min(a.x,c.x)-12,Math.min(a.y,c.y)-12);await p.keyboard.down('Shift');await p.mouse.down();await wait(90);await move(Math.max(a.x,c.x)+12,Math.max(a.y,c.y)+12);await p.mouse.up();await p.keyboard.up('Shift');log('box',[a,c])
 }else if(focus==='regional'){await command('Frontline')}
 else {await click(a);await wait(300);await click(mine.find(l=>l!==a));await wait(340)}""")
s=s.replace("await move(b.x+jitter(),b.y+jitter());await wait(60);","await move(b.x+jitter(),b.y+jitter());if(focus==='planning'){await wait(300);log('preview',await p.locator('#hint').innerText())}await wait(60);")
open(p,'w').write(s)

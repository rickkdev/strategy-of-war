p='play.cjs'
s=open(p).read().replace('if(stage!==map)','if(stage&&stage!==map)').replace('let spent=',"let configured=0,grouped=0,pinned=0,spent=").replace("if(!orders.length&&Date.now()-opened<1800)","if(!orders.length&&Date.now()-opened<1800)").replace("if(!v.truce){\n const power", """if(!v.truce&&map!==configured&&btn('logistics-button')){
 configured=map;await click(btn('logistics-button'));await wait(700)
 const panel=p.locator('#logistics-panel')
 if(await panel.isVisible()){
 log('logistics',await panel.innerText())
 for(let [name,key] of [['Doctrine',v.hud.includes('Survival')?'d':'a'],['Region','1'],['Standing order','r']]){
 let l=panel.getByLabel(name,{exact:true})
 if(await l.count()){for(let i=0;i<18&&!await panel.locator('select:focus').evaluateAll((els,n)=>els.some(l=>l.getAttribute('aria-label')===n),name);i++)await p.keyboard.press('Tab',{delay:100})
 await p.keyboard.press(key);await wait(300);log('setting',[name,await l.inputValue()])}}
 const r=await panel.locator('button').boundingBox();await click({s:'Return to map',x:r.x+r.width/2,y:r.y+r.height/2})}
 continue}
 if(!v.truce&&mine.length>=3&&btn('pin')&&pinned!==map){pinned=map;await click(btn('pin'));await wait(420);await click(mine.at(-1));continue}
 if(!v.truce){
 const power""")
s=s.replace("if(v.truce){if(!orders", """if(v.truce){if(/Gate (\\d)/.test(v.truce)&&Number(v.truce.match(/Your bid (\\d+)/)?.[1])>Number(v.truce.match(/Costs (\\d+)/)?.[1])*1.5)continue
 if(!orders""")
s=s.replace('const jitter=','''if(!v.truce&&mine.length>=4&&grouped!==map&&!b.blue&&config.build?.some(([k])=>k==='Coordinated orders')){
 grouped=map
 await click(a);await wait(300);await click(mine.find(l=>l!==a));await wait(340)
 if(config.build.some(([k])=>k==='Control groups')){await p.keyboard.press('Control+1',{delay:100});await wait(350);await p.keyboard.press('1',{delay:100})}
 await click(b);log('group',[a,b]);await wait(250);await p.keyboard.press('Escape');continue}
 const jitter=''')
s=s.replace('if(map>=11&&lands.length>5','if(map>=10&&lands.length>5').replace('map>=15&&(dominant.size>=4','map>=15&&(dominant.size>=4').replace("log('stop',map>=50?", "log('dominance',[...dominant]);log('stop',map>=50?")
s=s.replace("if(Date.now()-opened>600000)","if(Date.now()-opened>900000)").replace('if(!mine.length)continue',"""if(!mine.length){if(!v.truce&&btn('fit')&&random()<.18)await click(btn('fit'));continue}""")
s=s.replace("if(margin>0", "if(margin>0")
open(p,'w').write(s)
p='batch.mjs'
s=open(p).read().replace("['fresh-01','earned-01','full-01'].includes(id)","false").replace("const order=keys||","const order=keys||").replace('for(let i=0;i<5;i++)for(const key of order)purchase(account,key)',"""if(stage==='250')purchase(account,'command')
 if(stage==='2500'){purchase(account,'quartermaster');purchase(account,'priority');purchase(account,'command')}
 for(let i=0;i<5;i++)for(const key of order)if(stage==='full'||keys||purchases[key].prices.length>1)purchase(account,key)
 if(!keys&&stage!=='full'&&account.coins)throw Error('underspend '+stage+' '+account.coins)""")
s=s.replace("if(fs.existsSync('raw/'+id))continue","if(fs.existsSync('raw/'+id))continue").replace("await Promise.all","if(!process.env.PREVIEW)await Promise.all")
open(p,'w').write(s)

p='play.cjs'
s=open(p).read().replace('setup={}',"config={}").replace('...setup','...config.setup').replace("await p.addInitScript(display)", """log('config',config);let spent=new Set(),pending=null,dominant=new Set(),lastMap=0,stuck=Date.now()
 await p.addInitScript(display)""").replace('document.querySelector(\'dialog[open]\')',"[...document.querySelectorAll('dialog[open]')].at(-1)").replace('return {buttons,','return {clock:txt("#timer"),buttons,')
s=s.replace('if(v.modal){',"""if(Date.now()-stuck>90000){log('stop','unresponsive screen');await p.screenshot({path:dir+'/stop.jpg'});break}
 if(v.modal){""").replace("if(btn('new-game'))", """if(/cleared/i.test(v.modal)&&map>=15&&(dominant.size>=4||map>=50)){log('stop',map>=50?'limit':'unbeaten');break}
 if(config.stage==='earned'&&map>0&&!spent.has(map)&&/Upgrade shop/i.test(v.modal)){
 spent.add(map);await click(v.buttons.find(b=>/upgrade shop/i.test(b.s)));await wait(500)
 const store=p.locator('#meta-store')
 async function press(l){await l.scrollIntoViewIfNeeded({timeout:3000});let r=await l.boundingBox();await wait(380);await click({x:r.x+r.width/2,y:r.y+r.height/2,s:await l.innerText()})}
 await press(store.locator('nav button').filter({hasText:'Military'}))
 for(let i=0;i<5;i++)for(let key of ['army','recruitment','speed','academy','fortune','defense','cooldown','industry','reinforcement','spoils']){
 const button=store.locator('[data-buy='+key+']')
 if(await button.isEnabled()){let price=await button.innerText();await press(button);log('buy',[key,price])}}
 await press(store.locator('button').first());continue}
 if(btn('new-game'))""").replace('const score=b=>(', """const weights={offense:['Vanguard','Forced march','Bloodlust'],defense:['Fortress','Hold the line','Reinforcement'],economy:['Recruiters','Foundries','Empire']}
 const score=b=>(weights[config.style]?.includes(b.card)?1.65:1)*(""")
s=s.replace("last=''\n const stage", """last=''
 if(v.clock!==lastMap){stuck=Date.now();lastMap=v.clock}
 const stage""").replace("if(!orders.length)log('view',v)","""if(!orders.length&&Date.now()-opened<1800)log('view',v)
 if(pending){let a=lands.find(l=>Math.hypot(l.x-pending.a.x,l.y-pending.a.y)<10)
 if(a&&a.n>=pending.a.n){log('miss',pending);orders=orders.filter(o=>o!==pending)}
 pending=null}
 if(map>=11&&lands.length>5&&lands.filter(l=>l.blue).length>=lands.length*.8&&!v.truce&&v.clock<'01:00')dominant.add(map)""").replace('v.truce,v.news','v.truce,v.news,v.clock,lands.length,lands.filter(l=>l.blue).length')
s=s.replace("let targetPct=", """const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const mark=(a,re)=>v.labels.some(l=>re.test(l.s)&&dist(a,l)<55)
 const home=mine.find(l=>mark(l,/DEFEND/))
 let targetPct=home&&!v.truce&&home.n<110?25:""").replace('let now=Date.now(),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)','let now=Date.now()')
s=s.replace("for(let b of lands.filter", """if(home&&mine.length>1&&a===home&&home.n<100)continue
 if(home&&a!==home&&home.n<85&&a.n>=17)options.push({a,b:home,score:55+a.n*.1})
 if(home===a&&mine.length===1&&a.n<75&&v.clock!=='00:00')continue
 for(let b of lands.filter""").replace('let score=-d','let score=(mark(b,/★/)?10:0)-d').replace('if(margin>0','if(home===a&&mine.length===1&&v.clock==="00:00")score+=20; if((home===a&&mine.length===1)||margin>0')
s=s.replace('orders.push({a,b,t:Date.now()})',"""pending={a,b,t:Date.now()};orders.push(pending)""")
open(p,'w').write(s)

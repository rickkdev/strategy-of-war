const {chromium}=require('playwright'),fs=require('fs')
const wait=ms=>new Promise(r=>setTimeout(r,ms)), random=Math.random
function display(){
 const proto=CanvasRenderingContext2D.prototype
 let labels=[]
 for(const k of ['clearRect','fillText']){
 const original=proto[k]
 proto[k]=function(...args){
 const result=original.apply(this,args)
 if(this.canvas.id==='board'){
 if(k==='clearRect')labels=[]
 else{
 const [s,x,y]=args,m=this.getTransform(),b=this.canvas.getBoundingClientRect()
 const X=b.left+(m.a*x+m.c*y+m.e)*b.width/this.canvas.width,Y=b.top+(m.b*x+m.d*y+m.f)*b.height/this.canvas.height
 if(X>5&&X<innerWidth-5&&Y>5&&Y<innerHeight-5&&this.globalAlpha>.65)labels.push({s:String(s),x:X,y:Y,color:this.strokeStyle,font:this.font})
 }}
 return result
 }}
 window.readDisplay=()=>labels.filter(l=>document.elementFromPoint(l.x,l.y)?.id==='board')
}
async function run(id,skill=2,record=false,config={}){
 const dir='raw/'+id;fs.mkdirSync(dir)
 const browser=await chromium.launch({chromiumSandbox:true}),ctx=await browser.newContext({viewport:{width:1360,height:850},recordVideo:record?{dir,size:{width:1088,height:680}}:undefined,...config.setup})
 const p=await ctx.newPage(),start=Date.now(),log=(type,data)=>fs.appendFileSync(dir+'/log',JSON.stringify([Date.now()-start,type,data])+'\n')
 let x=0,y=0,map=0,last='',opened=0,orders=[],pct=50
 const pace=[1.85,1.3,1][skill]
 async function move(a,b){
 const t=pace*(110+Math.hypot(a-x,b-y)*.34)*(1+random()*.35)
 const steps=Math.ceil(t/35)
 for(let i=1;i<=steps;i++){let f=i/steps;await p.mouse.move(x+(a-x)*f,y+(b-y)*f);await wait(t/steps)}
 x=a;y=b
 }
 const focus=config.stage?.startsWith('only-')?config.stage.slice(5):''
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
 async function click(b){await move(b.x,b.y);await p.mouse.click(x,y,{delay:75});log('click',b.s)}
 try{
 log('config',{...config,version:5});let toggled=0,planning=false,mobilized=0,lastFit=0,configured=0,grouped=0,pinned=0,spent=new Set(),pending=null,dominant=new Set(),lastMap=0,stuck=Date.now()
 await p.addInitScript(display);await p.goto('http://127.0.0.1:18743');await wait(900)
 for(;;){
 await wait((275+random()*240)*pace)
 const v=await p.evaluate(()=>{
 const txt=s=>document.querySelector(s)?.innerText||''
 const modal=[...document.querySelectorAll('dialog[open]')].at(-1)
 const buttons=[...(modal||document).querySelectorAll('button')].flatMap(b=>{
 const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
 return !b.disabled&&r.width&&b.contains(document.elementFromPoint(x,y))?[{x,y,s:b.innerText,id:b.id,card:b.querySelector('strong')?.innerText}]:[]})
 return {clock:txt("#timer"),buttons,modal:modal?.innerText,truce:document.querySelector('#truce')?.getBoundingClientRect().width?txt('#truce'):'',hud:txt('main'),news:txt('#news'),labels:modal?[]:window.readDisplay()}
 })
 const btn=id=>v.buttons.find(b=>b.id===id)
 if(Date.now()-stuck>90000){log('stop','unresponsive screen');await p.screenshot({path:dir+'/stop.jpg'});break}
 if(v.modal){
 if(v.modal!==last){log('dialog',v.modal);last=v.modal}
 if(/run ended/i.test(v.modal)){await p.screenshot({path:dir+'/end.jpg'});log('defeat',v.modal);break}
 if(/cleared/i.test(v.modal)&&map>=15&&((!config.extended&&dominant.size>=4)||map>=50)){log('dominance',[...dominant]);log('stop',map>=50?'limit':'unbeaten');break}
 if(config.stage==='earned'&&map>0&&!spent.has(map)&&/Upgrade shop/i.test(v.modal)){
 spent.add(map);await click(v.buttons.find(b=>/upgrade shop/i.test(b.s)));await wait(500)
 const store=p.locator('#meta-store')
 async function press(l){await l.scrollIntoViewIfNeeded({timeout:3000});let r=await l.boundingBox();await wait(380);await click({x:r.x+r.width/2,y:r.y+r.height/2,s:await l.innerText()})}
 await press(store.locator('nav button').filter({hasText:'Military'}))
 for(let i=0;i<5;i++)for(let key of ['army','recruitment','speed','academy','fortune','defense','cooldown','industry','reinforcement','spoils']){
 const button=store.locator('[data-buy='+key+']')
 if(await button.isEnabled()){let price=await button.innerText();await press(button);log('buy',[key,price])}}
 await press(store.locator('button').first());continue}
 if(btn('resume')){await click(btn('resume'));continue}
 if(btn('new-game')){await click(btn('new-game'));continue}
 if(btn('skip')){await click(btn('skip'));continue}
 let cards=v.buttons.filter(b=>b.card&&b.s.includes('✦'))
 if(cards.length===3){
 const weights={offense:['Vanguard','Forced march','Bloodlust'],defense:['Fortress','Hold the line','Reinforcement'],economy:['Recruiters','Foundries','Empire']}
 const score=b=>(weights[config.style]?.includes(b.card)?1.65:1)*({'Vanguard':11,'Rally':12,'Rally perk':12,'Recruiters':9,'Forced march':7,'Bloodlust':8,'Empire':6,'Foundries':5,'Momentum':4,'Hold the line':5,'Fortress':3,'Reinforcement':2,'Scorched Earth':2}[b.card]||3)*Math.pow(b.s.split('✦').length-1,.78)
 await wait(800+pace*random()*850);await click(cards.sort((a,b)=>score(b)-score(a))[0]);continue}
 if(btn('ok')&&!/Rolling|reveal/i.test(v.modal)){await wait(650);await click(btn('ok'));orders=[];continue}
 if(!cards.length)log('waiting',v.buttons);continue
 }
 last=''
 if(v.clock!==lastMap){stuck=Date.now();lastMap=v.clock}
 const stage=Number(v.hud.match(/map (\d+)/i)?.[1])
 if(stage&&stage!==map){map=stage;opened=Date.now();log('map',map);orders=[]}
 if(Date.now()-opened>(config.extended?1800000:900000)){log('stop','watchdog');break}
 const lands=v.labels.filter(l=>/^(19|12)px Barlow/.test(l.font)&&/^\d+$/.test(l.s)).map(l=>({...l,n:+l.s,blue:l.color==='#469aff',gray:l.color==='#a2b3c5'}))
 if(!orders.length&&Date.now()-opened<1800)log('view',v)
 if(pending){let a=lands.find(l=>Math.hypot(l.x-pending.a.x,l.y-pending.a.y)<10)
 if(a&&a.n>=pending.a.n){log('miss',pending);orders=orders.filter(o=>o!==pending)}
 pending=null}
 if(map>=10&&lands.length>5&&lands.filter(l=>l.blue).length>=lands.length*.8&&!v.truce&&v.clock<'01:00')dominant.add(map)
 log('hud',[map,v.hud.slice(0,250),v.truce,v.news,v.clock,lands.length,lands.filter(l=>l.blue).length])
 let resume=v.buttons.find(b=>/resume battle|open legendary/i.test(b.s))
 if(resume){await click(resume);continue}
 const mine=lands.filter(l=>l.blue).sort((a,b)=>b.n-a.n)
 if(!mine.length){if(!v.truce&&btn('fit')&&random()<.18)await click(btn('fit'));continue}
 const toggle={sync:'Sync arrivals',repeat:'Repeat orders',war:'War room',intel:'Intelligence',tactics:'Plan orders'}[focus]
 if(!v.truce&&map!==toggled&&toggle){toggled=map;planning=await command(toggle)&&focus==='tactics';continue}
 if(planning&&v.hud.includes('Queued · 1')){await command('Resume');planning=false;continue}
 if(!v.truce&&focus==='mobilize'&&mine.length>=5&&map!==mobilized){mobilized=map;if(await command('Mobilize'))await click(mine.at(-1));continue}
 if(!v.truce&&map!==configured&&btn('logistics-button')&&(!['routes','advance'].includes(focus)||mine.length>=2)){
 configured=map;await click(btn('logistics-button'));await wait(700)
 const panel=p.locator('#logistics-panel')
 if(await panel.isVisible()){
 log('logistics',await panel.innerText())
 if(focus==='protected')await hit(panel.locator('input[type=checkbox]'),'Protect garrison')
 if(['reserveDoctrine','regions'].includes(focus))await hit(panel.locator('input[type=range]').first(),'Adjust slider')
 const fields=focus==='strategic'?[['Reserve depot','End']]:focus==='rallyPoint'?[['Rally recruits','End']]:['routes','advance'].includes(focus)?[['Supply to','End']]:[['Doctrine',v.hud.includes('Survival')?'d':'a'],['Region','1'],['Standing order','r']]
 for(let [name,key] of fields){
 let l=panel.getByLabel(name,{exact:true})
 if(await l.count()){for(let i=0;i<18&&!await panel.locator('select:focus').evaluateAll((els,n)=>els.some(l=>l.getAttribute('aria-label')===n),name);i++)await p.keyboard.press('Tab',{delay:100})
 await p.keyboard.press(key);await wait(300);log('setting',[name,await l.inputValue()])}}
 const r=await panel.locator('button').boundingBox();await click({s:'Return to map',x:r.x+r.width/2,y:r.y+r.height/2})}
 continue}
 if(!v.truce&&mine.length>=3&&btn('pin')&&pinned!==map){pinned=map;await click(btn('pin'));await wait(420);await click(mine.at(-1));continue}
 if(!v.truce){
 const power=btn('rally')||btn('freeze')
 if(power){await click(power);continue}}
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const mark=(a,re)=>v.labels.some(l=>re.test(l.s)&&dist(a,l)<55)
 const home=mine.find(l=>mark(l,/DEFEND/))
 const wave=Number(v.hud.match(/Wave (\d)/)?.[1]||1)
 const reserve=Math.max(100,Math.ceil((20+3*map+11*wave)*1.65))
 let targetPct=home&&!v.truce&&home.n<reserve*4?25:v.truce?(/toll/i.test(v.truce)?25:75):75
 let preset=v.buttons.find(b=>b.s===targetPct+'%')
 if(preset&&pct!==targetPct){await click(preset);pct=targetPct;continue}
 if(focus==='presets'&&pct===75&&toggled!==map){toggled=map;await command('Replace 50%');continue}
 let now=Date.now()
 orders=orders.filter(o=>now-o.t<Math.min(6000,1000+dist(o.a,o.b)*13))
 let options=[]
 for(let a of mine.slice(0,[3,6,10][skill])){
 if(a.n<9||orders.some(o=>dist(o.a,a)<15&&now-o.t<1400))continue
 if(v.truce){
 if(a===home||mark(a,/DEFEND/))continue
 if(Number(v.truce.match(/You · (\d+) guards/)?.[1])>=Math.max(45,5*map))continue
 if(/Gate (\d)/.test(v.truce)&&Number(v.truce.match(/Your bid (\d+)/)?.[1])>Number(v.truce.match(/Costs (\d+)/)?.[1])*1.5)continue
 if(!orders.some(o=>dist(o.a,a)<15))options.push({a,b:{x:680,y:410},score:a.n});continue}
 if(home&&mine.length>1&&a===home&&home.n<reserve*1.35)continue
 if(home&&a!==home&&home.n<reserve&&a.n>=17)options.push({a,b:home,score:55+a.n*.1})
 if(home===a&&mine.length===1&&a.n<reserve&&v.clock!=='00:00')continue
 for(let b of lands.filter(l=>!l.blue)){
 if(orders.some(o=>dist(o.b,b)<20))continue
 let d=dist(a,b),margin=a.n*pct/100-b.n*(b.gray?1:1.15),priority=v.labels.some(l=>/CAPTURE|RETAKE/.test(l.s)&&dist(l,b)<60)
 let score=(mark(b,/★/)?10:0)-d*.1-b.n*.5+Math.min(15,margin*.3)+(b.gray?0:24)+(priority?35:0)+Math.min(0,margin-2)*4
 if(home===a&&mine.length===1&&v.clock==="00:00")score+=20; if((home===a&&mine.length===1)||margin>0||(!b.gray&&a.n>=20))options.push({a,b,score})
 }}
 if(!options.length){
 if(!v.truce&&lands.length===mine.length&&btn('fit')&&Date.now()-lastFit>6500&&/rivals? left|Crimson|Jade|Amber|Violet|Copper/.test(v.hud)&&!/Map conquered|Claiming neutral/.test(v.hud)){
 lastFit=Date.now();await click({...btn('fit'),s:'Fit map'})
 }
 continue
 }
 const {a,b}=options.sort((a,b)=>b.score-a.score)[0]
 if(!v.truce&&!home&&mine.length>=4&&grouped!==map&&!b.blue&&config.build?.some(([k])=>k==='Coordinated orders')){
 grouped=map
 if(focus==='smart'){await move(a.x,a.y);await p.mouse.dblclick(x,y,{delay:90});log('smart',a)}
 else if(focus==='box'){
 const c=mine.find(l=>l!==a)
 await move(Math.min(a.x,c.x)-12,Math.min(a.y,c.y)-12);await p.keyboard.down('Shift');await p.mouse.down();await wait(90);await move(Math.max(a.x,c.x)+12,Math.max(a.y,c.y)+12);await p.mouse.up();await p.keyboard.up('Shift');log('box',[a,c])
 }else if(focus==='regional'){await command('Frontline')}
 else {await click(a);await wait(300);await click(mine.find(l=>l!==a));await wait(340)}
 if(config.build.some(([k])=>k==='Control groups')){await p.keyboard.press('Control+1',{delay:100});await wait(350);await p.keyboard.press('1',{delay:100})}
 await click(b);log('group',[a,b]);await wait(250);continue}
 const jitter=()=> (random()-.5)*(random()<.035?90:12)
 await move(a.x+jitter(),a.y+jitter());await p.mouse.down();await wait(85);await move(b.x+jitter(),b.y+jitter());if(focus==='planning'){await wait(300);log('preview',await p.locator('#hint').innerText())}await wait(60);await p.mouse.up()
 pending={a,b,t:Date.now()};orders.push(pending);log('drag',[a,b,x,y])
 }
 }catch(e){log('error',String(e))}finally{await ctx.close();await browser.close()}
}
module.exports=run
if(require.main===module)run(process.argv[2],+process.argv[3],!!process.argv[4])

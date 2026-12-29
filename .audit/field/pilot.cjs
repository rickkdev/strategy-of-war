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
async function run(id,skill=2,record=false,setup={}){
 const dir='raw/'+id;fs.mkdirSync(dir)
 const browser=await chromium.launch({chromiumSandbox:true}),ctx=await browser.newContext({viewport:{width:1360,height:850},recordVideo:record?{dir,size:{width:1088,height:680}}:undefined,...setup})
 const p=await ctx.newPage(),start=Date.now(),log=(type,data)=>fs.appendFileSync(dir+'/log',JSON.stringify([Date.now()-start,type,data])+'\n')
 let x=0,y=0,map=0,last='',opened=0,orders=[],pct=50
 const pace=[1.85,1.3,1][skill]
 async function move(a,b){
 const t=pace*(110+Math.hypot(a-x,b-y)*.34)*(1+random()*.35)
 const steps=Math.ceil(t/35)
 for(let i=1;i<=steps;i++){let f=i/steps;await p.mouse.move(x+(a-x)*f,y+(b-y)*f);await wait(t/steps)}
 x=a;y=b
 }
 async function click(b){await move(b.x,b.y);await p.mouse.click(x,y,{delay:75});log('click',b.s)}
 try{
 await p.addInitScript(display);await p.goto('http://127.0.0.1:18743');await wait(900)
 for(;;){
 await wait((275+random()*240)*pace)
 const v=await p.evaluate(()=>{
 const txt=s=>document.querySelector(s)?.innerText||''
 const modal=document.querySelector('dialog[open]')
 const buttons=[...(modal||document).querySelectorAll('button')].flatMap(b=>{
 const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
 return !b.disabled&&r.width&&b.contains(document.elementFromPoint(x,y))?[{x,y,s:b.innerText,id:b.id,card:b.querySelector('strong')?.innerText}]:[]})
 return {buttons,modal:modal?.innerText,truce:document.querySelector('#truce')?.getBoundingClientRect().width?txt('#truce'):'',hud:txt('main'),news:txt('#news'),labels:modal?[]:window.readDisplay()}
 })
 const btn=id=>v.buttons.find(b=>b.id===id)
 if(v.modal){
 if(v.modal!==last){log('dialog',v.modal);last=v.modal}
 if(/run ended/i.test(v.modal)){await p.screenshot({path:dir+'/end.jpg'});log('defeat',v.modal);break}
 if(btn('new-game')){await click(btn('new-game'));continue}
 if(btn('skip')){await click(btn('skip'));continue}
 let cards=v.buttons.filter(b=>b.card&&b.s.includes('✦'))
 if(cards.length===3){
 const score=b=>({'Vanguard':11,'Rally':12,'Rally perk':12,'Recruiters':9,'Forced march':7,'Bloodlust':8,'Empire':6,'Foundries':5,'Momentum':4,'Hold the line':5,'Fortress':3,'Reinforcement':2,'Scorched Earth':2}[b.card]||3)*Math.pow(b.s.split('✦').length-1,.78)
 await wait(800+pace*random()*850);await click(cards.sort((a,b)=>score(b)-score(a))[0]);continue}
 if(btn('ok')&&!/Rolling|reveal/i.test(v.modal)){await wait(650);await click(btn('ok'));orders=[];continue}
 if(!cards.length)log('waiting',v.buttons);continue
 }
 last=''
 const stage=Number(v.hud.match(/map (\d+)/i)?.[1])
 if(stage!==map){map=stage;opened=Date.now();log('map',map);orders=[]}
 if(Date.now()-opened>600000){log('stop','watchdog');break}
 const lands=v.labels.filter(l=>/^(19|12)px Barlow/.test(l.font)&&/^\d+$/.test(l.s)).map(l=>({...l,n:+l.s,blue:l.color==='#469aff',gray:l.color==='#a2b3c5'}))
 if(!orders.length)log('view',v)
 log('hud',[map,v.hud.slice(0,250),v.truce,v.news])
 let resume=v.buttons.find(b=>/resume battle|open legendary/i.test(b.s))
 if(resume){await click(resume);continue}
 const mine=lands.filter(l=>l.blue).sort((a,b)=>b.n-a.n)
 if(!mine.length)continue
 if(!v.truce){
 const power=btn('rally')||btn('freeze')
 if(power){await click(power);continue}}
 let targetPct=v.truce?(/toll/i.test(v.truce)?25:75):75
 let preset=v.buttons.find(b=>b.s===targetPct+'%')
 if(preset&&pct!==targetPct){await click(preset);pct=targetPct;continue}
 let now=Date.now(),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 orders=orders.filter(o=>now-o.t<Math.min(6000,1000+dist(o.a,o.b)*13))
 let options=[]
 for(let a of mine.slice(0,[3,6,10][skill])){
 if(a.n<9||orders.some(o=>dist(o.a,a)<15&&now-o.t<1400))continue
 if(v.truce){if(!orders.some(o=>dist(o.a,a)<15))options.push({a,b:{x:680,y:410},score:a.n});continue}
 for(let b of lands.filter(l=>!l.blue)){
 if(orders.some(o=>dist(o.b,b)<20))continue
 let d=dist(a,b),margin=a.n*pct/100-b.n*(b.gray?1:1.15),priority=v.labels.some(l=>/CAPTURE|RETAKE/.test(l.s)&&dist(l,b)<60)
 let score=-d*.1-b.n*.5+Math.min(15,margin*.3)+(b.gray?0:24)+(priority?35:0)+Math.min(0,margin-2)*4
 if(margin>0||(!b.gray&&a.n>=20))options.push({a,b,score})
 }}
 if(!options.length)continue
 const {a,b}=options.sort((a,b)=>b.score-a.score)[0]
 const jitter=()=> (random()-.5)*(random()<.035?90:12)
 await move(a.x+jitter(),a.y+jitter());await p.mouse.down();await wait(85);await move(b.x+jitter(),b.y+jitter());await wait(60);await p.mouse.up()
 orders.push({a,b,t:Date.now()});log('drag',[a,b,x,y])
 }
 }catch(e){log('error',String(e))}finally{await ctx.close();await browser.close()}
}
module.exports=run
if(require.main===module)run(process.argv[2],+process.argv[3],!!process.argv[4])

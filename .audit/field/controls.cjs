const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
let b=await chromium.launch({chromiumSandbox:true}),p=await b.newPage({viewport:{width:1360,height:850},...require('./jobs.json').find(j=>j.id==='full-01').config.setup});p.setDefaultTimeout(4500)
let x=0,y=0
const pause=ms=>p.waitForTimeout(ms)
async function move(a,b){let steps=6+Math.round(Math.hypot(a-x,b-y)/43);for(let i=1;i<=steps;i++){await p.mouse.move(x+(a-x)*i/steps,y+(b-y)*i/steps);await pause(18)}x=a;y=b}
async function tap(s){
 let el=p.locator(s).first();await el.waitFor({state:'visible'});await el.scrollIntoViewIfNeeded();await pause(350)
 let r=await el.boundingBox();await move(r.x+r.width/2,r.y+r.height/2);console.log(await el.innerText());await p.mouse.click(x,y,{delay:90});await pause(220)}
async function snap(key){await pause(400);await p.screenshot({path:'lab/'+key+'-result.jpg'});fs.writeFileSync('lab/'+key+'-result.txt',await p.locator('body').innerText())}
async function order(s){if(!await p.locator('#command-panel[open]').count())await tap('#command-panel summary');await tap('#command-panel button:text-is("'+s+'")')}
async function drag(a,b,c,d){await move(a,b);await p.mouse.down();await pause(110);await move(c,d);await pause(200);await p.mouse.up()}
try{
await p.goto('http://127.0.0.1:18743');for(let s of ['#new-game','#ok','#presets button[value="75"]'])await tap(s)
for(let s of ['Sync arrivals','Repeat orders','War room','Intelligence','Replace 25%','Plan orders'])await order(s)
await drag(363,320,508,200);await snap('queued');await order('Resume');await pause(3600)
if(await p.locator('#skip:enabled').count())await tap('#skip')
if(await p.locator('#choices button:enabled').count()){
 const cards=await p.locator('#choices button strong').allInnerTexts()
 const score=s=>['Vanguard','Rally perk','Recruiters','Bloodlust','Forced march','Empire','Hold the line','Momentum','Foundries','Fortress','Reinforcement','Scorched Earth'].indexOf(s)
 const best=cards.sort((a,b)=>score(a)-score(b))[0];await tap('#choices button:has-text("'+best+'")')}
await order('Plan orders');await tap('#logistics-button')
for(let [n,k] of [['Doctrine','o'],['Rally recruits','f'],['Reserve depot','w'],['Region','2'],['Standing order','r'],['Supply to','w']]){
 const sel=p.getByLabel(n,{exact:true});if(!await sel.count())continue
 for(let i=0;i<20&&!await p.locator('select:focus').evaluateAll((els,n)=>els.some(l=>l.getAttribute('aria-label')===n),n);i++)await p.keyboard.press('Tab',{delay:85})
 await p.keyboard.type(k);await pause(260);console.log(n,await sel.inputValue())
}
await tap('#logistics-panel input[type=checkbox]');await tap('#logistics-panel input[type=range]');await p.keyboard.press('ArrowLeft');await snap('logistics');await tap('#logistics-panel button')
await tap('#pin');await move(508,200);await p.mouse.click(x,y,{delay:85});await pause(360)
await p.keyboard.down('Shift');await drag(304,140,535,350);await p.keyboard.up('Shift');await p.keyboard.press('Control+1',{delay:120});await pause(450);await p.keyboard.press('1',{delay:110});await snap('group')
await move(590,320);await p.mouse.click(x,y,{delay:80});await pause(450);await move(363,320);await p.mouse.dblclick(x,y,{delay:95});await snap('smart')
await order('Interior');await snap('interior');await order('Mobilize');await move(508,200);await p.mouse.click(x,y,{delay:100});await snap('mobilize');await order('Resume');await pause(1400);await snap('orders')
}catch(e){console.error(e);await snap('control-error')}finally{await b.close()}
})()

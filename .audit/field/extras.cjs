const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
let b=await chromium.launch({chromiumSandbox:true}),p=await b.newPage({viewport:{width:1360,height:850}});p.setDefaultTimeout(5000)
async function tap(s){
 let el=p.locator(s).first();await el.waitFor({state:'visible'});await p.waitForTimeout(600)
 let r=await el.boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2,{steps:18});await p.waitForTimeout(300);await p.mouse.down();await p.waitForTimeout(90);await p.mouse.up()}
async function snap(key){await p.waitForTimeout(850);await p.screenshot({path:'lab/'+key+'-result.jpg'});fs.writeFileSync('lab/'+key+'-result.txt',await p.locator('body').innerText())}
try{
await p.goto('http://127.0.0.1:18743');for(let s of ['#new-game','#ok','#debug summary','#jump-ten'])await tap(s)
await snap('jump');await tap('#world');await snap('world');await tap('#debug summary');await tap('#replay');await tap('#skip');await snap('roll');await tap('#reroll');await tap('#skip');await snap('reroll')
}finally{await b.close()}
})()

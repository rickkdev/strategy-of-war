const {chromium}=require('playwright'),fs=require('fs')
const dir='lab';fs.mkdirSync(dir,{recursive:true})
async function test(browser,key){
 const p=await browser.newPage({viewport:{width:1360,height:850}});p.setDefaultTimeout(6500)
 let x=0,y=0;const pause=ms=>p.waitForTimeout(ms)
 async function move(a,b){const n=10+Math.round(Math.hypot(a-x,b-y)/55);for(let i=1;i<=n;i++){await p.mouse.move(x+(a-x)*i/n,y+(b-y)*i/n);await pause(17)}x=a;y=b}
 async function tap(s){const l=p.locator(s).first();await l.waitFor({state:'visible'});await l.scrollIntoViewIfNeeded();const r=await l.boundingBox();await pause(370);await move(r.x+r.width/2,r.y+r.height/2);await p.mouse.click(x,y,{delay:90})}
 async function snap(tag){await pause(400);const path=dir+'/'+key+'-'+tag;await p.screenshot({path:path+'.jpg',quality:78});fs.writeFileSync(path+'.txt',await p.locator('body').innerText())}
 async function drag(a,b,c,d){await move(a,b);await p.mouse.down();await pause(100);await move(c,d);await pause(150);await p.mouse.up()}
 try{
 await p.goto('http://127.0.0.1:18743');await tap('#title-debug')
 await tap('[data-test="'+(typeof key==='number'||key==='defeat'?'lab':key.split('-')[0])+'"]')
 if(typeof key==='number'||key==='defeat'){
 if(key!=='defeat'){await tap('[data-grant="'+key+'"]');await snap('grant')}
 const mode=key==='defeat'?7:key===26?1:[9,14,27].includes(key)?2:key===29?4:[25,28].includes(key)?0:3
 await tap('#lab input[type=search]');for(let i=0;i<15&&!await p.locator('#lab select:focus').count();i++)await p.keyboard.press('Tab',{delay:100});await pause(300);await p.keyboard.type(['Hero','Mage','Fall','Five','The Dev','Crown','The Toll','Enemy'][mode],{delay:85});await p.keyboard.press('Tab');await pause(300);let selected=await p.locator('#lab select').inputValue();console.log(key,mode,selected);if(selected!==['duel','ward','rescue','chain','devourer','crownwatch','toll','defeat'][mode])throw Error('wrong setup');await tap('[data-action=setup]')
 if(!mode)await drag(365,320,950,203)
 }
 await snap('start')
 if(key==='duel'){await move(363,320);await p.mouse.down();await move(952,203);await snap('archer');await move(363,320);await p.mouse.up();await move(396,291);await p.mouse.click(x,y,{delay:90});await move(363,320);await p.mouse.down();await move(952,203);await snap('soldier');await p.mouse.up()}
 if(/^(devourer|toll|crownwatch)/.test(key)||key===29){
 if(/late/.test(key))await pause(8500)
 await tap('#presets button[value="'+(/100/.test(key)?100:key==='toll'?25:50)+'"]');await drag(365,320,680,410)
 if(key==='toll'){await pause(10000);await drag(365,320,680,410);await pause(9500);await drag(365,320,680,410)}
 await pause(key==='toll'?12000:44000)
 }
 await pause(2500)
 if(await p.locator('#skip:visible:enabled').count())await tap('#skip')
 await snap('result')
 if(await p.locator('#choices button:enabled').count()){await pause(900);await tap('#choices button:enabled');await snap('picked')}
 }catch(e){console.log(key,String(e));await snap('error')}finally{await p.context().close()}
}
;(async()=>{const browser=await chromium.launch({chromiumSandbox:true});const list=['defeat',4,26,27,30,'devourer-100','crownwatch','toll','devourer-50','crownwatch-late',...Array.from({length:30},(_,i)=>i+1).filter(i=>![4,26,27,30].includes(i))]
await Promise.all([1,2].map(async()=>{while(list.length)await test(browser,list.shift())}));await browser.close()})()

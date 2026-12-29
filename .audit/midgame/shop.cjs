const {chromium}=require('../field/node_modules/playwright')
const path=require('node:path')
;(async()=>{
 const b=await chromium.launch()
 try{
 const p=await b.newPage({viewport:{width:1440,height:900}})
 p.setDefaultTimeout(4000)
 p.on('pageerror',console.error)
 await p.route('**/*',r=>{
 const u=new URL(r.request().url()),file=path.join(process.cwd(),u.pathname==='/'?'index.html':u.pathname)
 return u.origin==='http://127.0.0.1'&&file.startsWith(process.cwd()+'/')?r.fulfill({path:file}):r.abort()})
 await p.goto('http://127.0.0.1/')
 for(const s of ['#new-game','#ok','#debug summary','#jump-ten','#debug summary','#debug-meta','[data-action=store]','#meta-store nav button:last-child']) await p.locator(s).click()
 const item=p.locator('#meta-store article').filter({hasText:'Starting army'})
 console.log(await item.innerText())
 await item.locator('input').check()
 console.log('enabled',await item.locator('input').isChecked())
 await item.locator('input').uncheck()
 console.log('disabled',!(await item.locator('input').isChecked()))
 }finally{await b.close()}
})()

import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
import {purchases,purchase,profile} from '../../progression.js'
import fs from 'node:fs'
const jobs=[]
function job(stage,i,officer=0,keys){
 const skill=[2,1,0][i%3],style=['balanced','offense','economy','defense'][i%4]
 const config={stage,skill,style,officer}
 const id=stage+'-'+String(i+1).padStart(2,'0')
 if(!['fresh','earned'].includes(stage)){
 const budget=stage==='full'?100000:Number(stage)||100000
 const account=profile(JSON.stringify({coins:budget}))
 const preferences={offense:'army speed cooldown',economy:'recruitment academy fortune industry',defense:'army defense recruitment reinforcement',balanced:'army recruitment speed academy'}
 const order=keys|| (stage==='full'?Object.keys(purchases):[...new Set((preferences[style]+' army speed recruitment academy defense fortune cooldown industry reinforcement spoils command quartermaster').split(' '))])
 if(stage==='250')purchase(account,'command')
 if(stage==='2500'){purchase(account,'quartermaster');purchase(account,'priority');purchase(account,'command')}
 if(keys||stage==='full'){for(let i=0;i<5;i++)for(const key of order)purchase(account,key)}
 else {
 let plans=new Map([[0,{score:0,items:[]}]])
 for(const [j,key] of order.filter(k=>purchases[k].prices.length>1).entries()){
 const prev=new Map(plans)
 for(const [spent,plan] of prev){
 let total=spent,score=plan.score,items=[...plan.items]
 for(const price of purchases[key].prices){
 total+=price;score+=12-j;items.push(key)
 if(total<=account.coins&&score>(plans.get(total)?.score??0))plans.set(total,{score,items:[...items]})
 }}}
 for(const key of plans.get(account.coins).items)purchase(account,key)
 }
 if(!keys&&stage!=='full'&&account.coins)throw Error('underspend '+stage+' '+account.coins)
 config.cost=budget-account.coins;account.coins=0
 config.build=Object.entries(account.ranks).filter(([k,v])=>v).map(([k,v])=>[purchases[k].name,v])
 config.setup={storageState:{cookies:[],origins:[{origin:'http://127.0.0.1:18743',localStorage:[{name:'war-progress',value:JSON.stringify(account)},...officer?[{name:'war-best',value:'10'},{name:'war-officer',value:String(officer)}]:[]]}]}}
 }
 jobs.push({id,config})
}
for(let i=0;i<10;i++){
 for(const stage of ['fresh','earned','100','250','500','1000','2500','full'])job(stage,i)
 job('fresh',10+i)
 if(i<5)job('fresh',20+i)
}
for(let i=0;i<3;i++)for(let n=0;n<5;n++)job('commander'+n,i,n,[])
for(const [k,v] of Object.entries(purchases))job('only-'+k,0,0,[...(v.requires?[v.requires==='routes'?'quartermaster':v.requires,v.requires]:[]),k])
fs.writeFileSync('jobs.json',JSON.stringify(jobs))
async function worker(){
 while(jobs.length){
 let {id,config}=jobs.shift()
 for(let i=0;i<3;i++){
 const name=id+(i?'-retry'+i:'')
 delete require.cache[require.resolve('./play.cjs')]
 if(!fs.existsSync('raw/'+name))try{await require('./play.cjs')(name,config.skill,false,config)}catch(e){console.warn(name,e.message)}
 const log='raw/'+name+'/log'
 if(fs.existsSync(log)&&/,"(defeat|stop)","(?!watchdog|unresponsive)/.test(fs.readFileSync(log,'utf8')))break
 }
 }}
if(!process.env.PREVIEW)await Promise.all(Array.from({length:+process.argv[2]||4},worker))

import run from './play.cjs'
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
 for(let i=0;i<5;i++)for(const key of order)purchase(account,key)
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
 if(fs.existsSync('raw/'+id))continue
 await run(id,config.skill,['fresh-01','earned-01','full-01'].includes(id),config)
 }}
await Promise.all(Array.from({length:+process.argv[2]||4},worker))

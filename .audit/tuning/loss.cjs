for(let name of process.argv.slice(2)){
let rows=require('./'+name+'.json').results
for(let coins of [0,'full']){let r=rows.filter(a=>a.config.coins===coins);console.log(name,coins,Object.fromEntries(Object.entries(Object.groupBy(r,x=>x.reached)).map(([k,v])=>[k,v.length])))}
}

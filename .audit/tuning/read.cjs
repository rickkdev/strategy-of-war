for (const file of process.argv.slice(2)){
const {results}=require('./'+file+'.json');
for(const coins of [0,'full']){
 const rows=results.filter(r=>r.config.coins===coins);
 const at=n=>rows.filter(r=>r.reached>=n).length
 const maps=rows.flatMap(r=>r.maps.filter(m=>m.stage===9))
 console.log(file,coins,rows.length,'M9',maps.length,'lost',rows.filter(r=>r.reached===9&&r.status==='defeat').length,'threats',Math.round(maps.reduce((s,m)=>s+m.threats,0)/maps.length),'reach', [5,10,15,20,25,30].map(at),'stops',rows.filter(r=>!['cap','defeat'].includes(r.status)).length)
}}

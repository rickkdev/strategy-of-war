for(let f of process.argv.slice(2))for(let c of [0,'full']){
 const rows=require('./'+f+'.json').results.filter(r=>r.config.coins===c),at=rows.filter(r=>r.reached>=10)
 const maps=at.flatMap(r=>r.maps.filter(m=>m.stage>=10))
 console.log(f,c,'enter',at.length,'loss 10-15',Array.from({length:6},(_,i)=>at.filter(r=>r.reached===i+10&&r.status==='defeat').length),'win',at.filter(r=>r.cleared>=15).length,'stops',at.filter(r=>!['cap','defeat'].includes(r.status)).length,'near',maps.reduce((s,m)=>s+m.near,0),'threats',Math.round(maps.reduce((s,m)=>s+m.threats,0)/maps.length))
}

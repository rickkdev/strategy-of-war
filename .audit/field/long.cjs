const jobs=require('./jobs.json'),fs=require('fs')
async function series(stage){
 for(let i=1;i<=3;i++){
 const c=jobs.find(j=>j.id===stage+'-0'+i).config
 for(let attempt=0;attempt<2;attempt++){
 let name='long-'+stage+'-'+i+(attempt?'-retry':'')
 if(!fs.existsSync('raw/'+name)){delete require.cache[require.resolve('./play.cjs')];await require('./play.cjs')(name,c.skill,false,{...c,stage:'long-'+stage,extended:true,style:'balanced'})}
 if(/,"(defeat|stop)","(?!watchdog|unresponsive)/.test(fs.readFileSync('raw/'+name+'/log','utf8')))break
 }}}
Promise.all(['fresh','full'].map(series))

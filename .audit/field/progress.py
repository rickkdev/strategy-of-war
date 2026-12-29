import json,glob,collections
runs=[]
for f in glob.glob('raw/*/log'):
 lines=open(f).readlines()
 if not lines: continue
 try:last=json.loads(lines[-1])
 except:last=json.loads(lines[-2])
 maps=[json.loads(l)[2] for l in lines if ',"map",' in l]
 result=last[1] if last[1] in ('error','stop','defeat') else 'active'
 runs.append([f.split('/')[1],result,max(maps,default=0),int(last[0]/1000),str(last[2])[:30] if result!='active' else last[1]])
print(collections.Counter(r[1] for r in runs))
for r in runs:
 if r[1]=='active' or 'retry2' in r[0] or len(runs)<12:print(*r)

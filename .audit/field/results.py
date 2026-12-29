from measure import *
from collections import Counter
import statistics as st
d=build()
for r in d['runs']:
 if r['status']=='Live':
  with open('raw/'+r['id']+'/log','a') as f:f.write(json.dumps([r['sec']*1000,'stop','evaluation closed while unbeaten'])+'\n')
a=[r for r in d['runs'] if r['status'] in ['Unbeaten','Defeat']]
for stages in [['fresh'],['100','250','500'],['full'],['earned'],['1000','2500']]:
 b=[r for r in a if r['stage'] in stages]
 print(stages,[(s,[r['reach']for r in b if r['skill']==s])for s in range(3)],'opening',st.median(sum(m['clear']for m in r['maps'][:5])for r in b))
for n in range(1,16):
 b=[r['maps'][n-1] for r in a if r['reach']>=n and 'clear'in r['maps'][n-1]]
 print(n,len(b),*[st.median(m[k] for m in b)for k in ['clear','orders','peak','clock']])
for r in d['runs']:
 if r['id'].startswith('long'):
  print(r['id'],r['reach'],r['sec'],[(m['n'],m.get('clear'),m['orders'],m['peak'])for m in r['maps'] if m['n']%5==0 or m['n']>=45])
print(Counter(e[2] for r in a for e in r['events']))

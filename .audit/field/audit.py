from measure import *
from collections import Counter,defaultdict
d=build()
runs=d['runs']
print('Total',len(runs),Counter(r['status'] for r in runs))
for s in ('fresh','earned','100','250','500','1000','2500','full'):
 a=[r for r in runs if r['stage']==s and r['status'] in ['Defeat','Unbeaten']]
 print(s,len(a),Counter(r['reach'] for r in a),Counter(r['skill'] for r in a))
print('Problems',[(r['id'],r['reach'],r.get('reason','')[:30])for r in runs if r['status'] in ['Error','Stopped']][-10:])
for r in runs:
 if r['status'] not in ['Defeat','Unbeaten']:continue
 rows=[json.loads(l)for l in open('raw/'+r['id']+'/log')]
 choices=sum(k=='click' and '✦' in v for _,k,v in rows)
 shown=sum(k=='dialog' and 'Choose one boon' in v for _,k,v in rows)
 if shown!=choices:print('check choices',r['id'],shown,choices)
 if r['status']=='Unbeaten' and 'clear' not in r['maps'][-1]:print('missing clear',r['id'])

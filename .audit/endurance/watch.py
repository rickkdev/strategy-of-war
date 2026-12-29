import os,time,json,sys
from pathlib import Path
p=Path('raw/single/log')
target=int(sys.argv[1])
with p.open() as f:
 m=0
 while True:
  s=f.readline()
  if not s:
   if time.time()-p.stat().st_mtime>45:
    print('stale log',m);break
   time.sleep(3);continue
  t,k,d=json.loads(s)
  if k=='map':
   m=d
   if m%10==0 or m==target: print(round(t/1000),m,flush=True)
   if m>=target: break
  if k in ['error','defeat','stall'] and (k!='stall' or time.time()-int(Path('raw/single/start').read_text())/1000-t/1000<90):
   print(t,k,str(d)[:350]);break

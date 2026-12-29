import os, json, time, shutil, gzip
from pathlib import Path
p=Path('raw/single/log')
m=0
while True:
 with p.open() as f:
  while True:
   s=f.readline()
   if not s:
    free=shutil.disk_usage('.').free//1048576
    if free<70 or time.time()-p.stat().st_mtime>60:
     print('check',m,free,'MiB free',flush=True)
     raise SystemExit
    if p.stat().st_size>8_000_000:
     name=p.with_name('through-'+str(m)+'-'+str(time.time_ns()))
     p.rename(name)
     time.sleep(2)
     with name.open('rb') as raw,gzip.open(str(name)+'.gz','wb',compresslevel=5) as z:
      shutil.copyfileobj(raw,z)
     with gzip.open(str(name)+'.gz','rb') as z:
      assert z.read()==name.read_bytes()
     name.unlink()
     while not p.exists():
      if time.time()-float(Path('raw/single/start').read_text())/1000-t/1000>60:raise RuntimeError('No further activity')
      time.sleep(1)
     break
    time.sleep(5);continue
   t,k,d=json.loads(s)
   if k=='map':
    m=d
    if m%100==0:print(m,t,flush=True)
   if k in ['error','defeat','stall'] and (k!='stall' or time.time()-int(Path('raw/single/start').read_text())/1000-t/1000<90):
    print(t,k,str(d)[:350]);raise SystemExit

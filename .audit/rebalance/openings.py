import glob,gzip,json,re
folder='.audit/endurance/raw/single/'
stages=[1,5,10,15,20,30,50,100,295]
values={}
for f in [glob.glob(folder+'*.gz')[0],folder+'log']:
 with (gzip.open(f,'rt') if f.endswith('.gz') else open(f)) as rows:
  for line in rows:
   if ',"hud",[' not in line:continue
   _,_,v=json.loads(line)
   if v[0] in stages and v[0] not in values and v[4]=='00:00':
    m=re.search(r'You\n([0-9]+)',v[1])
    if m:values[v[0]]=int(m[1])
print(values)

from pathlib import Path
import json,re,statistics,time
def parse(f):
 rows=[]
 for line in f.open():
  try:rows.append(json.loads(line))
  except ValueError:pass
 if not rows:return
 cfg=rows[0][2] if rows[0][1]=='config' else {}
 run=dict(id=f.parent.name,**{k:v for k,v in cfg.items() if k!='setup'},maps=[],buys=[],events=[],incidents=[],actions={},status='Live',sec=round(rows[-1][0]/1000))
 m=None
 for ms,key,d in rows:
  if key=='map' and d and (not m or d!=m['n']):
   m=dict(n=d,start=ms/1000,orders=0,cards=[],peak=0,clock=0,share=0,phase=[],rule='',mode='')
   run['maps'].append(m)
  if key=='dialog' and 'cleared · +' in d and m:
   if f"Map {m['n']} cleared" in d:m.setdefault('clear',round(ms/1000-m['start'],1))
  if key=='buy':run['buys'].append([m['n'],*d])
  if key in ['group','setting','logistics','miss','drag'] or key=='click' and d in ['Freeze','Rally','Pin']:
   name=d if key=='click' else key
   run['actions'][name]=run['actions'].get(name,0)+1
  if key=='drag' and m:m['orders']+=1
  if key=='click' and '✦' in d and m:m['cards'].append(d.split('\n')[1]+' '+str(d.count('✦')))
  if key=='hud' and m:
   _,hud,truce,news,*extra=d
   if truce:
    if 'Resume battle' in truce or 'Open legendary' in truce:
     event=[m['n'],truce.splitlines()[0],truce.splitlines()[-2]]
     if event not in run['events']:run['events'].append(event)
    continue
   if news and re.search('erupt|rebell|gold|raid|cache|secured|surrender',news,re.I) and [m['n'],news] not in run['incidents']:run['incidents'].append([m['n'],news])
   lines=hud.splitlines()
   if len(lines)>3 and lines[0].startswith('Map'):
    m['mode']=lines[3].split(' · ')[0]
    if lines[3] not in m['phase'] and re.search('Region|World',lines[3]):m['phase'].append(lines[3])
    for rule in ['Territorial advantage','Supply lines','Capital armor','Opening protection','Siege','Last stand','Boss capital']:
     if rule in hud:m['rule']=rule
   v=re.search(r'You\n([\d,]+)',hud)
   if v:m['peak']=max(m['peak'],int(v[1].replace(',','')))
   if extra and ':' in extra[0]:
    a,b=map(int,extra[0].split(':'));m['clock']=max(m['clock'],60*a+b)
    if extra[1]>5:m['share']=max(m['share'],round(100*extra[2]/extra[1]))
  if key=='defeat':run.update(status='Defeat',reason=d.split('Start a new')[0].strip())
  if key=='error':run.update(status='Error',reason=d.splitlines()[0])
  if key=='stop':run.update(status='Unbeaten' if d in ['unbeaten','limit'] else 'Stopped',reason=d)
 run['reach']=m['n'] if m else 0
 return run
def build():
 runs=[x for f in sorted(Path('raw').glob('*/log')) if (x:=parse(f))]
 lab={f.name[:-11]:f.read_text() for f in Path('lab').glob('*-result.txt')}
 guide=Path('../../gameplay.md').read_text()
 evos=[list(map(str.strip,l.strip('|').split('|'))) for l in guide.split('## All 30 experimental evolutions')[-1].splitlines() if re.match(r'^\| \d+ ',l)]
 for e in evos:
  file=Path('lab/'+e[0]+'-grant.txt')
  e.append(file.exists() and e[1]+' · Remove' in file.read_text() and e[0] in lab)
 return dict(runs=runs,lab=lab,evos=evos)
if __name__=='__main__':
 while True:
  d=build()
  html=Path('template.html').read_text().replace('/*DATA*/',json.dumps(d,ensure_ascii=False).replace('</','<\\/'))
  Path('next.tmp').write_text(html);Path('next.tmp').replace('index.html')
  if Path('once').exists():break
  time.sleep(20)

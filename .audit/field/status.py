import glob,json
for f in sorted(glob.glob('raw/*/log')):
 a=[json.loads(l) for l in open(f) if l.endswith('\n')]
 if not a:continue
 h=[r[2] for r in a if r[1]=='hud']
 print(f.split('/')[1],a[-1][0]//1000,[r[2] for r in a if r[1]=='map'][-1:],h[-1][4:] if h else '',h[-1][2][:20] if h else '',a[-1][1],sum(r[1]=='drag' for r in a),sum(r[1]=='miss' for r in a),sum(r[1]=='buy' for r in a))

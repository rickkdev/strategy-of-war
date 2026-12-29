"""Bounded local before/after comparison. Run from the game root."""
import argparse, functools, hashlib, http.server, json, os, signal, subprocess, threading, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
PLAYER = HERE / 'player.cjs'
ENV = dict(os.environ, NODE_PATH=str(Path('.audit/field/node_modules').resolve()))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def summary(log, target):
    start = None
    warnings = set()
    result = 'interrupted'
    for line in log.read_text().splitlines() if log.exists() else []:
        try:
            t, key, value = json.loads(line)
        except ValueError:
            continue
        if key == 'map' and value == target:
            start = t
        if key == 'hud' and start is not None and 'under attack' in value[1]:
            warnings.add(value[4])
        if key == 'clear':
            result = 'cleared'
        if key == 'defeat':
            result = 'lost' if start is not None else 'earlier loss'
        if key in ['stop','error']:
            result = key
    return dict(result=result, seconds=round((t-start)/1000,1) if start is not None else None,
                warning_clock_samples=len(warnings))

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('roots', type=Path, nargs='+')
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--deadline', type=int, default=int(time.time())+900)
    parser.add_argument('--map', type=int, default=1)
    args = parser.parse_args()
    end = min(args.deadline, time.time()+900)-35
    if len(args.roots)>2 or args.map<1 or time.time()>=end:
        parser.error('Use one or two game roots, a positive map and at least 35 seconds left.')
    servers, jobs, versions = [], {}, []
    try:
        for root in args.roots:
            if not all((root/f).is_file() for f in ('index.html','ui.js','game.js')):
                parser.error(f'Incomplete game at {root}')
            h = hashlib.sha256()
            for f in sorted([*root.glob('*.js'), *root.glob('*.css'), root/'index.html']):
                h.update(f.name.encode()+f.read_bytes())
            versions.append(dict(game=h.hexdigest(), player=hashlib.sha256(PLAYER.read_bytes()).hexdigest(), target=args.map, skill='regular'))
            handler = functools.partial(Quiet,directory=str(root.resolve()))
            server = http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
            servers.append(server)
            threading.Thread(target=server.serve_forever,daemon=True).start()
        urls = ['http://127.0.0.1:'+str(s.server_port) for s in servers]
        print(versions,flush=True)
        if args.check:
            subprocess.run(['node','--check',str(PLAYER)],check=True)
            probe = """const {chromium}=require('playwright');
            (async()=>{const b=await chromium.launch({chromiumSandbox:true});
            try{const p=await b.newPage();await p.goto(process.argv[1]);
            await p.locator('#new-game').waitFor({timeout:5000});console.log('Title ready')}
            finally{await b.close()}})()"""
            subprocess.run(['node','-e',probe,urls[0]],env=ENV,cwd=HERE,check=True,timeout=20)
            return
        out=Path('.audit/game-tester')/str(time.time_ns())
        (out/'raw').mkdir(parents=True)
        print(out,flush=True)
        (out/'versions.json').write_text(json.dumps(versions,indent=2))
        for repeat in range(2):
            for i,url in enumerate(urls):
                label=f'{"AB"[i]}{repeat+1}'
                jobs[label]=subprocess.Popen(['node',str(PLAYER),label,url,str(args.map)],cwd=out,env=ENV,start_new_session=True)
        while time.time()<end and any(p.poll() is None for p in jobs.values()):
            time.sleep(.5)
    finally:
        for p in jobs.values():
            if p.poll() is None:
                os.killpg(p.pid,signal.SIGTERM)
        for p in jobs.values():
            try:
                p.wait(timeout=2)
            except subprocess.TimeoutExpired:
                os.killpg(p.pid,signal.SIGKILL)
                p.wait()
        for s in servers:
            s.shutdown()
            s.server_close()
    results={name:summary(out/'raw'/name/'log',args.map) for name in jobs}
    print(results)
    (out/'results.json').write_text(json.dumps(results,indent=2))

if __name__=='__main__':
    main()

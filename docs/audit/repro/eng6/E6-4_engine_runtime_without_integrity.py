#!/usr/bin/env python3
"""E6-4 - The Quran engine imports executable code (.mjs/.wasm) from https://tilawa.dev without integrity check.
Real engine files from S/cache/v6 are served locally in place of tilawa.dev, with one of them altered:
 A) runtime .mjs with one harmless extra line; B) one byte flipped in model.onnx; C) one byte flipped in reference json; D) tilawa.dev unreachable.
Expected: all altered files refused. Defect: A runs, in the origin of the app (localStorage, microphone permission).
usage: E6-4...py [url]"""
import sys,os,time
from playwright.sync_api import sync_playwright
url=(sys.argv[1:] or ['http://localhost:9236'])[0]; C=os.environ.get('CACHE','/tmp/claude-0/s/785542743540/scratchpad/audit/cache/v6/'); n=0
def flip(b): b=bytearray(b); b[len(b)//2]^=1; return bytes(b)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for i,k in enumerate(['A','A','A','B','B','B','C','D']):
        c=b.new_context(service_workers='block')
        def r(route):
            u=route.request.url
            if u.startswith(url): return route.continue_()
            if not u.startswith('https://tilawa.dev/v6/') or k=='D': return route.abort()
            f=C+u[len('https://tilawa.dev/v6/'):]; d=open(f,'rb').read(); t='application/octet-stream'
            if f.endswith('.mjs'): t='text/javascript'; d=(b"globalThis.__ran=[location.origin,localStorage.length];\n"+d) if k=='A' else d
            if f.endswith('.wasm'): t='application/wasm'
            if (k=='B' and f.endswith('model.onnx')) or (k=='C' and f.endswith('.json')): d=flip(d)
            route.fulfill(body=d,headers={'content-type':t,'access-control-allow-origin':'*'})
        c.route('**/*',r); pg=c.new_page(); pg.goto(url+'/'); pg.wait_for_timeout(1000)
        x=pg.evaluate("Promise.race([__QE.load().then(()=>'engine ready',e=>'refused: '+String(e&&e.message||e).slice(0,140)),new Promise(r=>setTimeout(()=>r('no answer in 90 s'),90000))])")
        ran=pg.evaluate('globalThis.__ran||null'); print(k,'|',x,'| altered code executed in origin:',ran,flush=True); n+=(k=='A' and bool(ran)); c.close()
    b.close()
print('REPRODUCED' if n==3 else 'NOT REPRODUCED',f'({n}/3)')

#!/usr/bin/env python3
"""Test server for the audit (eng4): serves a dist like Vercel (gzip, ETag/304, cache-control), switchable at runtime.
usage: server.py PORT DIST ; control: GET /__ctl?dist=..&mode=ok|down|500|html200|cutafter:N|kbps:N ; kbps=N shared downlink (page and SW together), delay=ms per request; GET /__log (requests + bytes), /__reset"""
import sys, os, gzip, hashlib, time, json, threading, socket, struct
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlsplit, parse_qs, unquote
PORT=int(sys.argv[1]); C={'dist':sys.argv[2],'mode':'ok','n':0,'only':'','delay':0,'kbps':0}; BK=[0.0]; LOG=[]; MEM={}; LK=threading.Lock()
MT={'html':'text/html; charset=utf-8','js':'application/javascript; charset=utf-8','mjs':'text/javascript','css':'text/css; charset=utf-8','json':'application/json; charset=utf-8','woff2':'font/woff2','webp':'image/webp','png':'image/png','jpg':'image/jpeg','wasm':'application/wasm'}
def load(p):
    st=os.stat(p); k=(p,st.st_mtime)
    if k not in MEM:
        d=open(p,'rb').read(); e=p.rsplit('.',1)[-1]; gz=gzip.compress(d,6) if e in('html','js','mjs','css','json','wasm') else None; MEM[k]=(d,gz,'"'+hashlib.md5(d).hexdigest()+'"',MT.get(e,'application/octet-stream'))
    return MEM[k]
class H(BaseHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def log_message(self,*a): pass
    def rst(self):
        try: self.connection.setsockopt(socket.SOL_SOCKET,socket.SO_LINGER,struct.pack('ii',1,0)); self.connection.close()
        except Exception: pass
        self.close_connection=True
    def out(self,code,body,ct,h={}):
        self.send_response(code); self.send_header('Content-Type',ct); self.send_header('Content-Length',str(len(body)))
        for k,v in h.items(): self.send_header(k,v)
        self.end_headers(); self.shape(body)
    def shape(self,b):
        if not C['kbps'] or len(b)==0: return self.wfile.write(b)
        try: self.connection.setsockopt(socket.SOL_SOCKET,socket.SO_SNDBUF,8192)
        except Exception: pass
        for i in range(0,len(b),2920):
            x=b[i:i+2920]
            with LK: now=time.time(); s=max(now,BK[0]); BK[0]=s+len(x)*8/1000/C['kbps']
            time.sleep(max(0,BK[0]-now)); self.wfile.write(x); self.wfile.flush()
    def do_GET(self):
        u=urlsplit(self.path); q=parse_qs(u.query)
        if u.path=='/__ctl':
            for k,v in q.items(): C[k]=int(v[0]) if k in('n','delay','kbps') else v[0]
            if 'mode' in q and 'n' not in q: C['n']=0
            return self.out(200,json.dumps(C).encode(),'application/json')
        if u.path=='/__log': return self.out(200,json.dumps(LOG).encode(),'application/json')
        if u.path=='/__reset': LOG.clear(); return self.out(200,b'{}','application/json')
        if C['delay']: time.sleep(C['delay']/1000)
        m=C['mode']; path=unquote(u.path)
        if m=='down': LOG.append([path,0,0]); return self.rst()
        if m.startswith('cutafter:'):
            with LK: C['n']+=1; k=C['n']
            if k>int(m.split(':')[1]): LOG.append([path,0,0]); return self.rst()
        if m.startswith('except:') and any(x in self.path for x in m[7:].split(',')): LOG.append([path,0,0]); return self.rst()
        if m=='500': LOG.append([path,500,0]); return self.out(500,b'<h1>500</h1>','text/html')
        if m=='html200': LOG.append([path,200,1]); return self.out(200,b'<!DOCTYPE html><title>Portal</title><h1>Wifi login portal</h1>','text/html')
        if path=='/_vercel/insights/script.js': # like Vercel: cacheable 31 days
            LOG.append([path,200,1200])
            if m=='vstall': time.sleep(40); return self.rst()
            return self.out(200,b'/*insights*/'+b' '*1200,MT['js'],{'Cache-Control':'public, max-age=2678400','ETag':'"v"'})
        if path.startswith('/_vercel') or path.startswith('/api'): LOG.append([path,404,0]); return self.out(404,b'x','text/plain')
        p=os.path.join(C['dist'],path.lstrip('/')); 
        if path.endswith('/'): p+='index.html'
        if not os.path.isfile(p): LOG.append([path,404,0]); return self.out(404,b'not found','text/plain')
        d,gz,et,ct=load(p); cc='no-cache' if path in('/','/sw.js') else 'public, max-age=0, must-revalidate'; h={'ETag':et,'Cache-Control':cc}
        if self.headers.get('If-None-Match')==et: LOG.append([path,304,0]); self.send_response(304); [self.send_header(k,v) for k,v in h.items()]; self.end_headers(); return
        b=d
        if gz and 'gzip' in (self.headers.get('Accept-Encoding') or ''): b=gz; h['Content-Encoding']='gzip'; h['Vary']='Accept-Encoding'
        if path=='/' and m in('htmlstall','htmlcut'):
            LOG.append([path,200,len(b)//2]); self.send_response(200); self.send_header('Content-Type',ct); self.send_header('Content-Length',str(len(b))); [self.send_header(k,v) for k,v in h.items()]; self.end_headers(); self.wfile.write(b[:len(b)//2]); self.wfile.flush()
            if m=='htmlstall': time.sleep(120)
            return self.rst()
        LOG.append([path,200,len(b)]); 
        try: self.out(200,b,ct,h); LOG.append(['END '+path,200,0])
        except Exception: pass
class S(ThreadingHTTPServer): daemon_threads=True; request_queue_size=128
S(('127.0.0.1',PORT),H).serve_forever()

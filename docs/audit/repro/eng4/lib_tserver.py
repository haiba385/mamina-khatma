#!/usr/bin/env python3
"""Local stand-in for tilawa.dev and everyayah.com (HTTPS), real files from S/cache. usage: tserver.py PORT CACHE_DIR CERT KEY
control (any host): /__ctl?match=substr&act=ok|cut|stall|dead|corrupt|500|html|down&at=BYTES&kbps=N ; /__log ; /__reset"""
import sys, os, gzip, json, ssl, time, socket, struct
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlsplit, parse_qs
PORT,CD=int(sys.argv[1]),sys.argv[2]; C=dict(match='',act='ok',at=0,kbps=0); LOG=[]; GZ={}
class H(BaseHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def log_message(self,*a): pass
    def kill(self):
        try: self.connection.close()
        except Exception: pass
        self.close_connection=True
    def do_POST(self): LOG.append(dict(p='POST '+self.path,sent=0,done=True)); self.send_response(204); self.end_headers()
    def small(self,code,b,ct='application/json'):
        self.send_response(code); self.send_header('Content-Type',ct); self.send_header('Access-Control-Allow-Origin','*'); self.send_header('Content-Length',str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        u=urlsplit(self.path); q=parse_qs(u.query)
        if u.path=='/__ctl':
            for k,v in q.items(): C[k]=int(v[0]) if k in('at','kbps') else v[0]
            return self.small(200,json.dumps(C).encode())
        if u.path=='/__log': return self.small(200,json.dumps(LOG).encode())
        if u.path=='/__reset': LOG.clear(); return self.small(200,b'{}')
        e=dict(p=u.path,sent=0,done=False,range=self.headers.get('Range')); LOG.append(e); act=C['act'] if C['match'] in u.path else 'ok'
        if act=='down': return self.kill()
        if act=='500': return self.small(500,b'oops','text/html')
        if act=='html': return self.small(200,b'<!DOCTYPE html><h1>portal</h1>','text/html')
        if 'timing' in u.path: return self.small(200,json.dumps([dict(ayah=i,start_time=(i-1)*3000,end_time=i*3000) for i in range(1,8)]).encode())
        p=os.path.join(CD,'warsh',os.path.basename(u.path)) if u.path.endswith('.mp3') else CD+u.path
        if not os.path.isfile(p): return self.small(404,b'nf','text/plain')
        d=open(p,'rb').read(); x=p.rsplit('.',1)[-1]; self.send_response(200)
        if x in('json','wasm','mjs') and 'gzip' in (self.headers.get('Accept-Encoding') or ''):
            if p not in GZ: GZ[p]=gzip.compress(d,6)
            d=GZ[p]; self.send_header('Content-Encoding','gzip')
        if act=='corrupt': d=d[:5000]+bytes([d[5000]^255])+d[5001:]
        self.send_header('Content-Type',{'json':'application/json','wasm':'application/wasm','mjs':'text/javascript','mp3':'audio/mpeg'}.get(x,'application/octet-stream')); self.send_header('Content-Length',str(len(d))); self.send_header('Access-Control-Allow-Origin','*'); self.send_header('Accept-Ranges','bytes'); self.send_header('Cache-Control','public, max-age=31536000, immutable'); self.end_headers()
        i=0
        try:
            while i<len(d):
                act=C['act'] if C['match'] in u.path else 'ok'
                if act in('cut','stall') and i>=C['at']:
                    if act=='cut': return self.kill()
                    time.sleep(.2); continue
                if act=='dead' and i>=C['at']: time.sleep(600); return self.kill()  # this connection never recovers, new ones are fine
                n=16384 if C['kbps'] or act!='ok' else 262144
                self.wfile.write(d[i:i+n]); i+=n; e['sent']=min(i,len(d))
                if C['kbps']: time.sleep(n*8/1000/C['kbps'])
            e['done']=True
        except Exception: self.kill()
class S(ThreadingHTTPServer): daemon_threads=True
s=S(('127.0.0.1',PORT),H); c=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); c.load_cert_chain(sys.argv[3],sys.argv[4])
class T(S):
    pass
def finish(self,req,addr):
    try: r=c.wrap_socket(req,server_side=True)
    except Exception: return
    H(r,addr,self)
S.finish_request=finish; s.serve_forever()

"""Local test server. Site part mimics Vercel headers; engine part mimics tilawa.dev headers (Range, Last-Modified, no ETag)."""
import http.server,socketserver,threading,os,hashlib,ssl,time,mimetypes,email.utils
S='/tmp/claude-0/s/785542743540/scratchpad/audit/'
class Srv(socketserver.ThreadingMixIn,http.server.HTTPServer): daemon_threads=True; request_queue_size=128
def site(port):
    C=dict(root='',mode='ok',log=[],insights='ok')   # mode ok | down (reset) | hang | html-then-down | html-then-hang
    class H(http.server.BaseHTTPRequestHandler):
        protocol_version='HTTP/1.1'
        def log_message(s,*a): pass
        def drop(s): s.close_connection=True; s.connection.shutdown(2)
        def hang(s):
            t=time.time()
            while time.time()-t<300 and C['mode']+C['insights']==s.k: time.sleep(.2)
            s.drop()
        def do_GET(s):
            p=s.path.split('?')[0]; s.k=C['mode']+C['insights']; m=C['mode']; C['log'].append((m,s.path))
            try:
                if m=='down': return s.drop()
                if m=='hang': return s.hang()
                if m.startswith('html-then') and p!='/': return s.drop() if m.endswith('down') else s.hang()
                if p.startswith('/_vercel/'):
                    if C['insights']=='hang': return s.hang()
                    if C['insights']=='fail': return s.drop()
                    return s.send(b'window.vai=1;','application/javascript','public, max-age=2678400')
                f=C['root']+(p+'index.html' if p.endswith('/') else p)
                if not os.path.isfile(f): s.send_response(404); s.send_header('Content-Length','0'); s.end_headers(); return
                s.send(open(f,'rb').read(),mimetypes.guess_type(f)[0] or 'application/octet-stream','no-cache' if p in('/','/sw.js') else 'public, max-age=0, must-revalidate')
            except (BrokenPipeError,ConnectionResetError,OSError): s.close_connection=True
        def send(s,b,t,cc):
            e='"'+hashlib.md5(b).hexdigest()+'"'
            if s.headers.get('If-None-Match')==e: s.send_response(304); s.send_header('ETag',e); s.send_header('Cache-Control',cc); s.end_headers(); return
            s.send_response(200)
            for k,v in {'Content-Type':t,'Content-Length':str(len(b)),'Cache-Control':cc,'ETag':e,'Accept-Ranges':'bytes'}.items(): s.send_header(k,v)
            s.end_headers(); s.wfile.write(b)
    v=Srv(('127.0.0.1',port),H); threading.Thread(target=v.serve_forever,daemon=True).start(); return C
def engine(port):
    C=dict(cut=None,freeze=None,log=[],rate=0)      # cut/freeze: byte position in model.onnx
    class H(http.server.BaseHTTPRequestHandler):
        protocol_version='HTTP/1.1'
        def log_message(s,*a): pass
        def do_GET(s):
            f=S+'cache'+s.path.split('?')[0]; b=open(f,'rb').read(); n=len(b); a=0; rg=s.headers.get('Range')
            N=n
            if rg:
                x=rg.split('=')[1].split('-'); a=int(x[0]); n=int(x[1])+1 if x[1] else n; s.send_response(206)
            else: s.send_response(200)
            big=f.endswith('model.onnx'); e=dict(path=os.path.basename(f),range=rg,sent=0); C['log'].append(e)
            H={'Content-Type':'text/javascript' if f.endswith('mjs') else 'application/wasm' if f.endswith('wasm') else 'application/octet-stream','Content-Length':str(n-a),'Accept-Ranges':'bytes','Access-Control-Allow-Origin':'*','Cache-Control':'public, max-age=31536000, immutable','Cross-Origin-Resource-Policy':'cross-origin','Last-Modified':'Sun, 27 Dec 2026 06:12:18 GMT'}
            if rg: H['Content-Range']=f'bytes {a}-{n-1}/{N}'
            for k,v in H.items(): s.send_header(k,v)
            s.end_headers(); i=a; stop=(C['cut'] or C['freeze']) if big else None
            try:
                while i<n:
                    j=min(n,i+262144)
                    if stop and j>=stop: j=max(i,stop)
                    s.wfile.write(b[i:j]); e['sent']+=j-i; i=j
                    if stop and i>=stop:
                        s.wfile.flush()
                        if C['cut']: time.sleep(.5); s.close_connection=True; s.connection.shutdown(2); return
                        while C['freeze']: time.sleep(.3)
                        s.close_connection=True; return
            except (BrokenPipeError,ConnectionResetError,OSError,ssl.SSLError): s.close_connection=True; e['client_closed']=1
    v=Srv(('127.0.0.1',port),H); c=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER); c.load_cert_chain(*[S+'verify/eng6/certs/'+x for x in('c.pem','k.pem')]); v.socket=c.wrap_socket(v.socket,server_side=True)
    threading.Thread(target=v.serve_forever,daemon=True).start(); return C

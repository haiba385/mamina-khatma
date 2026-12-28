"""control: is the test connection cacheable, and does Chrome itself resume a cut download (plain fetch) with these headers?"""
import tempfile,re
from srv import *; from playwright.sync_api import sync_playwright
C=site(9362); C['root']=S+'src236/dist'; E=engine(9363); A=re.search(r"^A=(\[.*\])$",open('V12.py').read(),re.M).group(1)
with sync_playwright() as p:
    c=p.chromium.launch_persistent_context(tempfile.mkdtemp(),executable_path='/usr/bin/google-chrome',headless=True,args=eval(A)); pg=c.pages[0]; pg.goto('http://localhost:9362/lab/')
    f="async u=>{const r=await fetch(u);try{return (await r.arrayBuffer()).byteLength}catch(e){return String(e)}}"
    L=lambda:[(e['path'],e['range'],e['sent']) for e in E['log']]
    u='https://tilawa.dev/v6/models/tilawa-v6-verifier-int8/2/verifier.onnx'; print('small file twice:',pg.evaluate(f,u),pg.evaluate(f,u),L()); E['log'].clear()
    u='https://tilawa.dev/v6/models/tilawa-v6-lite-int8/2/model.onnx'; E['cut']=24500000; print('cut:',pg.evaluate(f,u),L()); E['log'].clear(); E['cut']=None; print('again:',pg.evaluate(f,u),L()); c.close()

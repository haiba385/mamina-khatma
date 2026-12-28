"""EN-12 (MEDIUM, NEW). Real Quran engine on a live fake microphone (Warsh recitation, 2:2-12), main thread slowed 4x and 6x like a weak phone.
expected : if the device cannot keep up, the app says so (or offers the phone's service). actual at 6x : audio waits in an endless queue; the delay grows (about 30 s after 2 min), the page freezes, no message.
run on a QUIET machine (load < 6): python3 EN-12_... [rates, default 4,6]. Needs ffmpeg and CACHE/warsh/002002..002012.mp3"""
from lib import *
async def main():
  app(D236); engine_host(); subprocess.run(['ffmpeg','-loglevel','error','-y','-i','concat:'+'|'.join(CACHE+'/warsh/002%03d.mp3'%i for i in range(2,13)),'-ar','48000','-ac','1',TMP+'/mic.wav'],check=True); R={}
  async with async_playwright() as p:
    for r in [float(x) for x in (sys.argv[1] if len(sys.argv)>1 else '4,6').split(',')]:
      b=await p.chromium.launch(executable_path=CHROME,args=ARGS+['--use-file-for-fake-audio-capture='+TMP+'/mic.wav']); c,g=await page(b,"localStorage.setItem('mk_lt_eng','q');"); s=await c.new_cdp_session(g)
      await g.evaluate("""()=>{var s=document.createElement('script');s.src='/lab/engine.js?v=1';return new Promise(r=>{s.onload=()=>{var o=__TILAWA,c=o.createTilawa;window.__TILAWA=Object.assign({},o,{createTilawa:async function(x){var t=await c(x),st=t.startFreeRecitation.bind(t);return {startFreeRecitation:function(p){return window.__S=st(p)},listen:t.listen.bind(t)}}});r()};document.head.appendChild(s)})}""")
      await s.send('Emulation.setCPUThrottlingRate',{'rate':r}); await g.evaluate('()=>__QE.load().then(()=>1)'); await g.evaluate('()=>{__MK.openPage(2)}'); await g.wait_for_timeout(3000); await g.evaluate("()=>document.getElementById('rLive').click()"); await g.wait_for_timeout(500); await g.evaluate("()=>document.getElementById('rLtGo').click()"); await g.wait_for_function('()=>window.__S&&__S.now()>0',timeout=60000); t=time.time(); a0=await g.evaluate('()=>__S.now()')
      while time.time()-t<100:
        await g.wait_for_timeout(15000); a=await g.evaluate("()=>[__S.now(),(document.getElementById('ltChip')||{}).textContent]"); lag=time.time()-t-(a[0]-a0)/1000; print('slowed x%g, %3d s: delay %.1f s, screen: %s'%(r,time.time()-t,lag,a[1]),flush=True)
      R[r]=lag; await b.close()
  print('load',os.getloadavg()); verdict(max(R.values())>10)
asyncio.run(main())

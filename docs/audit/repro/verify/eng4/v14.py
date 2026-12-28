# V14: microphone stops delivering (track ended / muted / AudioContext suspended) in live tasmee, prayer mode, dhikr by voice. Real engine, fake mic = Warsh recitation 2:2...
import sys,os,time,asyncio
sys.path.insert(0,'/tmp/claude-0/s/785542743540/scratchpad/audit/eng4'); from common import *
B='http://localhost:9236'; WAV='/tmp/claude-0/s/785542743540/scratchpad/audit/eng4/logs/mic.wav'
MIC="""(function(){var m=navigator.mediaDevices,g=m.getUserMedia.bind(m);window.__M=[];window.__C=[];var AC=window.AudioContext;window.__AC0=AC;
window.AudioContext=class extends AC{constructor(...a){super(...a);__C.push(this)}};
m.getUserMedia=function(c){return g(c).then(s=>{var x=new AC(),n=x.createMediaStreamSource(s),k=x.createGain(),d=x.createMediaStreamDestination();n.connect(k).connect(d);__M.push({gain:k,tr:d.stream.getTracks()[0]});return d.stream})}})();"""
CUT={'ended':"()=>{var m=__M[__M.length-1];m.tr.stop();m.tr.dispatchEvent(new Event('ended'))}",
 'muted':"()=>{var m=__M[__M.length-1];m.gain.gain.value=0;m.tr.dispatchEvent(new Event('mute'))}",
 'suspended':"()=>{window.__cs=__C.filter(c=>c.state=='running');return Promise.all(__cs.map(c=>c.suspend()))}"}
FIX={'muted':"()=>{var m=__M[__M.length-1];m.gain.gain.value=1;m.tr.dispatchEvent(new Event('unmute'))}",'suspended':"()=>Promise.all(__cs.map(c=>c.state=='suspended'?c.resume():0))"}
WRAP="""()=>{var s=document.createElement('script');s.src='/lab/engine.js?v=1';return new Promise(r=>{s.onload=()=>{var o=__TILAWA,c=o.createTilawa;window.__TILAWA=Object.assign({},o,{createTilawa:async function(x){var t=await c(x),st=t.startFreeRecitation.bind(t);return {startFreeRecitation:function(p){return window.__S=st(p)},listen:t.listen.bind(t)}}});r()};document.head.appendChild(s)})}"""
ST_="""()=>{var v=i=>{var e=document.getElementById(i);return e&&!e.hidden&&e.offsetParent!==null||e&&!e.hidden&&getComputedStyle(e).position=='fixed'?e.textContent.trim().slice(0,90):null};var a=0;try{a=Math.round(__S.now()/100)/10}catch(e){a='-'}
return {audio_s:a,mics:__M.length,track:__M.length?__M[__M.length-1].tr.readyState:null,ltChip:v('ltChip'),dvChip:v('dvChip'),prEar:document.getElementById('prayOv')&&!document.getElementById('prayOv').hidden?document.getElementById('prEar').textContent.trim():null,prMode:v('prMode'),pr:__PRAY.state().st,pos:__LIVETS.pos(),on:__LIVETS.isOn(),dv:__DV.isOn(),modal:document.getElementById('modal').hidden?null:document.getElementById('modal').textContent.trim().slice(0,60),toast:v('toast')}}"""
async def main():
  kinds=sys.argv[1].split(','); reps=int(sys.argv[2])
  async with async_playwright() as p:
    for rep in range(1,reps+1):
      for kind in kinds:
        b=await p.chromium.launch(executable_path=CH,args=QARGS+['--use-file-for-fake-audio-capture='+WAV]); c=await b.new_context(viewport={'width':390,'height':844})
        await c.add_init_script(ST+"localStorage.setItem('mk_lt_eng','q');localStorage.setItem('mk_rec',JSON.stringify({page:2,k:'2:2'}));"+MIC); g=await c.new_page(); g.errs=[]; g.on('pageerror',lambda e:g.errs.append(str(e)[:150])); await g.goto(B+'/'); await g.wait_for_timeout(4000)
        await g.evaluate(WRAP); await g.evaluate("()=>__QE.load().then(()=>1)")
        w=g.wait_for_timeout; ck=lambda q:g.evaluate("s=>{var e=document.querySelector(s);if(!e)return 0;e.click();return 1}",q); st=lambda:g.evaluate(ST_)
        async def show(t): print(rep,kind,mode,'|',t,'|',await st(),'load',open('/proc/loadavg').read()[:4],flush=True)
        async def live_on(): await ck('#rLive'); await w(400); await ck('#rLtGo')
        async def live_off(): await g.evaluate("()=>{__LIVETS.stop(true);__MK.closeModal()}")
        async def pray_on(): await ck('#btnPray'); await w(1500); await ck('#prGo'); await w(300)
        async def pray_off(): await g.evaluate("()=>{__PRAY.end();__MK.closeModal()}")
        async def dv(): await ck('#tsbVoice')
        for mode,on,off in (('live',live_on,live_off),('prayer',pray_on,pray_off),('dhikr',dv,dv)):
          if mode=='live': await g.evaluate("()=>__MK.openPage(2)"); await w(2000)
          if mode=='dhikr': await ck('#rClose'); await ck('#tabbar [data-tab=tasbih]'); await w(600)
          await on(); await w(9000 if mode!='dhikr' else 4000); await show('before'); await g.evaluate(CUT[kind]); await w(3000); await show('3 s after'); await w(27000); await show('30 s after')
          if kind in FIX:
            await g.evaluate(FIX[kind]); await w(8000); await show('source restored, +8 s'); await g.evaluate(CUT[kind]); await w(1500)
          await off(); await w(1500); await on(); await w(8000); await show('stop, start again after 1.5 s'); await off(); await w(6500); await on(); await w(8000); await show('stop, start again after 6.5 s'); await off(); await w(6500)
        print('   errors',g.errs,flush=True); await b.close()
asyncio.run(main())

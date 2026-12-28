# V14, phone service: a recogniser that behaves like the platform contract when the mic is lost: error 'audio-capture' + end on the running session, and again at each new start; or silent sessions that just end. Live, prayer, dhikr.
import sys,asyncio; sys.path.insert(0,'/tmp/claude-0/s/785542743540/scratchpad/audit/eng4'); from common import *
SR2="""window.__sts=0;window.__lost='';window.SpeechRecognition=window.webkitSpeechRecognition=function(){var me=this,go=function(){if(me.ab)return;if(window.__lost=='capture'){me.onerror&&me.onerror({error:'audio-capture'});me.onend&&me.onend()}else if(window.__lost=='end'){me.onerror&&me.onerror({error:'no-speech'});me.onend&&me.onend()}};
this.start=function(){__sts++;window.__sr=me;setTimeout(()=>{if(me.ab)return;me.onstart&&me.onstart({type:'start'});if(window.__lost)setTimeout(go,window.__lost=='end'?1500:50)},20)};this.abort=function(){me.ab=1};window.__lose=function(k){window.__lost=k;setTimeout(()=>{var s=window.__sr;s&&s.__go()},50)};this.__go=go};"""
SEE="()=>{var v=i=>{var e=document.getElementById(i);return e&&!e.hidden?e.textContent.trim().slice(0,110):null};return {chip:v('ltChip'),dv:v('dvChip'),ear:v('prayOv')?v('prEar'):null,modal:v('modal'),toast:v('toast'),on:__LIVETS.isOn(),dvOn:__DV.isOn(),starts:__sts}}"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CH)
    for rep in (1,2,3):
      for lost in ('capture','end'):
        for mode in ('live','prayer','dhikr'):
          c=await b.new_context(viewport={'width':390,'height':844}); await c.add_init_script(ST+SR2); g=await c.new_page(); await g.goto('http://localhost:9236/'); w=g.wait_for_timeout; await w(2500); ck=lambda q:g.evaluate("s=>{var e=document.querySelector(s);if(!e)return 0;e.click();return 1}",q)
          if mode=='live': await g.evaluate("()=>__MK.openPage(2)"); await w(1500); await ck('#rLive'); await w(400); await ck('#rLtGo')
          if mode=='prayer': await ck('#btnPray'); await w(2500); await ck('#prGo')
          if mode=='dhikr': await ck('#tabbar [data-tab=tasbih]'); await w(500); await ck('#tsbVoice')
          await w(1500); a=await g.evaluate(SEE); await g.evaluate("k=>__lose(k)",lost); await w(3000 if lost=='capture' else 9000); print(rep,lost,mode,'| before',a,'| after',await g.evaluate(SEE),flush=True); await c.close()
    await b.close()
asyncio.run(main())

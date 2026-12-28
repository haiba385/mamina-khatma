"""EN-3 MAJOR - the adhan alarm (on by default) opens a window and plays sound during prayer mode.
Steps: default settings, 06:00, start prayer mode with a fake SpeechRecognition, say "amin" -> state "read"; let the
       clock reach the computed fajr time (06:07). EMULATION: fake microphone; adhan file host blocked (short tone instead).
Expected: nothing covers the text or sounds until the prayer ends.   Actual: window over the text, stays until touched.
Usage: python3 EN-3_adhan_window_during_prayer_mode.py [base_url ...]   (default http://localhost:9236)
"""
import os,sys,json,datetime
from playwright.sync_api import sync_playwright
def D(s,tz=0): return datetime.datetime.fromisoformat(s+'+00:00')-datetime.timedelta(hours=tz)
class App:
    def __init__(s,b,port,t='2026-12-28T10:00:00',tz='Africa/Nouakchott',ls=None,view=None,welcomed=True,size=(390,844)):
        s.ctx=b.new_context(viewport={'width':size[0],'height':size[1]},timezone_id=tz,locale='ar',service_workers='block',has_touch=True,is_mobile=True)
        s.p=s.ctx.new_page(); s.err=[]; s.p.on('pageerror',lambda e:s.err.append(str(e)))
        s.p.route('**/*',lambda r: r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('data:','blob:')) else r.abort())
        s.p.clock.install(time=D(t)); s.base=port
        d=dict(ls or {})
        if welcomed: d.update({'mk_welcomed':'1','mk_lock_ask':'never','mk_tip_inst':'9999999999999','mk_inv_w':'1','mk_inv_k':'1'})
        if view: d['mk_view']=view
        s.p.goto(s.base+'icons/icon2-512.png'); s.p.evaluate('d=>{for(const k in d)localStorage.setItem(k,typeof d[k]=="string"?d[k]:JSON.stringify(d[k]))}',d)
        s.p.goto(s.base); s.p.wait_for_function('window.__MK&&window.__MK.S.meta'); s.p.clock.run_for(1500)
    def tick(s,ms): s.p.clock.run_for(ms)
    def reload(s): s.p.goto(s.base); s.p.wait_for_function('window.__MK&&window.__MK.S.meta'); s.p.clock.run_for(1500)
    def js(s,e,a=None): return s.p.evaluate(e,a)
    def ls(s,k):
        v=s.js('k=>localStorage.getItem(k)',k)
        try: return json.loads(v)
        except Exception: return v
    def click(s,sel): s.p.eval_on_selector(sel,'e=>e.click()')
    def done(s,day=None):
        if day: s.click(f'#dayGrid [data-d="{day}"]')
        s.click('#btnDone'); s.tick(1700); s.click('#dnYes'); s.tick(300)
    def next(s,ms):  # advance clock & come back to foreground
        s.p.clock.fast_forward(ms); s.js("document.dispatchEvent(new Event('visibilitychange'))"); s.tick(200)
    def st(s): return s.js("""()=>({label:wardLabel.textContent,day:wardDay.textContent,pages:wardPages.textContent,lag:(wLagLine.hidden?wBarT.textContent:wLagLine.textContent),tot:sPages.textContent,days:sDays.textContent,streak:sStreak.textContent,rec:btnResume.textContent,done:Object.keys(JSON.parse(localStorage.completed_pages||'{}')).filter(k=>JSON.parse(localStorage.completed_pages)[k].length>=5).map(k=>+k.slice(4)).sort((a,b)=>a-b).join(',')})""")
REPS=3

SR="""window.SpeechRecognition=window.webkitSpeechRecognition=function(){window.__sr=this;this.start=()=>{setTimeout(()=>{this.onstart&&this.onstart();this.onaudiostart&&this.onaudiostart()},10)};this.stop=()=>{};this.abort=()=>{}};
window.say=(t)=>{const r=[{transcript:t,confidence:.9}];r.isFinal=true;__sr.onresult({results:[r],resultIndex:0})}"""
def test(b,base,v):
    a=App(b,base,'2026-12-10T06:00:00',ls={'cycle_start':'2026-12-10','mk_lt_ok':'1'}); a.p.add_init_script(SR); a.reload()
    fj=a.js("__PT.hm(__PT.times(new Date()).fajr)"); a.click('#btnPray')
    for _ in range(20): a.tick(200)
    a.click('#prGo')
    for _ in range(5): a.tick(200)
    a.js("say('آمين')"); a.tick(600); s0=a.js("__PRAY.state().st"); before=a.js("modal.hidden"); a.tick(int(fj[3:])*60000)
    q=lambda:a.js("({now:__PT.hm(new Date()),state:__PRAY.state().st,window:!modal.hidden,title:mTitle.textContent})"); r=q(); a.tick(5*60000); r2=q(); a.ctx.close()
    if v: print('  state before',s0,'window hidden',before,'fajr',fj); print('  at fajr',r); print('  5 min later',r2)
    return s0=='read' and before and r['window'] and r['state']=='read' and r2['window']

URLS=[u if u.startswith('http') else f'http://localhost:{u}' for u in (sys.argv[1:] or [os.environ.get('BASE_URL','http://localhost:9236')])]
def main():
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True)
        try:
            for u in URLS:
                res=[test(b,u.rstrip('/')+'/',i==0) for i in range(REPS)]
                print(f"{u}: {'REPRODUCED' if all(res) else 'NOT REPRODUCED' if not any(res) else 'PARTLY REPRODUCED'} ({sum(res)}/{REPS})")
        finally: b.close()
main()

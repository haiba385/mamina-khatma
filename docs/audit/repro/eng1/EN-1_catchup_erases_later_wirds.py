"""EN-1 BLOCKER - finishing a MISSED wird erases every wird completed after it.
Steps: 30-day khatma started 1 Dec; press the wird button every day except day 3 (22 wirds done);
       on day 24 tap the lag line, then the app's own catch-up button, read, "done", confirm.
Expected: 23 wirds / 460 pages.   Actual: 3 wirds / 60 pages, no warning.
Usage: python3 EN-1_catchup_erases_later_wirds.py [base_url ...]   (default http://localhost:9236)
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

def test(b,base,v):
    a=App(b,base,'2026-12-01T10:00:00',ls={'cycle_start':'2026-12-01'})
    for d in range(1,24):
        if d!=3: a.done()
        a.next(864e5)
    x=a.st(); a.click('#wLagLine'); a.tick(200); a.click('#lgGo'); a.p.wait_for_selector('#rDone')
    a.click('#rDone'); a.tick(1700); dlg=a.js("mBody.innerText"); a.click('#dnYes'); a.tick(400); y=a.st(); a.ctx.close()
    if v: print('  before:',x['tot'],'pages',x['days'],'wirds |',x['lag']); print('  dialog:',dlg.replace('\n',' ')); print('  after :',y['tot'],'pages',y['days'],'wirds |',y['lag'])
    return int(y['tot'])<int(x['tot'])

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

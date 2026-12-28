import sys,json,datetime
from playwright.sync_api import sync_playwright
def D(s,tz=0): return datetime.datetime.fromisoformat(s+'+00:00')-datetime.timedelta(hours=tz)
class App:
    def __init__(s,b,port,t='2026-12-28T10:00:00',tz='Africa/Nouakchott',ls=None,view=None,welcomed=True,size=(390,844)):
        s.ctx=b.new_context(viewport={'width':size[0],'height':size[1]},timezone_id=tz,locale='ar',service_workers='block',has_touch=True,is_mobile=True)
        s.p=s.ctx.new_page(); s.err=[]; s.p.on('pageerror',lambda e:s.err.append(str(e)))
        s.p.route('**/*',lambda r: r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('data:','blob:')) else r.abort())
        s.p.clock.install(time=D(t)); s.base=f'http://localhost:{port}/'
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
def run(f,port):
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True)
        try: return f(b,port)
        finally: b.close()

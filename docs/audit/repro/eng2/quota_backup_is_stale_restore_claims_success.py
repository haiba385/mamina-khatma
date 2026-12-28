#!/usr/bin/env python3
"""EN2: storage full. (1) the app says «احفظ نسخة احتياطية» but the backup is read from storage, so it lacks the unsaved progress;
(2) a restore that could not be written still says «تمت الاستعادة» and leaves a mixture, without an undo copy.
Trigger: storage quota (about 5 MB) full: rare. Expected: backup taken from memory; restore checks each write and rolls back.

Usage: python3 quota_backup_is_stale_restore_claims_success.py [base_url]     (default http://localhost:9236/ ; also try http://localhost:9231/)
Needs: python playwright + /usr/bin/google-chrome. Emulation only (desktop Chrome headless, phone viewport)."""
import sys, json, time, datetime
from playwright.sync_api import sync_playwright
URL = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:9236').rstrip('/') + '/'
P5 = ['prayer_%d' % i for i in range(5)]
J = lambda x: json.dumps(x, ensure_ascii=False)
iso = lambda d=0: (datetime.date.today() + datetime.timedelta(days=d)).isoformat()
NOW = int(time.time() * 1000)
# a person who keeps the default 30-day khatma: 11 wirds done, place = p.228
USER = {'mk_welcomed': '1', 'mk_lock_ask': 'never', 'cycle_start': iso(-12), 'completed_pages': J({'day_%d' % i: P5 for i in range(1, 12)}),
        'mk_read': J(list(range(1, 228))), 'mk_rec': J({'page': 228, 'k': None, 't': NOW}), 'mk_last': J({'day': 12, 'page': 228, 'k': None, 't': NOW}),
        'archived_khatmas': J([{'id': 1, 'month': 'رجب', 'year': 1447, 'startDate': '2026-01-01', 'endDate': '2026-01-30', 'completedPages': 604, 'totalPages': 604}])}
def ctx(b): return b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Africa/Nouakchott', locale='ar')
def app(c, data=None):
    pg = c.new_page()
    if data is not None:
        pg.goto(URL + 'data/meta.json'); pg.evaluate("d=>{localStorage.clear();for(const k in d)localStorage.setItem(k,d[k])}", data)
    pg.goto(URL); ready(pg); return pg
def ready(pg):
    pg.wait_for_function("window.__MK&&__MK.S.meta&&document.querySelectorAll('#dayGrid [data-d]').length", timeout=60000); pg.wait_for_timeout(900)
def backup(pg):   # settings > «نسخ النسخة الاحتياطية كنص»
    return pg.evaluate("()=>new Promise(r=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:x=>{setTimeout(()=>{__MK.closeModal();r(x)},100);return Promise.resolve()}}});__MK.showSettings();document.querySelector('#bCopy').click()})")
def toasts(pg): pg.evaluate("()=>{window.__T=[];const t=document.getElementById('toast');new MutationObserver(()=>{if(!t.hidden)__T.push(t.textContent)}).observe(t,{childList:true,attributes:true})}")
def restore(pg, txt, btn='#bImport'):   # settings > paste > «استعادة من النص الملصق» > confirm. False if refused
    toasts(pg); pg.evaluate("([t,b])=>{__MK.showSettings();if(t!=null)document.querySelector('#bText').value=t;document.querySelector(b).click()}", [txt, btn]); pg.wait_for_timeout(700)
    if not pg.evaluate("!!document.querySelector('#cYes')&&!document.querySelector('#modal').hidden"): return False, pg.evaluate("__T")
    pg.click('#cYes'); pg.wait_for_timeout(250); t = pg.evaluate("window.__T"); pg.wait_for_timeout(1500); ready(pg); return True, t
def state(pg): return pg.evaluate("()=>({pages:__MK.totals().pages,pct:__MK.totals().pct,day:document.querySelector('#wardDay').innerText,place:(JSON.parse(localStorage.mk_rec||'null')||{}).page,khatma:JSON.parse(localStorage.mk_kh_active||'null')})")
def verdict(l):
    print(('REPRODUCED' if all(l) else 'NOT REPRODUCED' if not any(l) else 'REPRODUCED %d/%d' % (sum(l), len(l))), 'on', URL)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost']); R = []
    for rep in range(3):
        FILL = "n=>{let i=0,s='x'.repeat(65536);while(s.length){try{for(;;)localStorage.setItem('zz'+(i++),s)}catch(e){}s=s.slice(0,s.length>>1)}if(n){localStorage.setItem('zz0',localStorage.zz0.slice(n))}}"
        c = ctx(b); pg = app(c, USER); full = backup(pg); pg.evaluate(FILL, 0); toasts(pg); pg.evaluate("__MK.recordAt('24:1',350)"); pg.wait_for_timeout(500); pg.click('#cYes'); pg.wait_for_timeout(500); mem = pg.evaluate("__MK.totals().pages"); msg = pg.evaluate("__T"); f = json.loads(backup(pg))['data']; c.close(); a = mem == 349 and len(json.loads(f['mk_read'])) < 349
        print(rep, '(1) screen', mem, 'pages; backup file', len(json.loads(f['mk_read'])), msg[:3])
        c = ctx(b); pg = app(c, {'mk_welcomed': '1', 'mk_lock_ask': 'never', 'cycle_start': iso(-1), 'completed_pages': J({'day_1': P5}), 'mk_read': J(list(range(1, 21))), 'mk_rec': J({'page': 21, 'k': None, 't': NOW})}); pg.evaluate(FILL, 400); ok, m = restore(pg, full); w = json.loads(full)['data']; got = pg.evaluate("()=>({...localStorage})"); miss = [k for k in w if got.get(k) != w[k]]; c.close()
        print('  (2) toast', m, 'not written:', miss, 'undo copy:', 'mk_before_import' in got); R.append(a and bool(miss) and 'تمت الاستعادة' in m)
    b.close(); verdict(R)

#!/usr/bin/env python3
"""EN2: moving to a new phone gives a false finished khatma.
Steps: old phone, default 30-day khatma (11 wirds, p.228), save backup. New phone: in the welcome screens choose another length
(e.g. «الإتمام بنهاية شهر…» or 10 days), then restore the backup.
Expected: 30 days, 227 pages, 37%. Actual: length of the new phone kept (mk_kh_active is absent from the backup of a default khatma) and 604 pages / 100% shown.

Usage: python3 restore_mixes_khatmas_false_100pct.py [base_url]     (default http://localhost:9236/ ; also try http://localhost:9231/)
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
        c = ctx(b); pg = app(c, USER); t = backup(pg); s0 = state(pg); c.close()
        c = ctx(b); pg = c.new_page(); pg.goto(URL); pg.wait_for_selector('#wlNext', timeout=60000); pg.click('#wlNext'); pg.wait_for_timeout(400)
        pg.evaluate("document.querySelector('.sch-more').open=true"); pg.fill('#schD', '10'); pg.click('#schGo'); pg.wait_for_timeout(900); pg.evaluate("__MK.closeModal()")
        ok, msg = restore(pg, t); s = state(pg); c.close()
        print(rep, 'old phone', s0, '\n  new phone after restore', msg[:1], s); R.append(s['pages'] != s0['pages'])
    b.close(); verdict(R)

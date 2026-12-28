#!/usr/bin/env python3
"""EN2: «↩ الرجوع إلى بياناتي قبل آخر استعادة» does not bring back the previous state (new in 2.36.0; no such button in 2.31.0).
Steps: default 30-day khatma (227 pages, 37%); restore by mistake a backup of a 7-day khatma; press the undo button.
Expected: exactly the previous state. Actual: 7-day khatma name/length remain, 604 pages / 100% shown.

Usage: python3 undo_restore_incomplete.py [base_url]     (default http://localhost:9236/ ; also try http://localhost:9231/)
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
        c = ctx(b); pg = app(c, dict(USER, mk_kh_active=J({'id': 888, 'name': 'ختمة رمضان', 'days': 7}), completed_pages=J({'day_1': P5}), mk_read=J(list(range(1, 87))), mk_rec=J({'page': 87, 'k': None, 't': NOW}))); t = backup(pg); c.close()
        c = ctx(b); pg = app(c, USER); s0 = state(pg); restore(pg, t); pg.evaluate("__MK.showSettings()")
        if not pg.query_selector('#bUndoImp'): print('no undo button in this version'); R.append(False); c.close(); continue
        restore(pg, None, '#bUndoImp'); s = state(pg); c.close(); print(rep, 'before', s0, '\n  after undo', s); R.append(s != s0)
    b.close(); verdict(R)

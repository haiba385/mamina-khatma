#!/usr/bin/env python3
"""اختبارات الانحدار (v2.36.1) : تفشل حقا إن عاد العطل (رمز خروج 1).
التشغيل من جذر المستودع :  npx vite build && python3 tests/regression/run.py [اسم اختبار…]
يحتاج : pip install playwright، ومتصفح Chromium (CHROME=المسار إن لزم). لا يحتاج إلى الإنترنت : كل طلب خارجي ممنوع.
DIST=مجلد آخر لاختبار نسخة أخرى."""
import datetime, functools, http.server, json, os, sys, threading, traceback
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); DIST = os.environ.get('DIST', os.path.join(ROOT, 'dist'))
CHROME = os.environ.get('CHROME') or next((p for p in ('/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser') if os.path.exists(p)), None)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class Srv(http.server.ThreadingHTTPServer):
    def handle_error(self, *a): pass
srv = Srv(('127.0.0.1', 0), functools.partial(Quiet, directory=DIST)); threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://localhost:%d/' % srv.server_port

SR = """(()=>{window.__n={start:0,abort:0,live:0};window.SpeechRecognition=window.webkitSpeechRecognition=function(){this.start=function(){__n.start++;__n.live++;window.__r=this;setTimeout(()=>this.onstart&&this.onstart({type:'start'}),5)};this.abort=function(){__n.abort++;__n.live--}};
window.__say=(t)=>{var a=[{transcript:t,confidence:.9}];a.isFinal=true;__r.onresult({results:[a],resultIndex:0})}})();"""

class App:
    def __init__(s, b, now='2026-12-28T10:00:00', ls=None, init='', eng='b'):
        s.c = b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Africa/Nouakchott', locale='ar', service_workers='block', has_touch=True, is_mobile=True)
        s.p = s.c.new_page(); s.err = []; s.p.on('pageerror', lambda e: s.err.append(str(e)))
        s.p.route('**/*', lambda r: r.continue_() if r.request.url.startswith((BASE, 'data:', 'blob:')) else r.abort())
        s.p.clock.install(time=datetime.datetime.fromisoformat(now + '+00:00'))
        d = {'mk_welcomed': '1', 'mk_lock_ask': 'never', 'mk_tip_inst': '9999999999999', 'mk_inv_w': '1', 'mk_inv_k': '1', 'mk_lt_ok': '1'}
        if eng: d['mk_lt_eng'] = eng
        d.update(ls or {}); d = {k: v if isinstance(v, str) else json.dumps(v, ensure_ascii=False) for k, v in d.items() if v is not None}
        s.p.goto(BASE + 'icons/icon2-192.png'); s.js('d=>{for(const k in d)localStorage.setItem(k,d[k])}', d)
        if init: s.p.add_init_script(init)
        s.open()
    def open(s): s.p.goto(BASE); s.p.wait_for_function('window.__MK&&window.__MK.S.meta&&window.__LIVETS'); s.tick(1500)
    def js(s, e, a=None): return s.p.evaluate(e, a)
    def tick(s, ms): s.p.clock.run_for(ms)
    def click(s, q): s.p.eval_on_selector(q, 'e=>e.click()')
    def has(s, q): return s.js('q=>!!document.querySelector(q)', q)
    def ls(s, k):
        v = s.js('k=>localStorage.getItem(k)', k)
        try: return json.loads(v)
        except Exception: return v
    def tot(s): return int(s.js('sPages.textContent')), int(s.js('sDays.textContent'))
    def done(s, day=None):
        if day: s.click('#dayGrid [data-d="%d"]' % day)
        s.click('#btnDone'); s.tick(1700); s.click('#dnYes'); s.tick(400)
    def day(s): s.p.clock.fast_forward(86400000); s.js("document.dispatchEvent(new Event('visibilitychange'))"); s.tick(300)
    def mark(s, k, p): s.js('([k,p])=>__MK.recordAt(k,p)', [k, p]); s.tick(100)
    def reader(s, k=None, p=None):
        s.js('([k,p])=>__MK.goAya(k,p)', [k, p])
        for _ in range(240):
            s.tick(100); s.p.wait_for_timeout(25)
            if s.has('#rBody .aya[data-k]'): break
        s.tick(3500)
    def restore(s, txt):
        s.click('#btnSettings') if s.has('#btnSettings') else s.js("document.querySelector('[data-set],#setBtn').click()")
        s.tick(200); s.js('t=>{bText.value=t}', txt); s.click('#bImport'); s.tick(200)
        if not s.has('#cYes'): return False
        s.click('#cYes'); s.tick(100); s.p.clock.run_for(700); s.p.wait_for_timeout(400); s.open(); return True
    def backup(s): return s.js("()=>{var r;var c=navigator.clipboard;Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:t=>{r=t;return Promise.resolve()}}});document.getElementById('btnSettings').click();document.getElementById('bCopy').click();__MK.closeModal&&__MK.closeModal();return r}")

T = []
def test(f): T.append(f); return f
def eq(a, b, m=''): assert a == b, '%s : %r بدل %r' % (m, a, b)
def many(n): return ['completed_pages', {'day_%d' % d: ['prayer_0', 'prayer_1', 'prayer_2', 'prayer_3', 'prayer_4'] for d in range(1, n + 1)}]

# ---------- التقدّم
@test
def catch_up_keeps_later_wirds(b):
    a = App(b, '2026-12-01T10:00:00', {'cycle_start': '2026-12-01'})
    for d in range(1, 8):
        if d != 3: a.done()
        a.day()
    eq(a.tot(), (120, 6), 'قبل الاستدراك'); a.done(3); eq(a.tot(), (140, 7), 'بعد الاستدراك')
    eq(a.ls('mk_rec')['page'], 141, 'الموضع عند أول صفحة غير مقروءة')
    a.js("document.getElementById('btnResume').click()"); a.tick(200); a.click('#rcUndo'); a.tick(2500); a.click('#unYes'); a.tick(300); eq(a.tot(), (120, 6), 'التراجع')
@test
def bookmark_in_missed_wird_keeps_later_wirds(b):
    a = App(b, '2026-12-01T10:00:00', {'cycle_start': '2026-12-01'})
    for d in range(1, 7):
        if d != 3: a.done()
        a.day()
    a.mark('2:270', 44); eq(a.tot(), (103, 5), 'صفحات بعد العلامة')
@test
def first_done_credits_only_its_wird(b):
    a = App(b, '2026-12-19T10:00:00', {'cycle_start': '2026-12-01'}); a.done(); eq(a.tot(), (20, 1)); eq(a.ls('mk_rec')['page'], 381)
    a.open(); eq(a.tot(), (20, 1), 'بعد إعادة الفتح')
@test
def first_bookmark_asks(b):
    a = App(b, '2026-12-19T10:00:00', {'cycle_start': '2026-12-01'}); a.mark('30:1', 404); assert a.has('#gpNo'), 'لم يُسأل المستخدم'
    eq(a.tot()[0], 0); a.click('#gpNo'); a.tick(200); eq(a.tot(), (3, 0)); eq(a.ls('mk_rec')['page'], 404)
    a = App(b, '2026-12-19T10:00:00', {'cycle_start': '2026-12-01'}); a.mark('30:1', 404); a.click('#gpYes'); a.tick(200); eq(a.tot(), (403, 20))
@test
def ordinary_reading_no_question(b):
    a = App(b, '2026-12-01T10:00:00', {'cycle_start': '2026-12-01'}); a.mark('2:20', 5); assert not a.has('#gpNo'); eq(a.tot(), (4, 0)); a.mark('2:142', 22); eq(a.tot(), (21, 1))
@test
def moving_back_over_done_wird_asks(b):
    a = App(b, '2026-12-01T10:00:00', {'cycle_start': '2026-12-01'}); a.done(); a.day(); a.done(); eq(a.tot(), (40, 2))
    a.mark('2:142', 22); assert a.has('#cYes'), 'لم يُسأل'; eq(a.tot(), (40, 2)); a.click('#cYes'); a.tick(200); eq(a.tot(), (21, 1))
@test
def completed_wirds_survive_reload(b):
    a = App(b, '2026-12-01T10:00:00', {'cycle_start': '2026-12-01'}); a.done(); a.open(); eq(a.tot(), (20, 1))

@test
def undo_keeps_wird_marked_done_later(b):
    a = App(b, '2026-12-10T10:00:00', {'cycle_start': '2026-12-01'}); a.mark('2:270', 50); a.has('#gpYes') and a.click('#gpYes'); a.tick(200); a.done(10); n = a.tot(); eq(n, (69, 3))
    a.js("document.getElementById('btnResume').click()"); a.tick(200); a.click('#rcUndo'); a.tick(2500); a.click('#unYes'); a.tick(300); eq(a.tot(), (20, 1))
@test
def no_undo_across_duration_change(b):
    a = App(b, '2026-12-10T10:00:00', {'cycle_start': '2026-12-01', 'completed_pages': many(7)[1], 'mk_read': list(range(1, 150)), 'mk_rec': {'page': 150, 'k': None, 't': 1}}); a.mark('17:1', 160); eq(a.tot()[0], 159)
    a.js("document.getElementById('btnSettings').click()"); a.js("(document.getElementById('khEdit')||[...document.querySelectorAll('button')].find(x=>/تعديل/.test(x.textContent)&&/ختمة|المدة|تعديل/.test(x.textContent))).click()"); a.tick(200); a.js("()=>{kfD.value='10'}"); a.click('#kfOk'); a.tick(400)
    eq(a.tot()[0], 159, 'بعد تغيير المدة'); assert not any('prev' in x for x in a.ls('mk_rec_log'))
@test
def prayer_after_finished_khatma_erases_nothing(b):
    a = App(b, '2026-12-30T10:00:00', {'cycle_start': '2026-12-01', 'completed_pages': many(30)[1], 'mk_read': list(range(1, 605)), 'mk_rec': {'page': 605, 'k': None, 't': 1}}, SR); a.reader('16:1', 267)
    a.js('__PRAY.sheet()'); a.tick(200); a.click('#prGo'); a.tick(600); a.js("__say('آمين')"); a.tick(400); a.js("__say('آمين '+[0,1,2,3,4,5].map(i=>__LIVETS.ref(__LIVETS.pos()+i).w).join(' '))"); a.tick(800); a.click('#prKbr'); a.tick(600)
    eq(a.js('__PRAY.state().rak'), 1); assert a.ls('mk_rec')['page'] < 605, 'لم يُحفظ الموضع'; eq(a.tot(), (604, 30))

# ---------- النسخ والاستعادة
BASEK = {'cycle_start': '2026-12-17', 'completed_pages': many(10)[1], 'mk_read': list(range(1, 201)), 'mk_rec': {'page': 201, 'k': None, 't': 1}, 'mk_notes': {'2:5': {'t': 'قال “العلماء” كذا'}}}
@test
def curly_quotes_backup_restores(b):
    t = App(b, ls=BASEK).backup(); assert '“' in t; a = App(b); assert a.restore(t), 'رُفضت النسخة'; eq(a.tot(), (200, 10)); eq(a.ls('mk_notes'), BASEK['mk_notes'])
@test
def restore_does_not_mix_khatmas(b):
    t = App(b, ls=BASEK).backup(); a = App(b, ls={'mk_kh_active': {'id': 'x', 'name': 'قصيرة', 'days': 10}, 'cycle_start': '2026-12-28'}); assert a.restore(t)
    eq(a.tot(), (200, 10)); assert '/ 30' in a.js('wardDay.textContent'), a.js('wardDay.textContent')
@test
def old_backup_does_not_keep_position(b):
    old = json.dumps({'completed_pages': json.dumps(many(3)[1]), 'cycle_start': '2026-12-25', 'archived_khatmas': '[]'}); a = App(b, ls=BASEK); assert a.restore(old); eq(a.tot(), (60, 3)); eq(a.ls('mk_rec')['page'], 61); eq(a.ls('mk_notes'), BASEK['mk_notes'])
@test
def undo_restore_is_exact(b):
    other = App(b, ls={'mk_kh_active': {'id': 'x', 'name': 'قصيرة', 'days': 7}, 'cycle_start': '2026-12-27', 'mk_bookmarks': [{'page': 9, 'k': None, 't': 1}]}).backup()
    keys = "()=>{var o={};Object.keys(localStorage).filter(k=>!/before_import|last_backup|tip|seg|fired|mk_adhkar/.test(k)).sort().forEach(k=>o[k]=localStorage[k]);return o}"
    a = App(b, ls=BASEK); a.open(); k0 = a.js(keys); assert a.restore(other); assert a.tot() != (200, 10)
    assert a.restore(a.js("localStorage.getItem('mk_before_import')")); eq(a.tot(), (200, 10)); eq(a.js(keys), k0, 'المفاتيح')
@test
def truncated_file_refused(b):
    a = App(b, ls=BASEK); t = a.backup(); assert not a.restore(t[:len(t) // 2]); eq(a.tot(), (200, 10))

# ---------- الصلاة والميكروفون
def pray(b, now='2026-12-28T10:00:00', k='2:6', p=3, how='amen', init=SR):
    a = App(b, now, {'cycle_start': '2026-12-28', 'mk_rec': {'page': p, 'k': k, 't': 1}, 'mk_pr_how': how}, init); a.reader(k, p); a.js('__PRAY.sheet()'); a.tick(200); a.click('#prGo'); a.tick(600); return a
@test
def adhan_silent_during_prayer(b):
    a = pray(b, '2026-12-28T06:14:00'); a.js("__say('آمين')"); a.tick(400); eq(a.js('__PRAY.state().st'), 'read'); a.tick(180000)
    assert a.ls('mk_pt_fired'), 'لم يدخل الوقت'; assert not a.has('#ptStop'), 'نافذة الأذان فوق الصلاة'; eq(a.js('__PRAY.state().st'), 'read')
    a.js('__PRAY.end(false)'); a.tick(11000); assert 'الفجر' in a.js('toast.textContent'), 'لا إشعار بعد الصلاة'
@test
def pause_before_ruku_saves_last_heard(b):
    for wait in (3000, 8000, 14000):
        a = pray(b, k='56:10', p=int(App(b).js("()=>__MK.loadAll().then(r=>+r.find(x=>x[1]+':'+x[2]==='56:10')[0])"))); a.js("__say('آمين')"); a.tick(400)
        w = a.js("()=>{var L=__LIVETS,o=[],i=L.pos();while(+L.ref(i).k.split(':')[1]<19)o.push(L.ref(i++).w);return o}"); a.js("__r.onend()"); a.tick(300)
        for i in range(0, len(w), 4): a.js('t=>__say(t)', ' '.join(w[:i + 4])); a.tick(1200)
        a.tick(wait); a.js('t=>__say(t)', ' '.join(w) + ' الله أكبر'); a.tick(2500); k = a.ls('mk_rec')['k']; assert k and k.startswith('56:') and int(k[3:]) <= 19, 'سكوت %d : حُفظ %s' % (wait, k); a.c.close()
@test
def prayer_from_far_page_credits_only_what_was_read(b):
    # الموضع ص 3، والمصحف مفتوح عند مريم ص 306 : يُسأل، ثم لا يُعدّ مقروءا ما بينهما (كان يحسب 303 صفحات)
    for frm in ('here', 'rec'):
        a = App(b, ls={'cycle_start': '2026-12-28', 'mk_rec': {'page': 3, 'k': '2:6', 't': 1}, 'mk_pr_how': 'amen'}, init=SR); a.reader('19:12', 306); a.js('__PRAY.sheet()'); a.tick(200)
        assert a.has('#prFromRec'), 'لا سؤال'; a.click('#prFromHere' if frm == 'here' else '#prFromRec')
        for _ in range(40):
            a.tick(200); a.p.wait_for_timeout(25)
            if a.has('#prGo'): break
        a.click('#prGo'); a.tick(600); a.js("__say('آمين')"); a.tick(400); k0 = a.js('__LIVETS.ref(__LIVETS.pos()).k')
        assert k0 == '2:6' if frm == 'rec' else k0.startswith('19:'), k0
        w = a.js('()=>{var L=__LIVETS,i=L.pos(),o=[];for(var j=i;j<i+60;j++)o.push(L.ref(j).w);return o}'); a.js('__r.onend()'); a.tick(300)
        for i in range(0, 60, 4): a.js('t=>__say(t)', ' '.join(w[:i + 4])); a.tick(1200)
        a.js('t=>__say(t)', ' '.join(w) + ' الله أكبر'); a.tick(2500); assert a.ls('mk_rec')['k'].startswith('19:' if frm == 'here' else '2:'); assert a.tot()[0] <= 5, (frm, a.tot()); a.c.close()
@test
def adhan_rings_otherwise(b):
    a = App(b, '2026-12-28T06:14:00'); a.tick(180000); assert a.has('#ptStop')
@test
def prayer_starts_on_hizb_mark(b):
    for k, p in (('12:10', None), ('41:37', None)):
        a = App(b, init=SR); pg = a.js("k=>__MK.loadAll().then(r=>+r.find(x=>x[1]+':'+x[2]===k)[0])", k); a.c.close(); a = pray(b, k=k, p=pg)
        z = a.js("k=>{var L=__LIVETS,i=0;while(i<L.count()&&L.ref(i).k!==k)i++;return [__PRAY.state().st,L.pos()-i]}", k); eq(z, ['wait', 0], k); a.c.close()
@test
def microphone_closes_with_mushaf(b):
    for how in ('close', 'hide'):
        a = App(b, init=SR); a.reader('2:6', 3); a.click('#rLive'); a.tick(200); a.click('#rLtGo'); a.tick(600); a.p.wait_for_timeout(50); a.tick(300); eq(a.js('__n.live'), 1, 'لم يبدأ')
        if how == 'close': a.click('#rClose')
        else: a.js("()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))}")
        a.tick(20000); eq([a.js('__LIVETS.isOn()'), a.js('__n.live')], [False, 0], how); a.c.close()
@test
def android_not_sent_to_safari(b):
    a = pray(b, init=SR + "Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile'});"); a.js("__r.onerror({error:'not-allowed'})"); a.tick(200); t = a.js('prEar.textContent'); assert t and 'Safari' not in t, t

# ---------- المحرّك القرآني
@test
def engine_is_default_and_phone_is_session_only(b):
    a = App(b, eng=None, ls={'mk_lt_ok': None}, init=SR); assert a.js('__LIVETS.wantQ()'), 'ليس الأصل'; a.js('__LIVETS.ensure(()=>{window.__go=1})'); t = a.js('mBody.textContent'); assert 'Apple' in t and 'Google' in t, 'لا ذكر لإرسال الصوت'
    a.click('#qeNo'); a.tick(100); eq([a.js('window.__go'), a.js('__LIVETS.wantQ()')], [1, False]); assert a.ls('mk_lt_eng') != 'b'; a.open(); assert a.js('__LIVETS.wantQ()'), 'لم يعد إلى المحرّك'
    a = App(b, eng='b', init=SR); assert not a.js('__LIVETS.wantQ()'), 'اختيار المستخدم لم يُحترم'
@test
def find_ayah_waits_for_consent(b):
    a = App(b, ls={'mk_lt_ok': None}, init=SR); a.js('__FIND.sheet()'); a.tick(500); eq(a.js('__n.start'), 0, 'بدأ قبل الموافقة'); a.click('#afGo'); a.tick(500); eq(a.js('__n.start'), 1)
@test
def no_speech_service_offers_engine(b):
    a = App(b, eng='b', init='delete window.SpeechRecognition;delete window.webkitSpeechRecognition;'); a.js('__FIND.sheet()'); a.tick(300); assert a.has('#qeGo'); eq(a.err, [])
@test
def frozen_download_times_out(b):
    a = App(b, eng='q', init="window.__TILAWA={createTilawa:()=>new Promise(()=>{})};var f0=fetch;window.fetch=(u,o)=>/tilawa\\.dev/.test(u)?new Promise(()=>{}):f0(u,o);")
    a.js('__LIVETS.ensure(()=>0)'); a.click('#qeGo'); a.p.wait_for_timeout(600); a.tick(41000); a.p.wait_for_timeout(100); eq([a.js('qeGo.disabled'), a.js('qeGo.textContent')], [False, 'أعد المحاولة'])
FAKE = """(()=>{var H={15705:0};var d0=crypto.subtle.digest.bind(crypto.subtle);
var f0=fetch;window.fetch=(u,o)=>{u=String(u.url||u);if(/tilawa\\.dev/.test(u))return Promise.resolve(new Response(new Uint8Array(/wasm$/.test(u)?window.__WS:window.__MS)));return f0(u,o)};
crypto.subtle.digest=(a,b)=>{var h=b.byteLength===window.__MS?window.__MH:b.byteLength===window.__WS?window.__WH:null;return h?Promise.resolve(new Uint8Array(h.match(/../g).map(x=>parseInt(x,16))).buffer):d0(a,b)};
window.__subs=[];window.__EVD=[];window.__TILAWA={createTilawa:o=>{window.__opt=o;return Promise.resolve({startFreeRecitation:()=>({subscribe:f=>__subs.push(f),evidence:()=>__EVD,pushAudio:()=>Promise.resolve([]),dispose(){}})})}};
var MK0={help:()=>'x',prepare:()=>null,release(){},open:o=>{window.__mics=(window.__mics||0)+1;var tr={readyState:'live',muted:false,stop(){this.readyState='ended'}},c={state:'running',resume:()=>Promise.resolve()};window.__tr=tr;Promise.resolve().then(()=>o.on());return {stop(){},ctx:()=>c,track:()=>tr,heard:()=>true,trying:()=>false}}};Object.defineProperty(window,'__MIC',{get:()=>MK0,set(){}});
window.__pos=(s,a,w,ss,sa,t)=>__subs.forEach(f=>f({type:'position',state:'locked',timeMs:t,observed:[{word:{surah:s,ayah:a,word:w},span:{start:{surah:ss,ayah:sa,word:1}}}]}))})();"""
def fake():
    import re
    s = open(os.path.join(DIST, 'qengine.js'), encoding='utf8').read(); m = re.findall(r'n:(\d[\de]*),h:"([0-9a-f]{64})"', s)
    if len(m) != 2: return FAKE
    return 'window.__MS=%d;window.__MH="%s";window.__WS=%d;window.__WH="%s";' % (float(m[0][0]), m[0][1], float(m[1][0]), m[1][1]) + FAKE
def engine(b, k, p):
    a = App(b, eng='q', init=fake()); a.js('__QE.load().then(()=>1)'); a.reader(k, p); a.click('#rLive'); a.tick(200); a.click('#rLtGo'); a.tick(600); a.p.wait_for_timeout(60); a.tick(600); a.p.wait_for_timeout(30); a.tick(300); return a
@test
def engine_follows_into_next_surah(b):
    a = engine(b, '112:1', 604); t = 1000; seq = [(112, x, w) for x, n in ((1, 4), (2, 2), (3, 4), (4, 5)) for w in range(1, n + 1)] + [(113, x, w) for x, n in ((1, 4), (2, 4), (3, 5)) for w in range(1, n + 1)]
    for s, x, w in seq: t += 500; a.js('v=>__pos(...v)', [s, x, w, 112, 1, t]); a.tick(500)
    a.tick(2500); k = a.js('__LIVETS.ref(Math.max(0,__LIVETS.pos()-1)).k'); assert k.startswith('113:'), 'وقف عند ' + k
@test
def lost_microphone_is_told_and_reopened(b):
    a = engine(b, '2:6', 3); n = a.js('__mics'); eq(n, 1); a.js("__tr.readyState='ended'"); a.tick(400); assert 'انقطع' in a.js("document.getElementById('ltChip').textContent"), 'لا إخبار'
    a.tick(1500); a.p.wait_for_timeout(50); a.tick(500); eq(a.js('__mics'), 2, 'لم يُفتح من جديد'); assert 'انقطع' not in a.js("document.getElementById('ltChip').textContent")
@test
def long_dhikr_is_not_the_short_one(b):
    a = App(b, eng='q', init="window.__CNT=[];"); D = ['سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ', 'سُبْحَانَ اللَّهِ', 'الْحَمْدُ لِلَّهِ']
    a.js("""D=>{__QE.ready=()=>true;__QE.raw=(cb,st)=>{window.__cb=cb;st('on');return()=>{}};localStorage.setItem('mk_dv_ok','1');window.__cur=D[0];window.__cn={};
      __DV.toggle({items:()=>[__cur].concat(D.filter(x=>x!==__cur)).map(t=>({key:t,text:t})),count:n=>{__cn[__cur]=(__cn[__cur]||0)+n},change:k=>{__cur=k},label:()=>__cur,state:()=>0})}""", D)
    def say(txt, n, f=[0], ph=[]):
        for _ in range(n):
            for ch in a.js('t=>__DV._t.letters(t)', txt):
                f[0] += 3; ph.append({'p': ch, 'start': f[0], 'end': f[0] + 2}); a.js('l=>__cb(l)', ph[-60:]); a.tick(90)
            a.tick(700); a.js('l=>__cb(l)', ph[-60:])
    say(D[0], 5); eq(a.js('__cn'), {D[0]: 5}); a.js("()=>{window.__cn={}}"); say(D[1], 4); a.tick(5000); a.js('()=>__cb([])'); c = a.js('__cn'); assert c.get(D[0], 0) == 0 and c.get(D[1], 0) >= 3, c

@test
def fast_real_dhikr_is_counted(b):
    # أصوات كما سمعها المحرّك من تسجيلات بشرية سريعة بعد الإبطاء (28/12/2026). كانت 2.36.2 تعدّ منها 0
    a = App(b, eng='q'); T = [('سُبْحَانَ اللَّهِ', 'سuBحāنuمā سuBحāنuم سuBحāنuم سuBحāنaمā سuBحāنuم سuBحāنa سuBحāنu سuBحāنuنa', 8), ('اللَّهُ أَكْبَرُ', 'ɫāهuءaك ءaɫāهuءaء aɫāهuءaكفa ءaɫāهuءaء aɫāهuءaكa ءaɫāهuءك ءaɫāهuءaك ءaɫāهuءaa', 8), ('لَا إِلَهَ إِلَّا اللَّهُ', 'لāءiلāهaءiلāهi لāءiلāهaءiلaɫāهu لāءiلāهaءiلɫāهu لāءiلāهaءiلɫāهi', 4)]
    for txt, ph, n in T:
        a.js("""t=>{__DV.stop();__QE.ready=()=>true;__QE.raw=(cb,st)=>{window.__cb=cb;st('on');return()=>{}};localStorage.setItem('mk_dv_ok','1');window.__c=0;__DV.toggle({items:()=>[t,'الْحَمْدُ لِلَّهِ','أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ'].map(x=>({key:x,text:x})),count:n=>{__c+=n},change:()=>{__c=-99},label:()=>t,state:()=>0})}""", txt)
        l = []; f = 0
        for i, ch in enumerate(ph.replace(' ', '')):
            f += 3; l.append({'p': ch, 'start': f, 'end': f + 2})
            if i % 3 == 2: a.js('l=>__cb(l)', l[-80:]); a.tick(90)
        for _ in range(12): a.tick(160); a.js('l=>__cb(l)', l[-80:])
        eq(a.js('__c'), n, txt)
@test
def real_takbir_and_amin_are_heard(b):
    a = App(b, eng='q'); H = """([s,rd])=>{var f=0,l=s.split(' ').map(x=>{f+=+x.slice(1)||3;return {p:x[0],start:f,end:f+1}});__QE.setSlow(1.5);__QE.setReading(()=>rd);return __QE._t.phr2(l,f+31)}"""
    for s, dark, rd in (('ء a ɫ ā ه u5 ء a a5 ʀ', 'takbir', 'takbir'), ('ء a ɫ ā ه u5 ء a', 'takbir', 'takbir'), ('ء a ɫ ā ه u5 ء a ك و a ʀ', 'takbir', 'takbir'), ('ء a ɫ ā ه u', 'takbir', ''), ('س u B ح ā ن a ɫ ā ه', '', ''), ('ل ā ء i ل ā ه a ء i ل a ɫ ā ه u', '', ''), ('ض ā ل9 ī20 ن24 ā40 م20 ī6 ن14', 'amin', 'amin'), ('ل ع ā ل a م ī9 ن24', '', '')):
        eq(a.js(H, [s, False]), dark, s + ' (مظلمة)'); eq(a.js(H, [s, True]), rd, s + ' (قراءة)')

@test
def voice_print_counts(b):
    # «ذكر» مصنوع من نغمات بتغيّر عشوائي في السرعة والعلوّ : يتعلّم من 5 ويعدّ 33، ولا يعدّ ذكرا آخر ولا ضجيجا
    a = App(b); r = a.js("""()=>{var seed=7,R=()=>(seed=(seed*16807)%2147483647)/2147483647;
      var say=(ph,sp)=>{var o=[];ph.forEach(f=>{var n=Math.round(16000*.09*sp*(.85+.3*R()));for(var i=0;i<n;i++){var t=i/16000,e=Math.sin(Math.PI*i/n);o.push(e*(.5*Math.sin(6.283*f[0]*t)+.35*Math.sin(6.283*f[1]*t)+.15*Math.sin(6.283*f[2]*t)))}});return o};
      var A=[[300,2300,3000],[700,1200,2500],[350,900,2400],[550,1700,2600],[250,700,2200],[800,1300,2800]],B=[[400,2000,2700],[250,2400,3300],[650,1000,2300],[300,800,2900],[500,1900,3100],[450,1400,2100]];
      var st=(P,n,s)=>{var o=Array(6000).fill(0);for(var i=0;i<n;i++){var g=.4+.5*R(),w=say(P,s*(.9+.2*R()));for(var x of w)o.push(x*g*.2);var z=Math.round(R()*5000);for(var j=0;j<z;j++)o.push(0)}for(j=0;j<16000;j++)o.push(0);return Float32Array.from(o,x=>x+(R()-.5)*.002)};
      var l=__DT.learn(st(A,5,1),5);if(l.err)return l.err;__DT.save('x',l.M);var M=__DT.get('x'),c=x=>{var k=new __DT.Loop(M),n=0;for(var i=0;i<x.length;i+=1280)n+=k.push(x.subarray(i,i+1280));return n};
      return [c(st(A,33,1)),c(st(A,33,.8)),c(st(B,33,1)),c(Float32Array.from({length:160000},()=>(R()-.5)*.1))]}""")
    assert isinstance(r, list), r; assert abs(r[0] - 33) <= 1 and abs(r[1] - 33) <= 4 and r[2] <= 3 and r[3] == 0, r

@test
def back_button_closes_one_layer(b):
    # زرّ الرجوع (D19) : يغلق الشاشة العليا وحدها، ولا يُخرج من التطبيق
    a = App(b); L = '__GUARD.layers()'; H = '__GUARD.have()'
    def back(): a.js('history.back()'); a.p.wait_for_timeout(250); a.tick(1500); a.p.wait_for_timeout(150)
    def settle(): a.tick(1500); a.p.wait_for_timeout(200); a.tick(600)
    a.click('#tabbar [data-tab="adhkar"]'); settle(); a.click('#tabbar [data-tab="ward"]'); settle(); eq((a.js(L), a.js(H)), (0, 0), 'رجوع بالتبويب')
    a.click('#btnRead'); settle(); a.js("__MK.openModal('x','<p>y</p>');document.body.click()"); settle(); eq((a.js(L), a.js(H)), (2, 2), 'شاشتان')
    back(); eq((a.js('modal.hidden'), a.js('reader.hidden')), (True, False), 'أُغلقت النافذة وحدها')
    back(); eq((a.js('reader.hidden'), a.js(H)), (True, 0), 'أُغلق المصحف'); assert a.p.url == BASE, a.p.url
    a.click('#btnRead'); settle(); a.click('#rClose'); settle(); eq((a.js(L), a.js(H)), (0, 0), 'الإغلاق بالزرّ يحذف الخطوة')
    a.click('#tabbar [data-tab="mushaf"]'); settle(); back(); eq(a.js("document.body.getAttribute('data-tab')"), 'ward', 'من تبويب إلى الورد'); eq(a.err, [], 'أخطاء')

@test
def second_window_refreshes_before_overwriting(b):
    # نافذتان (D7) : ما سُجّل في إحداهما لا تمحوه الأخرى
    a = App(b); q = a.c.new_page(); q.goto(BASE); q.wait_for_function('window.__MK&&window.__GUARD'); q.wait_for_timeout(500); q.evaluate('window.__old=1')
    a.js("localStorage.setItem('mk_bookmarks', JSON.stringify([{p:5,s:2,a:30,t:1}]))"); q.wait_for_timeout(3500)
    eq(q.evaluate('window.__old||0'), 0, 'أُعيد تحميل النافذة الأخرى'); eq(q.evaluate('__MK.S.bookmarks?__MK.S.bookmarks.length:1'), 1, 'العلامة')
    q.evaluate("window.__old=1;__MK.openModal('x','y')"); a.js("localStorage.setItem('mk_notes','{}')"); q.wait_for_timeout(3000); eq(q.evaluate('window.__old||0'), 1, 'لا تحديث ونافذة مفتوحة')

@test
def hostile_backup_runs_nothing(b):
    # نسخة احتياطية فيها شيفرة (D13) : لا تعمل، ونسخة سليمة تعود كما هي
    X = '30<img src=x onerror="window.__x=1">'; N = {'2:20': {'x': 'قال “كذا” و"كذا" & \'هكذا\'', 'p': 5, 't': 1}}
    d = {'mk_khatmas': json.dumps([{'id': 1766900000000, 'name': 'ختمة ' + X, 'days': X, 'start': X, 'completed': {}, 'read': []}]), 'mk_notes': json.dumps(N, ensure_ascii=False), 'mk_bookmarks': json.dumps([{'p': X, 's': X, 'a': X, 'n': X, 't': 1}]), 'mk_adk_custom': json.dumps([{'id': X, 't': X, 'n': X}]), 'mk_theme': X, 'mk_font': X, 'hijri_offset': X, 'archived_khatmas': json.dumps([{'id': X, 'name': X, 'days': X, 'hijriMonth': X, 'hijriYear': X, 'startDate': X, 'endDate': X, 'notes': X}])}
    a = App(b); a.click('#btnSettings'); a.tick(400); a.js('t=>{bText.value=t}', json.dumps({'app': 'MAMINA-Khatma', 'data': d}, ensure_ascii=False)); a.click('#bImport'); a.tick(400); a.click('#cYes'); a.tick(900); a.p.wait_for_timeout(400); a.open()
    for t in ('mushaf', 'hifz', 'adhkar', 'tasbih', 'ward'): a.click('#tabbar [data-tab="%s"]' % t); a.tick(300); a.p.wait_for_timeout(60)
    a.js("()=>{var b=document.getElementById('btnArchive');if(b)b.click()}"); a.tick(300); a.p.wait_for_timeout(150)
    eq(a.js('window.__x||0'), 0, 'لم تعمل الشيفرة'); eq(a.js("document.querySelectorAll('img[src=x]').length"), 0, 'لا وسم'); eq(a.ls('mk_notes'), N, 'الملاحظة كما كُتبت')

@test
def about_page_search_and_links(b):
    a = App(b, init=SR); a.js("window.__ABOUT.open()"); a.tick(300)
    F = "t=>{abQ.value=t;abQ.dispatchEvent(new Event('input'))}"; V = "[...document.querySelectorAll('.about .ab-hit')].filter(x=>x.offsetParent).length"
    a.js(F, 'الميكروفون'); a.tick(300); assert a.js(V) >= 3, a.js(V); a.js(F, 'زعفران'); a.tick(300); eq(a.js(V), 0, 'لا نتيجة'); a.js(F, ''); a.tick(300); eq(a.js("document.querySelector('.about').classList.contains('searching')"), False, 'مسح البحث')
    for t in ('new', 'easy', 'btn', 'feat', 'guide', 'faq', 'inst'): assert a.has('[data-sec="%s"]' % t), t
    a.click('.ab-news [data-go="pray"]')
    for _ in range(12): a.tick(300); a.p.wait_for_timeout(50)
    assert a.has('#prVoiceB'), 'نافذة الصلاة'; eq(a.err, [], 'أخطاء')

@test
def history_never_touches_an_open_microphone(b):
    # 30/12/2026 : تغيير التاريخ يُسكت الميكروفون في WebKit. آيفون : لا تغيير أبدا؛ غيره : لا تغيير والميكروفون مفتوح
    H = "(()=>{window.__h=[];for(const k of ['pushState','replaceState','go','back']){const f=history[k].bind(history);history[k]=(...a)=>{__h.push([k,!!(window.__MIC&&__MIC.active())]);return f(...a)}}})();"
    def run(a):
        a.click('#btnRead'); a.tick(1500); a.p.wait_for_timeout(150); a.js("__MK.openModal('x','<p>y</p>');document.body.click()"); a.tick(1500); a.p.wait_for_timeout(150)
        a.js("()=>{__MIC.release=()=>0;navigator.mediaDevices.getUserMedia=()=>new Promise(()=>{});window.__m=__MIC.open({data(){},error(){}});__MK.closeModal();document.body.click()}"); a.tick(2500); a.p.wait_for_timeout(150); eq([x for x in a.js('__h') if x[1]], [], 'والميكروفون مفتوح')
        a.js('__m.stop()'); a.tick(2500); a.p.wait_for_timeout(200)
    a = App(b, init=H + "Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Safari/604.1'});"); run(a); eq(a.js('__h'), [], 'آيفون')
    a = App(b, init=H); run(a); assert a.js('__h.length') >= 3; eq((a.js('__GUARD.layers()'), a.js('__GUARD.have()')), (1, 1), 'بعد الإغلاق')

def one(name):
    f = next(x for x in T if x.__name__ == name)
    with sync_playwright() as pw:
        b = pw.chromium.launch(**({'executable_path': CHROME} if CHROME else {}))
        try: f(b); return name, None
        except Exception as e: return name, (str(e) or traceback.format_exc()).split('\n')[0][:300]
        finally: b.close()
if __name__ == '__main__':
    names = sys.argv[1:] or [f.__name__ for f in T]; bad = 0
    with ThreadPoolExecutor(int(os.environ.get('JOBS', '3'))) as ex:
        for n, e in ex.map(one, names): bad += bool(e); print(('✗ ' if e else '✓ ') + n + ('  — ' + e if e else ''), flush=True)
    print('%d نجح، %d فشل' % (len(names) - bad, bad)); sys.exit(1 if bad else 0)

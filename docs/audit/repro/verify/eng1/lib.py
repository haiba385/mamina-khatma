from h import *
T='2026-12-10T10:00:00'
def phone(b,port,days=None,name=None,n=0,start='2026-12-01',t=T):
    a=App(b,port,t,ls={'cycle_start':start}); 
    if days or name: edit(a,days,name)
    for d in range(1,n+1): a.done(d)
    return a
def edit(a,days=None,name=None):
    a.click('#btnSettings'); a.tick(100); a.click('#khEdit'); 
    if days: a.p.fill('#kfD',str(days))
    if name: a.p.fill('#kfN',name)
    a.click('#kfOk'); a.tick(300); a.click('#mClose')
def export(a,path):
    a.click('#btnSettings'); a.tick(100)
    with a.p.expect_download() as d: a.click('#bExport')
    d.value.save_as(path); a.tick(200); a.click('#mClose'); return open(path,encoding='utf-8').read()
def settle(a):
    msg=a.js("toast.hidden?'':toast.textContent"); ask=a.js("!modal.hidden&&!!document.getElementById('cYes')&&mBody.innerText.includes('المؤرخة')")
    if ask:
        a.click('#cYes'); a.tick(300); a.tick(500); a.p.wait_for_timeout(500); a.p.wait_for_function('window.__MK&&window.__MK.S.meta'); a.tick(1500)
    return 'RESTORED' if ask else 'REFUSED: '+msg[:60]
def imp_file(a,path):
    a.click('#btnSettings'); a.tick(100); a.p.set_input_files('#bFile',path); a.p.wait_for_timeout(200); a.tick(100); return settle(a)
def imp_paste(a,txt):
    a.click('#btnSettings'); a.tick(100); a.p.fill('#bText',txt); a.click('#bImport'); a.tick(100); return settle(a)
def undo(a):
    a.click('#btnSettings'); a.tick(100)
    if not a.js("!!document.getElementById('bUndoImp')"): a.click('#mClose'); return 'NO UNDO BUTTON'
    a.click('#bUndoImp'); a.tick(100); return settle(a)
def s(a): x=a.st(); return f"{x['tot']}p {x['days']}w {x['day']} | {x['lag'][:45]} | {x['rec'][:22]} | {a.js('khBar.innerText')[:40]!r}"
def go(f):
    for p in sys.argv[1:] or ['9236','9231']: run(f,int(p))

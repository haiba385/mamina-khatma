from v3lib import *
def f(b,port):
    print('=====',port)
    for i in range(3):
        a=phone(b,port); B=second(a)
        def note(w,sa,ay,p,t):
            w.js("p=>__MK.openPage(p)",p); w.p.bring_to_front(); w.p.wait_for_selector(f'.aya[data-k="{sa}:{ay}"]',state='attached'); w.tick(500); w.js("([s,a,p])=>__AYAH.open(s,a,p)",[sa,ay,p]); w.tick(500); w.p.wait_for_selector('#ayNote',state='attached'); w.p.evaluate("t=>{ayNote.value=t;ayNote.dispatchEvent(new Event('input'))}",t); w.tick(300)
        note(B,2,6,3,'from B'); vis(a); note(a,2,30,6,'from A'); print('notes stored:',a.ls('mk_notes')); a.ctx.close()
go(f)

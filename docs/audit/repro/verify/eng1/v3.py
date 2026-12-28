from lib import *
def second(a):
    B=App.__new__(App); B.ctx=a.ctx; B.base=a.base; B.err=[]; B.p=a.ctx.new_page(); B.p.route('**/*',lambda r: r.continue_() if 'localhost' in r.request.url else r.abort()); B.reload(); return B
def vis(a):
    a.p.bring_to_front(); a.js("Object.defineProperty(document,'hidden',{get:()=>window.__h,configurable:true});window.__h=true;document.dispatchEvent(new Event('visibilitychange'));window.__h=false;document.dispatchEvent(new Event('visibilitychange'))"); a.tick(300)
def f(b,port):
    print('=====',port)
    for i in range(3):
        a=phone(b,port,n=1); B=second(a); 
        for d in (2,3,4,5): B.done(d)
        vis(a); st1=a.st()['tot']; a.done(2); a.tick(300); B.reload(); print('progress: B did 5 wirds (100p); old window after hide/show shows',st1,'; after one «تمّ» there, storage now',s(B)); a.ctx.close()
        a=phone(b,port,n=1); B=second(a)  # another khatma
        B.click('#btnSettings'); B.tick(100); B.click('#khAdd'); B.p.fill('#kfN','مراجعة'); B.p.fill('#kfD','7'); B.click('#kfOk'); B.tick(300); B.click('#mClose'); B.done(1); B.done(2); x=s(B)
        vis(a); a.done(2); B.reload(); print('khatma: B on 7-day',x,'| after «تمّ» in old window ->',s(B)); a.ctx.close()
        # notes through the ayah window API used by its text box
        a=phone(b,port); B=second(a); n=a.js("Object.keys(window.__MK).filter(k=>/note/i.test(k))"); 
        if n:
            B.js("n=>window.__MK[n].set('2:5','from B',2)",n[0]); vis(a); a.js("n=>window.__MK[n].set('3:5','from A',50)",n[0]); print('notes',n[0],a.ls('mk_notes'))
        else: print('no notes api')
        a.ctx.close()
    # read only: does merely reopening the old window (no action) write?
    a=phone(b,port,n=1); B=second(a); [B.done(d) for d in (2,3)]; vis(a); B.reload(); print('old window only shown, no action ->',s(B)); 
    vis(a); a.reload(); print('old window reloaded ->',s(a)); a.ctx.close()
go(f)

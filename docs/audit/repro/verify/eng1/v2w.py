from lib import *
def f(b,port):
    print('=====',port)
    for opt in (0,1,2):
        for i in range(3):
            o=phone(b,port,n=10); export(o,'v2w.json'); c=App(b,port,T,welcomed=False); c.js("localStorage.setItem('mk_lock_ask','never')"); c.click('#wlNext'); c.tick(300); lab=c.js("o=>document.querySelector('[data-sch=\"'+o+'\"]').innerText",opt); c.click(f'[data-sch="{opt}"]'); c.tick(500); c.click('#wlNkc'); c.tick(300); c.click('#wlDone'); c.tick(300)
            x=s(c); r=imp_file(c,'v2w.json'); print(opt,lab.replace('\n',' ')[:60],'\n  welcome->',x[:40],c.ls('mk_kh_active'),'\n  restored',r,s(c)); o.ctx.close(); c.ctx.close()
go(f)

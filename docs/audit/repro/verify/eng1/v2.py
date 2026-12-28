from lib import *
def f(b,port):
    print('=====',port)
    P='v2.json'
    def case(lbl,src,dst):
        for i in range(3):
            a=phone(b,port,**src); export(a,P); c=phone(b,port,**dst); d0=s(c); r=imp_file(c,P)
            if i==0: print(lbl,'\n   source',s(a),'\n   target',d0,'\n   ->',r,s(c)) 
            else: print('   again',s(c)[:30])
            a.ctx.close(); c.ctx.close()
    case('A default 10 wirds -> new phone default untouched',dict(n=10),dict(start='2026-12-10'))
    case('B default 10 wirds -> phone default with 4 wirds',dict(n=10),dict(n=4))
    case('C default 10 wirds -> phone set to 10 days',dict(n=10),dict(days=10))
    case('C2 default 3 wirds -> phone set to 60 days',dict(n=3),dict(days=60))
    case('D 10-day khatma 2 wirds -> default phone',dict(days=10,n=2),dict())
    case('E untouched default (no wird) -> phone with 4 wirds',dict(start='2026-12-10'),dict(n=4))
    # old backup: only the four v1 keys
    for i in range(3):
        o={'app':'MAMINA-Khatma','version':'1.0','exportedAt':'2026-12-05T00:00:00Z','data':{'completed_pages':json.dumps({f'day_{d}':['prayer_0','prayer_1','prayer_2','prayer_3','prayer_4'] for d in(1,2,3)}),'cycle_start':'2026-12-01','archived_khatmas':'[]','hijri_offset':'0'}}
        c=phone(b,port,start='2026-12-10'); r=imp_paste(c,json.dumps(o)); e=phone(b,port,n=8); r2=imp_paste(e,json.dumps(o)); print('F v1 backup (3 wirds) -> new phone',r,s(c),'\n                        -> phone with 8 wirds',r2,s(e)); c.ctx.close(); e.ctx.close()
go(f)

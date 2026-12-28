from lib import *
def f(b,port):
    print('=====',port)
    for i in range(3):
        for nm in ('ختمة "رمضان"','ختمة “رمضان”','ختمة «رمضان»',"ختمة ‘رمضان’"):
            a=phone(b,port,name=nm,n=3); path=f'/tmp/claude-0/s/785542743540/scratchpad/audit/verify/eng1/b.json'; t=export(a,path); 
            c=phone(b,port); r1=imp_file(c,path); x=s(c); d=phone(b,port); r2=imp_paste(d,t); print(nm,'| file',r1,'|',x if r1=='RESTORED' else '','| paste',r2); 
            # undo on phone whose own data have the name
            z=phone(b,port,n=1); zt=export(z,path+'2'); imp_file(a,path+'2'); u=undo(a); print('    undo:',u,s(a)); [q.ctx.close() for q in (a,c,d,z)]
    # text wholly smart-quoted by a keyboard/messenger: the case the replace was made for
    a=phone(b,port,n=2); t=export(a,'b3.json'); import re
    k=[0]
    def q(m): k[0]+=1; return '“' if k[0]%2 else '”'
    print('all quotes curled, paste:',imp_paste(a,re.sub('"',q,t)))
go(f)

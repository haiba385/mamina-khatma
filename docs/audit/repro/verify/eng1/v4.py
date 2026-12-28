from lib import *
def f(b,port):
    print('=====',port); P='v4.json'
    for lbl,me,other in (('default(10w) restore 10-day(2w)',dict(n=10),dict(days=10,n=2)),('default(10w) restore default(4w)',dict(n=10),dict(n=4)),('10-day(2w) restore default(4w)',dict(days=10,n=2),dict(n=4)),('default untouched, restore default(4w)',dict(),dict(n=4))):
        for i in range(3):
            o=phone(b,port,**other); export(o,P); a=phone(b,port,**me); x=s(a); k0=a.js("Object.keys(localStorage).sort()"); r=imp_file(a,P); y=s(a); u=undo(a); z=s(a)
            if i==0: print(lbl,'\n   before ',x,'\n   restored',r,y,'\n   undo   ',u,z,'\n   left over keys',[k for k in a.js("Object.keys(localStorage).sort()") if k not in k0])
            else: print('   again: identical to before =',x==z)
            o.ctx.close(); a.ctx.close()
go(f)

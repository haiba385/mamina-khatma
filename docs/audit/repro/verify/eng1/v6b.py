from v6lib import *
def f(b,port):
    print('=====',port)
    for i in range(3):
        a=begin(b,port,'7:76',160,'big'); 
        rows=a.js("__MK.loadAll().then(r=>r.filter(x=>x[1]==7&&(x[2]==76||x[2]==77||x[2]==78)).map(x=>x[3].replace(/[٠-٩]/g,'').trim()))")
        a.js("say('امين',true)"); [a.tick(250) for _ in range(8)]; p0=a.js(INFO,'7:76')
        ws=' '.join(rows).replace('۞','').split(); t='امين'; seq=[]
        for n in range(0,len(ws)):
            t+=' '+ws[n]; a.js("t=>say(t,false)",t); a.tick(500)
            if n+1 in (5,10,16,17,20,24): x=a.js(INFO,'7:76'); seq.append((n+1,x['late'],x['firstVisibleWordOffset'],x['firstWordY']))
        print('start late',p0['late'],'first visible word',p0['firstVisibleWordOffset'],'| (words recited, position, first visible word, y of word 0):',seq)
        a.js("t=>say(t,true)",t+' الله أكبر'); [a.tick(500) for _ in range(6)]; print('   rukuʿ after',len(ws),'words -> saved',a.ls('mk_rec')['k'],a.js("__PRAY.state().st")); a.ctx.close()
        # bow at once after only the hidden ayah start (5 words)
        a=begin(b,port,'7:76',160,'big'); a.js("say('امين',true)"); [a.tick(250) for _ in range(8)]; a.js("t=>say(t,true)",'امين '+' '.join(ws[:9])+' الله أكبر'); [a.tick(500) for _ in range(80)]; print('   rukuʿ after 9 words (still in 7:76) -> saved',a.ls('mk_rec')['k'],a.js("__PRAY.state().st")); a.ctx.close()
go(f)

from lib import *
SR="""window.SpeechRecognition=window.webkitSpeechRecognition=function(){window.__sr=this;this.start=()=>{setTimeout(()=>{this.onstart&&this.onstart({type:'start'})},10)};this.stop=this.abort=()=>{}};
window.say=(t,f)=>{const r=[{transcript:t,confidence:.9}];r.isFinal=!!f;__sr.onresult({results:[r],resultIndex:0})}"""
INFO="""k=>{const L=__LIVETS,q=L.pos(),B=rBody.getBoundingClientRect(),W=[...document.querySelectorAll('#rBody .aya[data-k="'+k+'"]')];
let first=-1;for(let i=0;i<L.count();i++)if(L.ref(i).k===k){first=i;break}
const el=first>=0?L.ref(first).el:null,r=el&&el.getBoundingClientRect();
const vis=[];for(let i=Math.max(0,first-5);i<L.count()&&vis.length<4;i++){const e=L.ref(i).el.getBoundingClientRect();if(e.top>=B.top-2&&e.bottom<=B.bottom+2&&e.right>0&&e.left<innerWidth)vis.push(i-first)}
return {st:__PRAY.state().st,pos:q,want:first,late:q-first,posWord:L.ref(q)?L.ref(q).k+' '+L.ref(q).w:null,firstWordY:r?Math.round(r.top):null,viewH:Math.round(B.height),firstVisibleWordOffset:vis[0],toast:toast.hidden?'':toast.textContent}}"""
def begin(b,port,k,p,view,how='amen',turn='scroll'):
    a=App(b,port,T,ls={'cycle_start':'2026-12-01','mk_rec':{'page':p,'k':k,'t':1796800000000},'mk_turn':turn,'mk_lt_ok':'1','mk_pr_how':how,'mk_pr_fat':'0'},view=view); a.p.add_init_script(SR); a.reload(); a.click('#btnPray')
    for _ in range(12): a.tick(200)
    a.p.wait_for_selector('#prGo',state='attached',timeout=5000); a.click('#prGo')
    for _ in range(5): a.tick(200)
    return a
def f(b,port):
    print('=====',port)
    CASES=[('2:141',21,'control, no mark'),('20:124',321,'mark, FIRST ayah of wird 17'),('2:25',5,'mark, early in wird 1'),('2:43',7,'mark'),('2:157',24,'mark'),('41:37',480,'mark, end of wird 24'),('41:36',480,'control beside 41:37')]
    import json as J; rows=J.load(open('/tmp/claude-0/s/785542743540/scratchpad/audit/src236/dist/qd/warsh/data/warshData_v10.json')); R={f"{x['sura_no']}:{x['aya_no']}":(int(str(x['page']).split('-')[0]),x['aya_text'].strip()) for x in rows}
    CASES=[(k,R[k][0],l+(' [has ۞]' if R[k][1][0]=='۞' else ' [no ۞]')) for k,_,l in CASES]
    # last marked ayah of several wirds (largest shift)
    for w in (1,8,12,22,29):
        c=[k for k,(p,t) in R.items() if (w-1)*20<p<=w*20 and t[0]=='۞']; 
        if c: CASES.append((c[-1],R[c[-1]][0],f'last mark of wird {w} [has ۞], {len(c)-1} marks before'))
    for view in ('big','print'):
        for k,p,l in CASES:
            out=[]
            for i in range(3 if view=='big' else 1):
                a=begin(b,port,k,p,view); s0=a.js("__PRAY.state().st")
                if s0!='off':
                    a.js("say('امين',true)"); 
                    for _ in range(8): a.tick(250)
                x=a.js(INFO,k); x['before']=s0; out.append(x); 
                if i==0 and view=='big' and k in('41:37',CASES[7][0]): a.p.screenshot(path=f"v6_{port}_{k.replace(':','_')}.png")
                rec=a.ls('mk_rec')
                a.ctx.close()
            print(view,k,'p',p,l,out[0],'same x%d'%len(out) if all(o['late']==out[0]['late'] and o['st']==out[0]['st'] for o in out) else [(o['late'],o['st']) for o in out],'rec',rec['k'])
go(f)

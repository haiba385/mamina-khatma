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

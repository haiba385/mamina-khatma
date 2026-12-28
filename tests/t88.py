import asyncio, sys
from playwright.async_api import async_playwright
exec(open('t87.py').read().split('ST=')[0].split('import async_playwright')[1])
PORT=sys.argv[1] if len(sys.argv)>1 else '8766'
# قراءة جهرية لآلاف الكلمات مع أخطاء خدمة تميل إلى ألفاظ الأوامر
JS="""async function(a){var how=a[0],R=window.__PRAY,L=window.__LIVETS,out=[],rnd=(function(s){return function(){s=(s*16807)%2147483647;return s/2147483647}})(7);
 function lev(a,b){var p=[],c,i,j;for(j=0;j<=b.length;j++)p[j]=j;for(i=1;i<=a.length;i++){c=[i];for(j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]}
 function feed(alts,f){var r=alts.map(function(t){return{transcript:t}});r.isFinal=f;window.__sr.onresult({results:[r],resultIndex:0})}
 feed([how==='amen'?'امين':'الله أكبر'],true); if(how==='takbir')feed(['الله أكبر امين'],true); window.__sr.onend(); await new Promise(r=>setTimeout(r,200));
 var n=Math.min(L.count()-60,a[1]),t='',alt='',lost=0,rec=0,k=0,black=false,first=null;
 for(var i=L.pos();i<n;i++){var w=L.ref(i).w,s=L.ref(i).s,x=w; if(lev(s,'كبر')<=2&&s.length>=3)x='أكبر'; else if(lev(s,'مين')<=1)x='آمين'; else if(s==='عليهم'||s==='سو')x=s==='سو'?'السلام':'عليكم';
  t+=' '+(rnd()<0.15&&x!==w?x:w); alt+=' '+x; feed([t,alt],false); if(++k%8===0)await new Promise(r=>setTimeout(r,12));
  var st=R.state().st; if(st!=='read'&&!black){black=true;lost++;if(!first)first=L.ref(i).k+' '+L.ref(Math.max(0,i-1)).w+' '+w} else if(st==='read'&&black){black=false;rec++}
  if(st==='off')break; if(k%45===0){t='';alt='';window.__sr.onend();await new Promise(r=>setTimeout(r,130))}}
 return how+' words '+k+' | screen lost '+lost+' | self-recovered '+rec+' | first at '+first+' | pos '+L.pos()+'/'+i;}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for how,cs in [('amen','2026-12-26'),('takbir','2026-12-25')]:
            ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.add_init_script(init(how,30).replace('2026-12-25',cs)+"localStorage.setItem('mk_lt_eng',localStorage.getItem('mk_lt_eng')||'b');localStorage.setItem('mk_lock_ask','never');localStorage.setItem('mk_welcomed','1');")
            pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
            await pg.goto('http://localhost:%s/'%PORT); await pg.wait_for_timeout(1500); await pg.evaluate("document.getElementById('btnPray').click()"); await pg.wait_for_timeout(2300)
            await pg.evaluate("document.getElementById('prGo').click()"); await pg.wait_for_timeout(300)
            print(PORT,await pg.evaluate(JS,[how,2400]),'errors',errs[:2],flush=True); await ctx.close()
        await b.close()
asyncio.run(main())

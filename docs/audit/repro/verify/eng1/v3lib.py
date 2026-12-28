from lib import *
def second(a):
    B=App.__new__(App); B.ctx=a.ctx; B.base=a.base; B.err=[]; B.p=a.ctx.new_page(); B.p.route('**/*',lambda r: r.continue_() if 'localhost' in r.request.url else r.abort()); B.reload(); return B
def vis(a):
    a.p.bring_to_front(); a.js("Object.defineProperty(document,'hidden',{get:()=>window.__h,configurable:true});window.__h=true;document.dispatchEvent(new Event('visibilitychange'));window.__h=false;document.dispatchEvent(new Event('visibilitychange'))"); a.tick(300)

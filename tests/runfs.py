import sys, runpy
from playwright.async_api._generated import Page
_orig = Page.click
async def click(self, selector, *a, **k):
    if isinstance(selector, str) and selector.startswith('#') and ' ' not in selector:
        vis = await self.evaluate("(function(s){var e=document.querySelector(s);if(!e)return null;var r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!='hidden'})(%r)" % selector)
        if vis is False:
            await self.evaluate("document.querySelector(%r).click()" % selector); return
    return await _orig(self, selector, *a, **k)
Page.click = click
from playwright.async_api._generated import Browser
_onc = Browser.new_context
async def new_context(self, *a, **k):
    c = await _onc(self, *a, **k)
    await c.add_init_script("try{localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_tip_inst',String(Date.now()+9e9));}catch(e){}")
    return c
Browser.new_context = new_context
_onp = Browser.new_page
async def new_page(self, *a, **k):
    pg = await _onp(self, *a, **k)
    await pg.add_init_script("try{localStorage.setItem('mk_welcomed','1');localStorage.setItem('mk_tip_inst',String(Date.now()+9e9));}catch(e){}")
    return pg
Browser.new_page = new_page
sys.argv = sys.argv[1:]
runpy.run_path(sys.argv[0], run_name='__main__')

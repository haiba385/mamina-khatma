# eng7: run a test with the browser date shifted by DAYS (env), like runfs.py otherwise
import sys,runpy,os
from playwright.async_api._generated import Browser
D=int(os.environ['DAYS']); S="(()=>{var O=Date,d=%d*864e5;function F(...a){if(!new.target)return new O(O.now()+d).toString();return a.length?new O(...a):new O(O.now()+d)}F.prototype=O.prototype;F.now=()=>O.now()+d;F.parse=O.parse;F.UTC=O.UTC;window.Date=F})();"%D
_c=Browser.new_context
async def nc(self,*a,**k):
    c=await _c(self,*a,**k); await c.add_init_script(S); return c
Browser.new_context=nc
sys.argv=sys.argv[1:]; runpy.run_path(sys.argv[0],run_name='__main__')

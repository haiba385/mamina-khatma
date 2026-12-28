"""EN7-11 - test quality: injects 5 faults in a private copy and runs the related tests.
Before: sh mut.sh (copy of the build with raw js in ./mut), serve ./mut on port 9371, and tests_m/ = tests/ with port 9371.
Expected: tests fail. Actual: all return 0 with errors []. Full setup: eng7/mut.sh, eng7/tests_m."""
import subprocess,shutil,re,os
E='/tmp/claude-0/s/785542743540/scratchpad/audit/eng7/'; SP=E+'../src236/public/'
M={'M1 progress never saved':('app.js',"function saveCompleted() { LS.set('completed_pages', JSON.stringify(S.completed)); }","function saveCompleted() { }",['t60','t64','t75','t84']),
'M2 omitted words never flagged red':('livetasmee.js',"red = md === 'strict' || len >= 2 ||","red = false && ( md === 'strict' || len >= 2 ||",['t94','t61']),
'M3 undo keeps the wrong position':('app.js',"REC = e.prev.rec || null;","",['t60','t64']),
'M4 each dhikr tap counts twice':('adhkar.js',"(st[it.key] || 0) + delta));","(st[it.key] || 0) + 2 * delta));",['t92','t69','t71','t78b']),
'M5 «ولذكر الله أكبر» guard removed (prayer)':('app.js',"if (prTextAkbar()) return;","",['t83','t85','t88'])}
for name,(f,a,b,ts) in M.items():
    s=open(SP+f).read(); assert s.count(a)==1,(name,s.count(a)); s=s.replace(a,b)
    if name[:2]=='M2': s=s.replace("(md === 'mid' && ref[r.b].s.length >= 3);","(md === 'mid' && ref[r.b].s.length >= 3));")
    open(E+'mut/'+f,'w').write(s); subprocess.run(['node','--check',E+'mut/'+f],check=True)
    for t in ts:
        c=['python3',t+'.py'] if t in('t94','t88') else ['python3','runfs.py',t+'.py']
        try: r=subprocess.run(c,cwd=E+'tests_m',capture_output=True,text=True,timeout=400); rc=r.returncode; out=r.stdout+r.stderr
        except subprocess.TimeoutExpired: rc='TIMEOUT'; out=''
        open(E+f'out_m/{name[:2]}_{t}.txt','w').write(out)
        bad=[l for l in out.splitlines() if re.search(r'Traceback|Error:',l)]+[l for l in out.splitlines() if re.search(r'errors\b.*\[(?!\])',l)]
        o=open(E+f'out/{t}.txt').read().splitlines(); d=[l for l in out.splitlines() if l not in o]
        print(name,'|',t,'rc',rc,'| README criterion:','PASS (regression missed)' if rc==0 and not bad else 'FAIL (caught)','| lines differing from baseline',len(d),flush=True)
        for l in d[:4]: print('      ',l[:230])
    shutil.copy(SP+f,E+'mut/'+f)

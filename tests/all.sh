for t in 60 61 62 63 64 65 66 67 68 68b 69 70 71 72 73 74 75 76 78 78b 79 80 81 82 83 84 85 86 87 89 91 28 56 92; do
 (pgrep -f 8766 >/dev/null || (bash serve.sh >/dev/null 2>&1 &)); 
 case $t in 65|72|91) c="python3 t$t.py";; 89) c="python3 t$t.py 8766";; *) c="python3 runfs.py t$t.py";; esac
 timeout 200 $c > out_$t.txt 2>&1; echo "t$t rc=$? $(grep -iE 'errors|Traceback|Error:' out_$t.txt | grep -v agent-proxy | tail -2 | tr '\n' ' ' | cut -c1-160)"; done; echo ALLDONE

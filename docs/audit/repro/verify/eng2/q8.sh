S=/tmp/claude-0/s/785542743540/scratchpad/audit
while ! grep -q ALLDONE v7.out; do sleep 3; done
A=112001,112002,112003,112004; F=113001,113002,113003,113004,113005; N=114001,114002,114003,114004,114005,114006
r(){ for i in $(seq $1); do $S/slot timeout 290 python3 v7.py "${@:2}" 2>&1 | grep -v "^\[\|^- \|^If\|^Use"; done; }
r 3 live 186 8:76 008075,009001,009002,009003
r 3 live 604 112:1 $A,$F,B,$N
echo ALL8

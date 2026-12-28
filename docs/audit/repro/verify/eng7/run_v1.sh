cd "$(dirname $0)"; S=../../slot
for port in 9236 9231; do for path in grid end mark; do $S timeout 900 python3 v1.py $port 12 $path 3; done; done > v1_out.txt 2>&1
$S timeout 900 python3 v1.py 9236 23 end 1 > v1_claim.txt 2>&1; echo DONE >> v1_claim.txt

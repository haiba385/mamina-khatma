cd "$(dirname $0)"; S=../../slot
$S timeout 500 python3 v2.py 9236 isha read 3 > v2_9236_isha_read.txt 2>&1
$S timeout 500 python3 v1.py 9236 8 grid 3 > v1_9236_grid.txt 2>&1
$S timeout 500 python3 v2.py 9236 fajr dark 3 > v2_9236_fajr_dark.txt 2>&1
$S timeout 500 python3 v1.py 9236 8 end 3 > v1_9236_end.txt 2>&1
$S timeout 500 python3 v1.py 9236 8 mark 3 > v1_9236_mark.txt 2>&1
$S timeout 500 python3 v2.py 9231 isha read 3 > v2_9231_isha_read.txt 2>&1
$S timeout 500 python3 v1.py 9231 8 end 3 > v1_9231_end.txt 2>&1
$S timeout 500 python3 v1.py 9231 8 mark 3 > v1_9231_mark.txt 2>&1
$S timeout 500 python3 v1.py 9236 23 end 1 > v1_claim23.txt 2>&1
echo DONE > done.txt

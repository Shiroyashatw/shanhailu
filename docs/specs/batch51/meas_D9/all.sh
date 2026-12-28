#!/usr/bin/env bash
# 全部重量一次：bash all.sh 輸出資料夾 [哪幾支…]　（R=別的 clone 可量別的版本；一支一支跑）
cd "$(dirname "$0")"; O=${1:?輸出資料夾}; shift; mkdir -p "$O"; C=../meas_C3
W=" ${*:-ring swarm fu bow scare mage dun ring3 pals perf} "; on() { [[ $W == *" $1 "* ]]; }
on ring  && node run.js d1_ring.js '{"n":40,"p":1}' "$O/ring.txt"
on swarm && node run.js $C/m4_swarm.js '{"n":40,"c":[2,3,4],"t":[0,1,2,3]}' "$O/swarm.txt"
on fu    && node run.js d4_fu.js '{"n":60}' "$O/fu.txt"
on bow   && node run.js d5_bow.js '{"n":24}' "$O/bow.txt"
on scare && node run.js d7_scare.js '{"n":60}' "$O/scare.txt"
on mage  && node run.js d8_mage.js '{"n":80}' "$O/mage.txt"
on dun   && node run.js $C/m5_dun.js '{"n":4}' "$O/dun.txt"
on ring3 && node run.js $C/m7_ring3.js '{"n":40}' "$O/ring3.txt"
on pals  && node run.js d3_pals.js '{"n":30}' "$O/pals.txt"
on perf  && node run.js perf.js '{"n":20,"g":1}' "$O/perf.txt"
true

#!/usr/bin/env bash
# 全部重量一次：bash all.sh 輸出資料夾　（R=別的 clone 可量別的版本；一支一支跑，閒時約 12 分鐘）
cd "$(dirname "$0")"; O=${1:?輸出資料夾}; mkdir -p "$O"
node run.js m1_tech.js '{"n":80}' "$O/m1.txt"
node run.js m2_fu.js '{"n":60}' "$O/m2.txt"
node run.js m3_pals.js '{"n":60}' "$O/m3.txt"
node run.js m4_swarm.js '{"n":60}' "$O/m4.txt"
node run.js m5_dun.js '{"n":4}' "$O/m5.txt"
node run.js m6_ride.js '{"n":60}' "$O/m6.txt"
node run.js m7_ring3.js '{"n":60}' "$O/m7.txt"
node run.js m8_eco.js '{}' "$O/m8.txt"
node run.js m8_eco.js '{"world":1}' "$O/m8w.txt"

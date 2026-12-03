#!/bin/bash
# num-shl-steal-decay：A 表與 B 表全部重跑（4 核約 35–40 分鐘）
cd "$(dirname "$0")"
mkdir -p ../csv/log
J=../csv/log/jobs.txt
{
echo "node econ.js 200 31 base > ../csv/log/econ_base.log 2>&1"
echo "AGENT_SELL_ALL=1 node econ.js 200 31 sellall > ../csv/log/econ_sellall.log 2>&1"
echo "AGENT_NO_YECAI=1 node econ.js 200 31 noyecai > ../csv/log/econ_noyecai.log 2>&1"
for k in main 0 0.25 0.5 1 1.5 2 2.5 3 4; do echo "SHL_DECAY=$k node steal.js 200 30 newC2 0,25,80,92 exp thr > ../csv/log/steal_k$k.log 2>&1"; done
} > $J
xargs -P 4 -I{} bash -c '{}' < $J
SHL_DECAY=0.25 node arb.js 1129 1 > ../csv/log/arb_k0.25.log; for k in main 0 0.25 0.5 1 1.5 2 2.5 3 4; do SHL_DECAY=$k node sideeff.js 1129 120 > /dev/null; done; node steal_sum.js 30

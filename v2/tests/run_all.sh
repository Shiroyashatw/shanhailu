#!/usr/bin/env bash
# 依序跑全部測試（一次一支，不平行：機器忙會讓有些測試更不穩），失敗的自動單獨重跑一次，最後印三張清單。
# 用法：bash v2/tests/run_all.sh [只跑哪幾支，例如 hud dyn farm]
#   LOGDIR=資料夾   每支的輸出存這裡（預設 /tmp/v2tests）
#   TO=秒           每支的時限（預設 900）
# 結束碼：有「真的失敗」就是 1。
cd "$(dirname "$0")" || exit 2
LOGDIR=${LOGDIR:-/tmp/v2tests}; TO=${TO:-900}; mkdir -p "$LOGDIR"
SKIP=" lookshots iconsheet keylib cpulib hold _mgplay _perf _dunev_sample "   # 不是測試：出圖的、共用手腳、量效能的
if [ $# -gt 0 ]; then names="$*"; else names=$(ls *.js | sed 's/\.js$//'); fi
pass=(); flaky=(); fail=()
run() { timeout "$TO" node "$1.js" > "$LOGDIR/$1$2.log" 2>&1; }
why() { { grep -m 3 -E "FAIL|Error|失敗|AssertionError" "$1" || tail -n 3 "$1"; } | tr '\n' ' ' | cut -c1-240; }   # 失敗訊息挑有用的那幾行
for t in $names; do
  case "$SKIP" in *" $t "*) continue ;; esac
  [ -f "$t.js" ] || { echo "沒有 $t.js"; fail+=("$t"); continue; }
  s=$SECONDS
  if run "$t" ""; then pass+=("$t"); echo "一次過　 $t（$((SECONDS - s)) 秒）"
  elif run "$t" ".retry"; then flaky+=("$t"); echo "重跑才過 $t：$(why "$LOGDIR/$t.log")"
  else fail+=("$t"); echo "真的失敗 $t：$(why "$LOGDIR/$t.retry.log")"
  fi
done
echo
echo "一次過（${#pass[@]}）：${pass[*]}"
echo "重跑才過（${#flaky[@]}）：${flaky[*]}"
echo "真的失敗（${#fail[@]}）：${fail[*]}"
echo "輸出在 $LOGDIR"
[ ${#fail[@]} -eq 0 ]

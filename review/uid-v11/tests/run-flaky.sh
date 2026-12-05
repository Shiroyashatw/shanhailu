#!/bin/bash
# 審查用：dev03、v2redoA1 各跑 3 次（基準 344b2f2，雲端 headless Chromium）；原始輸出存 review/uid-v11/tests/
cd "$(dirname "$0")/../../.."
OUT=review/uid-v11/tests
for t in dev03 v2redoA1; do
  for i in 1 2 3; do
    f=$OUT/$t-run$i.txt
    echo "# node tests/e2e-$t.js  run $i  start $(date -u +%FT%TZ)" > $f
    s=$(date +%s)
    node tests/e2e-$t.js >> $f 2>&1
    rc=$?
    echo "# exit code: $rc  elapsed: $(( $(date +%s) - s ))s  end $(date -u +%FT%TZ)" >> $f
  done
done

#!/usr/bin/env bash
# layout80b (5C)：用數值設計師的掃描腳本（numbers/num-shl-shop-econ2 @ 82cecad scripts/，只讀、不複製進 repo）對「本分支的 js」跑同店／跨店套利列舉。
# SHL_PATCH=none＝不套 harness 覆寫（本分支 js 已經自己實作 Q6），所以結果就是本分支的遊戲行為。輸出放 docs/evidence/v2-layout80b/。
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); NUM=82cecad
git -C "$ROOT" cat-file -e "$NUM^{commit}" 2>/dev/null || git -C "$ROOT" fetch -q origin numbers/num-shl-shop-econ2
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
for f in lib.js patch.js arb.js; do git -C "$ROOT" show "$NUM:evidence/num-shl-shop-econ2/scripts/$f" > "$T/$f"; done
# 只改三行：ROOT＝本分支、CSV 寫到暫存、略過清單多一個只在瀏覽器跑的 fps_probe.js（82cecad 之後才有）
sed -i "s#const ROOT = path.join(__dirname, '../../..')#const ROOT = '$ROOT'#; s#const CSV = path.join(__dirname, '../csv')#const CSV = '$T/csv'#; s#^const SKIP = /^(ui|#const SKIP = /^(fps_probe|ui|#" "$T/lib.js"
grep -q "const ROOT = '$ROOT'" "$T/lib.js" && grep -q "const CSV = '$T/csv'" "$T/lib.js" && grep -q "SKIP = /^(fps_probe|" "$T/lib.js"
(cd "$T" && SHL_PATCH=none node arb.js > "$T/arb.log")
E="$ROOT/docs/evidence/v2-layout80b"; mkdir -p "$E"
cp "$T/csv/arb_same_shop_pre.csv" "$E/arb_enum.csv"; cp "$T/csv/arb_cross_shop_pre.csv" "$E/arb_cross_shop.csv"; cp "$T/csv/arb_result_pre.json" "$E/arb_result.json"; cp "$T/arb.log" "$E/arb.log"
echo "arb_enum.csv：$(($(wc -l < "$E/arb_enum.csv") - 1)) 組；>0：$(awk -F, 'NR>1 && $13>0' "$E/arb_enum.csv" | wc -l)"

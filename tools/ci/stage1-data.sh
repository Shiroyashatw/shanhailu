#!/usr/bin/env bash
# 第 1 段資料自檢（CI 與本機都能跑）：TA d384f9c 的 check_data.py 要過；data/stage1 的複本要跟 TA 原檔逐位元相同（來源表 data/stage1/SOURCE.md）。
set -euo pipefail
TA=f8d88ae16eb814354a1d88ac6a186d4fd0f0479c
git cat-file -e "$TA^{commit}" 2>/dev/null || git fetch -q origin assets/stage1-ta-2026-12-02
D=$(mktemp -d); trap 'rm -rf "$D"' EXIT
git archive "$TA" tools/stage1 | tar -x -C "$D"
python3 "$D/tools/stage1/tools/check_data.py"
S="$D/tools/stage1"
while read -r here there; do
  f="data/stage1/$here"; [ "$here" = furniture-parts.json ] && f=docs/handoff/layout80c/ref/furniture-parts.json   # layout80c：data 版改了 counter_top 的 mat（TA6 段檢查只差那一欄）
  cmp "$f" "$S/$there" || { echo "$f 跟 TA $there 不同"; exit 1; }
done <<'LIST'
huiyao-44x36-layout.json layout/huiyao-44x36-layout.json
gd05-smith-interior.json interior/gd05-smith-interior.json
goods-sizes.json interior/goods-sizes.json
goods-placement.json interior/goods-placement.json
furniture-parts.json specs/furniture-parts.json
wall-light-multipliers.json lighting/wall-light-multipliers.json
textures/S1-WALL-E-03_proc_32x32_N.png textures/S1-WALL-E-03_proc_32x32_N.png
atlas/resident_atlas.json atlas/resident_atlas.json
atlas/resident_atlas_rgba.png atlas/resident_atlas_rgba.png
LIST
echo "data/stage1：9 個檔跟 TA $TA 相同"
# v2 大關②：66×54 版面檔與鐵鋪室內 v2（TA 277b816，只新增檔）
TA2=277b8163bf0d8520ef1cbb0ddb85a4029eae3cd8
git cat-file -e "$TA2^{commit}" 2>/dev/null || git fetch -q origin assets/stage1-ta-2026-12-02
for f in layout/tanyao-66x54-layout.json interior/gd05-smith-interior-v2.json; do
  git show "$TA2:tools/stage1/$f" | cmp - "data/stage1/$(basename $f)" || { echo "data/stage1/$(basename $f) 跟 TA $TA2 $f 不同"; exit 1; }
done
echo "data/stage1：66×54 版面檔、鐵鋪室內 v2 跟 TA $TA2 相同"
# v2 大關② 第四輪：stage1-params.json 換成 TA v1.2（9232eed，只新增檔：新路徑 params/stage1-params-v1.2.json；舊路徑仍是舊版）
TA3=9232eed7b4cb4a60911f6f65b287a9d76bb72eb4
git cat-file -e "$TA3^{commit}" 2>/dev/null || git fetch -q origin assets/stage1-ta-2026-12-02
# layout80c 起 data/stage1/stage1-params.json 換成 1.2.5（見 TA6 段）；v1.2 這裡只確認 TA 那份還讀得到、遊戲讀的鍵沒變
git show "$TA3:tools/stage1/params/stage1-params-v1.2.json" > "$D/p12.json" || { echo "讀不到 TA $TA3 params/stage1-params-v1.2.json"; exit 1; }
python3 -c "import json,sys;a,b=json.load(open('$D/p12.json')),json.load(open('data/stage1/stage1-params.json'));f=lambda o:(o['figure_light_v2']['uFigGain'],o['figure_light_v2']['night_ring'],o['shadow_rules']['R4_east_door'],{k:v for k,v in o['material_slots'].items() if k!='plank_dark'});sys.exit(0 if f(a)==f(b) else 'params 遊戲讀的鍵跟 v1.2 不同')"
echo "data/stage1：stage1-params.json 遊戲讀的鍵（uFigGain、night_ring、R4_east_door、material_slots）跟 TA $TA3 v1.2 相同"
# v2 大關② layout80：灰窯 80×96 版面（v2.0.4）與鐵鋪室內 v2.2（TA 89beabd，add-only）
TA4=89beabd044ad7d1cdf70a4a1901aa19a348a909f
git cat-file -e "$TA4^{commit}" 2>/dev/null || git fetch -q origin assets/stage1-ta-2026-12-02
# layout80c 起 data/stage1 換成新版（v2.0.5、v2.2.1，見下面 TA6 段）；89beabd 的舊版原樣留在 docs/handoff/layout80/，這裡改比對那份複本
for f in town-v2-80x96.json interior-smith-v2.2.json HANDOFF-engineer.md town-v2-validate.json town-v2-80x96.png interior-smith-dressing-12x10-v2.2.png INTERIOR-DRESSING.md ask-dev-gather.txt loc-gd11-v0.1.md loc-gd11-v0.1.csv; do
  git show "$TA4:tools/stage1/town-layout-v2/$f" | cmp - "docs/handoff/layout80/$f" || { echo "docs/handoff/layout80/$f 跟 TA $TA4 不同"; exit 1; }
done
python3 -c "import json,sys;v=json.load(open('docs/handoff/layout80/town-v2-80x96.json'))['version'];sys.exit(0 if v=='2.0.4' else 'layout80/town-v2-80x96.json version '+v)"
echo "docs/handoff/layout80：80×96 版面 v2.0.4、鐵鋪室內 v2.2.0（舊版複本）跟 TA $TA4 相同"
# v2 大關② layout80b：鐵鋪 2D 裝飾定稿（AD smith-interior-2d/final；b014932，add-only）。遊戲用原尺寸 12 張；@4x 與 SHA256SUMS 只供人看
TA5=b0149326142acb7894f1935011a6941c20c13164
git cat-file -e "$TA5^{commit}" 2>/dev/null || git fetch -q origin assets/stage1-ta-2026-12-02
P5=tools/stage1/smith-interior-2d/final
git show "$TA5:$P5/SHA256SUMS" | cmp - docs/handoff/layout80b/smith-2d/SHA256SUMS || { echo "SHA256SUMS 跟 TA $TA5 不同"; exit 1; }
n5=0
while read -r _ f; do
  case "$f" in *@4x.png) here="docs/handoff/layout80b/smith-2d/$f" ;; *) here="data/stage1/textures/$f" ;; esac
  git show "$TA5:$P5/$f" | cmp - "$here" || { echo "$here 跟 TA $TA5 $P5/$f 不同"; exit 1; }
  n5=$((n5+1))
done < docs/handoff/layout80b/smith-2d/SHA256SUMS
[ "$n5" = 24 ] || { echo "鐵鋪 2D 應有 24 檔，比對了 $n5"; exit 1; }
echo "data/stage1/textures：鐵鋪 2D 裝飾 12 張（＋@4x 12 張）跟 TA $TA5 相同"
# v2 大關② layout80c：灰窯 80×96 v2.0.5（T2_edge 80×96 座標）、params 1.2.5（decor_unlit、plank_dark）、鐵鋪室內 v2.2.1（N 架 pick_cells 改架前格）
# TA 17c1023（layout80c/）＋7e46b12（layout80c/v2.2.1/），都是 add-only
TA6=17c1023229d5e2fbe38f5cc0875cf39bfb4be489 TA7=7e46b12047dc087faad906caaf7070ef5038e751
git cat-file -e "$TA7^{commit}" 2>/dev/null || git fetch -q origin assets/stage1-ta-2026-12-02
P6=tools/stage1/layout80c
# gdtown2 起 data/stage1/town-v2-80x96.json 換成 v2.0.6（見 TA8 段）；17c1023 的 v2.0.5 原樣留在 docs/handoff/layout80c/ref/，這裡改比對那份複本
git show "$TA6:$P6/town-v2-80x96.json" | cmp - docs/handoff/layout80c/ref/town-v2-80x96.json || { echo "docs/handoff/layout80c/ref/town-v2-80x96.json 跟 TA $TA6 不同"; exit 1; }
# tafix 起 data/stage1/stage1-params.json 換成 1.2.6（見 TA9 段）；17c1023 的 1.2.5 原樣留在 docs/handoff/layout80c/ref/，這裡改比對那份複本
git show "$TA6:$P6/stage1-params-v1.2.5.json" | cmp - docs/handoff/layout80c/ref/stage1-params.json || { echo "docs/handoff/layout80c/ref/stage1-params.json 跟 TA $TA6 stage1-params-v1.2.5.json 不同"; exit 1; }
for f in HANDOFF-engineer.md town-v2-validate.json town-v2-paths.csv town-v2-whistle18.csv town-v2-80x96.png t2_edge.json light-shadow-spec-v1.11.md; do
  git show "$TA6:$P6/$f" | cmp - "docs/handoff/layout80c/$f" || { echo "docs/handoff/layout80c/$f 跟 TA $TA6 不同"; exit 1; }
done
for f in $(git ls-tree -r --name-only "$TA6" "$P6/decor_light/" | sed "s#^$P6/##"); do   # TA 的量測腳本與補丁（參考，不執行）
  git show "$TA6:$P6/$f" | cmp - "docs/handoff/layout80c/$f" || { echo "docs/handoff/layout80c/$f 跟 TA $TA6 不同"; exit 1; }
done
for f in INTERIOR-DRESSING.md; do git show "$TA7:$P6/v2.2.1/$f" | cmp - "docs/handoff/layout80c/$f" || { echo "docs/handoff/layout80c/$f 跟 TA $TA7 v2.2.1 不同"; exit 1; }; done
git show "$TA7:$P6/v2.2.1/interior-smith-v2.2.json" | cmp - docs/handoff/layout80c/ref/interior-smith-v2.2.json || { echo "ref/interior-smith-v2.2.json 跟 TA $TA7 v2.2.1 不同"; exit 1; }
# 1e（light-shadow-spec v1.11）：data 版跟 TA 原版（ref/）只差列出的 mat 欄位——展示台、櫃檯的台面頂 plank_light→plank_dark
# tafix 3b（light-shadow-spec v1.12）：共用 counter_v1 回到 TA 原版（plank_light，不列＝必須相等）；新增 counter_v1_dark＝counter_v1 的複本、只有 counter_top 是 plank_dark；只有 80×96 鐵鋪的櫃檯 C（furniture/4）指向它
python3 tools/ci/json-only-diff.py docs/handoff/layout80c/ref/interior-smith-v2.2.json data/stage1/interior-smith-v2.2.json \
  parts_new/display_2x3_v1/pieces/2/mat=plank_dark parts_new/display_2x2_v1/pieces/2/mat=plank_dark furniture/4/part=counter_v1_dark
DARK=$(python3 -c "import json;c=json.load(open('docs/handoff/layout80c/ref/furniture-parts.json'))['parts']['counter_v1'];assert c['pieces'][2]['name']=='counter_top';c['pieces'][2]['mat']='plank_dark';print(json.dumps(c,ensure_ascii=False))")
python3 tools/ci/json-only-diff.py docs/handoff/layout80c/ref/furniture-parts.json data/stage1/furniture-parts.json "parts/counter_v1_dark=$DARK"
python3 -c "import json,sys;v=[json.load(open(f))['version'] for f in ('data/stage1/town-v2-80x96.json','docs/handoff/layout80c/ref/town-v2-80x96.json','data/stage1/stage1-params.json','data/stage1/interior-smith-v2.2.json')];sys.exit(0 if v==['2.0.7','2.0.5','1.2.6','2.2.1'] else 'versions '+str(v))"
echo "docs/handoff/layout80c/ref：80×96 v2.0.5、params 1.2.5 跟 TA $TA6 相同；鐵鋪室內 v2.2.1 跟 TA $TA7 相同、furniture-parts 跟 f8d88ae 相同（只多 counter_v1_dark）；室內只差展示台台面頂 mat、櫃檯 C 指向 counter_v1_dark"
# v2 大關② gdtown2：灰窯 80×96 v2.0.6（營地 8 件佔地／高度／投影；稅卡灶台、藥爐）。TA ae8a9ec（gdtown2/，add-only）
TA8=ae8a9ece8422431b8e101a4fa7dcb2f0ff4d666f
git cat-file -e "$TA8^{commit}" 2>/dev/null || git fetch -q origin assets/stage1-ta-2026-12-02
P8=tools/stage1/gdtown2
# tafix 起 data/stage1/town-v2-80x96.json 換成 v2.0.7（見 TA9 段）；ae8a9ec 的 v2.0.6 原樣留在 docs/handoff/gdtown2/ref/，這裡改比對那份複本
git show "$TA8:$P8/town-v2-80x96.json" | cmp - docs/handoff/gdtown2/ref/town-v2-80x96.json || { echo "docs/handoff/gdtown2/ref/town-v2-80x96.json 跟 TA $TA8 不同"; exit 1; }
for f in HANDOFF-engineer.md town-v2-validate.json town-v2-paths.csv town-v2-80x96.png SHA256SUMS; do
  git show "$TA8:$P8/$f" | cmp - "docs/handoff/gdtown2/$f" || { echo "docs/handoff/gdtown2/$f 跟 TA $TA8 不同"; exit 1; }
done
echo "docs/handoff/gdtown2/ref：80×96 v2.0.6 跟 TA $TA8 相同；docs/handoff/gdtown2 參考檔 5 個相同"
# v2 大關② tafix：灰窯 80×96 v2.0.7（T2 坡邊 verts／faces、E_n／E_s posts、self_check.walkable 6159）、params 1.2.6（shader_programs_max 64、table_top_slot 文字）。TA 37e6c3e（tafix/，add-only）
TA9=37e6c3e8ea51a6166563673c4428b07bf44846e2
git cat-file -e "$TA9^{commit}" 2>/dev/null || git fetch -q origin assets/stage1-ta-2026-12-02
P9=tools/stage1/tafix
git show "$TA9:$P9/town-v2-80x96.json" | cmp - data/stage1/town-v2-80x96.json || { echo "data/stage1/town-v2-80x96.json 跟 TA $TA9 不同"; exit 1; }
git show "$TA9:$P9/stage1-params-v1.2.6.json" | cmp - data/stage1/stage1-params.json || { echo "data/stage1/stage1-params.json 跟 TA $TA9 stage1-params-v1.2.6.json 不同"; exit 1; }
for f in HANDOFF-engineer.md town-v2-validate.json town-v2-paths.csv town-v2-80x96.png stage1-params-v1.2.6.json light-shadow-spec-v1.12.md SHA256SUMS; do
  git show "$TA9:$P9/$f" | cmp - "docs/handoff/tafix/$f" || { echo "docs/handoff/tafix/$f 跟 TA $TA9 不同"; exit 1; }
done
python3 -c "import json,sys;d=json.load(open('data/stage1/town-v2-80x96.json'));sys.exit(0 if d['self_check']['walkable']==6159 else 'self_check.walkable '+str(d['self_check']['walkable']))"
echo "data/stage1：80×96 v2.0.7、params 1.2.6 跟 TA $TA9 相同；docs/handoff/tafix 參考檔 7 個相同"

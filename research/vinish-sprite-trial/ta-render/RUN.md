# RUN.md — Vinish Chibi Samurai 精靈試作：雲端渲染（給開發工程師）

3D技術美術 2026-12-06（台北）。依據：mumi 12/6 11:16 經幕僚長同意的單次試作；AD 11:2x 交辦。
**這支腳本 TA 沒有在任何機器上跑過 Blender**（TA 不跑 Blender）。純 numpy 的後處理（`sprite_post.py`）已在盒子上用同一個 GLB 的 numpy 光柵器（`analysis/`）端到端測過：`python3 test_sprite_post.py` 20/20。Blender 端的 API 呼叫是照 5.x 寫的，第一次請先跑 smoke。

## 0. 要放進分支的檔案
分支目前只有 `research/vinish-sprite-trial/blender-probe/`。下列檔案由 TA 交付（TA 不碰 repo），請放到 `research/vinish-sprite-trial/ta-render/`，臉章放到 `research/vinish-sprite-trial/faces/`（腳本預設讀 `../faces/faces.json`）。
| 檔 | 用途 |
|---|---|
| `render_vinish_sprites.py` | 主腳本（Blender 內跑） |
| `sprite_post.py` | 後處理（純 numpy；Blender 自帶 numpy 就夠，不用 Pillow） |
| `samurai_parts.py` | AD 的分件腳本，**原封不動**（sha256 `80661f0b…a8c36907`） |
| `test_sprite_post.py` | 選用：一般 Python 跑的單元測試（沒有 `analysis/` 與 GLB 時會跳過端到端那幾項） |
| `../faces/`（AD 的 `faces.json` 與 4 張臉 PNG） | 選用：只用來做預覽與「臉章被頭髮蓋住」檢查 |

GLB 不進 git（照 `DOWNLOAD.md` 下載並驗 sha256；網址失效時才 commit 2 MB 副本）。

## 1. 指令
```bash
B=$SCRATCH/blender/blender-5.3.0-linux-x64/blender          # 你 11:25 裝好的 5.3.0
cd research/vinish-sprite-trial/ta-render
mkdir -p ../evidence/ta-render
curl -sL -o $SCRATCH/chibi-samurai.glb https://vinish-models.pages.dev/chibi-characters/chibi-samurai.glb
echo "6c2defbe4136955b26fafc2b9ccc3dca42ddeb73ee8b1d9bbdc8d72501a0a7b9  $SCRATCH/chibi-samurai.glb" | sha256sum -c -

# (a) smoke：校正球 + S、E 站姿各 1 格，約 1 分鐘（Cycles）
$B -b --factory-startup --python-exit-code 1 --python render_vinish_sprites.py -- \
   --glb $SCRATCH/chibi-samurai.glb --out ../evidence/ta-render/smoke --smoke 2>&1 | tee ../evidence/ta-render/smoke.console.log

# (b) 正式：28 格
$B -b --factory-startup --python-exit-code 1 --python render_vinish_sprites.py -- \
   --glb $SCRATCH/chibi-samurai.glb --out ../evidence/ta-render/run1 --faces ../faces/faces.json 2>&1 | tee ../evidence/ta-render/run1.console.log
```
最後一行是 `RESULT: PASS`、`RESULT: FAIL <項目>` 或 `RESULT: SMOKE`。FAIL 時圖檔照樣寫出，照樣 commit，在回報裡列出 FAIL 的項目。Python 例外會讓 Blender 以 exit code 1 結束（`--python-exit-code 1`）。

常用參數（預設值就是 AD 規格，不用加）：`--engine cycles|eevee|workbench`、`--ss 8`、`--light iso|spec3d|ad_cam|x,y,z`、`--split-y -0.01`、`--walk-phase 0`、`--idle Idle --walk Walk`、`--keep-raw`（保留 EXR 除錯）、`--threads N`。

## 2. 預估時間（4 核、無 GPU）
每格 2 個 pass（ID、法線）→ 28 × 2 = 56 張，加校正球 2 張；每張 320×448、1 sample。
| 引擎 | 每張 | 56 張 | 整支（含匯入、分件約 20–40 s、後處理約 10 s） |
|---|---|---|---|
| **Cycles CPU（預設）** | 約 1–3 s（場景同步＋BVH 為主） | 1–3 分 | **約 2–5 分** |
| Eevee | 約 35 s（你 11:25 實測 512² 34–46 s） | 約 33 分 | 約 35–40 分 |
| Workbench（實驗） | 約 1.5 s | 約 1.5 分 | 約 2–3 分，校正不過就中止 |
smoke 會在 log 印出實測每張秒數與「整支預估」。

## 3. 輸出（`--out` 目錄）
| 檔 | 內容 |
|---|---|
| `body.png`、`hair_front.png`、`hair_back.png` | 三張**同格線**精靈表 280×224：7 欄（stand、walk0…walk5）× 4 列（S、W、E、N），每格 40×56。alpha 只有 0／255；三層像素互不重疊 |
| `frames.json` | 28 筆：`foot_anchor`、`face_anchor`、`head_yaw_deg`、`face`、`layer_order`（格式同 `frames.sample.json`），另加 `ground_origin_px`、`face_window_bbox`、`eye_centroid_px`、`action`、`t` |
| `preview@8x.png` | body → 臉 A（有 `--faces` 時）→ 後髮 → 前髮 疊好，放大 8 倍 |
| `preview_noface@8x.png`、`face_window@8x.png`、`face_window.png` | 空白臉版；黃色＝頭上真的看得到的皮膚（畫臉的範圍） |
| `compare_E_mirror_vs_W@8x.png` | 3 列：W 實渲／E 左右翻／差異（紅＝顏色不同，黃＝輪廓不同） |
| `E_mirror_body.png`、`E_mirror_hair_front.png`、`E_mirror_hair_back.png` | E 列左右翻的 7 格（給 AD 對照） |
| `debug_id.png` | 1× 分層圖（紅身體、綠前髮、藍後髮、黃臉部零件） |
| `check.json` | 自動檢查（見下）；`render` 欄記引擎、版本、ppu、光向、動作名與長度、耗時 |
| `run.log` | 腳本自己的 log（出錯時含 traceback） |
smoke 只出 `smoke_S_stand@8x.png`、`smoke_E_stand@8x.png`、`smoke.json`、`run.log`。

`check.json` 內建檢查：`hem`（最低不透明列含外框 ≤52）、`height`（目標 48±1）、`colours`（身體只用 H20 25 色＋2 個 NEW，頭髮只用 55/90/127/168/13，冷藍黑 0 個）、`alpha`、`layers_disjoint`、`front_hair_over_face`（每向：臉部零件像素被前髮層佔走的比例；臉窗大小）、`face_stamp_A_under_hair`（AD 臉章 A 落在前髮上的像素數）、`W_real_vs_E_mirror`（每格差異像素、輪廓差異像素）、`anchors`、`id_decode`（ID 解不開的像素，應為 0）、`calibration`（校正球：面積比、法線平均誤差 <3°）。`pass_all` 與 `failed` 是總結。

## 4. 放進 draft PR #68 的證據（PR 永不合併）
1. `evidence/ta-render/smoke/` 全部、`smoke.console.log`
2. `evidence/ta-render/run1/` 全部（上表所有檔）、`run1.console.log`
3. PR 留言貼：`git rev-parse HEAD`、完整指令、`blender --version` 第一行、`check.json` 的 `pass_all`／`failed`／`hem`／`height`／`colours.body.n`／`front_hair_over_face`／`W_real_vs_E_mirror`、`render.timing`
4. 不要放 EXR（除非用了 `--keep-raw` 除錯且 AD/TA 要看）、不要放 Blender 安裝檔

## 5. 失敗時怎麼回報（給 AD 與 TA，同一則）
附：指令、exit code、`*.console.log` 最後 80 行、`run.log`、有的話 `smoke.json`／`check.json`。常見情況：
| 訊息 | 意思／先試 |
|---|---|
| `action "Idle" not found … actions present: [...]` | 匯入後的動作名和預期不同。照列出的名字加 `--idle <名> --walk <名>` 重跑一次，並回報名單 |
| `Walk action does not move the mesh` | 5.x 的 action slot 或 NLA 沒套上；回報 log 裡的 actions 名單，不要自己改骨架 |
| `calibration failed {...}` | 這個引擎的 ID／法線解碼不準。Cycles 失敗就試 `--engine eevee` 一次，兩個結果都回報 |
| `GLB sha256 … != expected` | 檔案被換了：改用分支上的副本，或回報新雜湊（`--skip-sha` 只在 AD 同意後用） |
| `KeyError: 'Samurai_Body'` 等（`samurai_parts.setup` 內） | 5.3 匯入器的物件名和 4.2 不同；回報 `bpy.data.objects` 名單 |
| `RESULT: FAIL hem`／`height`／`colours` | 圖照樣交；在 PR 寫出是哪一項、數字多少，TA 調參數 |
| EGL_BAD_MATCH、Vulkan 警告 | 你 11:25 已確認不影響輸出，忽略 |
不要自己改腳本的數值或規則來讓檢查通過；改了請在 PR 寫明改了哪一行。

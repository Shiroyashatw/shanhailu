# 路線 B 試作規格：Vinish「Chibi Samurai」→ 像素立牌（給 3D技術美術 與 工程師）

版本 v0.1，2026-12-06 11:50（台北）。mumi 11:16 核准的一次性例外。**不購買、不用 Mixamo、用模型內建 Walk。** 盤點與實測在 `INVENTORY.md`；授權在 `ATTRIBUTION.md`；下載與雜湊在 `DOWNLOAD.md`。本檔所有數字都是我用 Blender 4.2.3 實際算過／渲過的（無 GPU 的盒子，Eevee Next 可跑；`blender -b` 約 20 秒編 shader，之後每張約 2–3 秒）。

## 0. 先看這 6 件事（會影響設計）
1. **這個 Samurai 沒有髮髻。** 預設戴紅頭盔（金色 V 形前立），頭髮整個被蓋住。要試髮層就**必須拆盔**：預設渲「無盔」版（`helmet=False`）；「有盔」版（`helmet=True`）當附加，髮層會幾乎是空的。
2. **髮層不能單獨渲染再疊上去**：髮罩前半貼在皮膚臉的後面，單獨渲會蓋住整張臉。髮層要用「看得見的像素遮罩」切（§5）。
3. **腿被鐘形長裙蓋住**，Walk 只看得到手臂擺動與裙擺晃動，看不到邁步（`out/walk_sheet.png`）。
4. **裙襬下緣在 PPU 52 時投影到 y≈56.2，剛好貼著 40×56 的底邊**（最多裁掉最後 1 列）；腳底錨點 (20,52) 以下只有約 3.5 列。建議錨點改 (20,51)；未動，等 TA 決定（§1）。
5. **Navy（冷藍）與 Charcoal（冷藍灰）會違反第 1 段「禁冷藍黑」**，建議渲前換成 H20 暖色（§6）。
6. 刀預設不渲（鐵匠不帶刀）。

## 1. 輸出格與尺寸（對齊 H20 基準 `chibi-ai/trial-asf/smith_8dir_manifest.json`）
- 格 **40×56**；**腳底錨點 (20,52)**＝世界原點（腳底中心）投影後落在像素 (20,52)，即連續座標 (20.5, 52.5)。
- 角色高約 **48 px**：**PPU = 52 px／世界單位（1×）**。無盔版髮頂 1.05 → 約 47 px；有盔版前立頂 1.088 → 約 49 px。頭寬約 25 px（H20 約 28 px）。
- 渲染 **4×**＝160×224；ortho_scale＝224／(52×4)＝**1.0769**（Blender 取較大邊）；鏡頭對準原點後加位移：`shift_x = −2/224`、`shift_y = +98/224`（使原點落在 4× 圖 (82,210)）。
- 全表 **7 欄×4 列**＝28 格，280×224 px。列序 **S、W、E、N**；欄序 **stand、walk0…walk5**。

## 2. 相機與朝向
- 正交相機，**俯角 pitch 30°**（仰角 30°看下來），出自 TA 的 `stage1-params.json` camera（pitch 30、yaw 45、立牌「後仰正對鏡頭」一比一）。
- **朝向是「相對螢幕」**（與 H20 八向一致：S＝臉朝螢幕、E＝臉朝右、W＝臉朝左、N＝背對）。yaw 45° 是整個世界繞垂直軸的旋轉，**不改變正交相機看一個直立立牌的樣子**，所以相機只用 pitch。若 TA 要的是「世界羅盤方向」（世界 S 看起來是 3/4 側），請改 `DIR_YAW_OFFSET=45`；預設 0。**這點請 TA 確認。**
- 轉向：在**共同的 ROOT 空物件**上轉 Z（網格沒掛在 Armature 下）。S 0°、E +90°、N 180°、W −90°（Blender，臉朝 −Y）。
- **W 要真渲，不鏡像。** 另外出一張 `compare_E_vs_Wmirror.png`：E 左右翻轉對 W，用來看不對稱處（刀已拿掉、模型近乎左右對稱，差異主要在手臂擺動相位與裙擺）。

## 3. 影格取樣
- **stand＝Idle，t=0**。
- **walk 6 格＝Walk 迴圈均勻取樣：t = k × 0.8 / 6，k = 0…5**（0, 0.133, 0.267, 0.4, 0.533, 0.667 s；Blender 24 fps 即 0, 3.2, 6.4, 9.6, 12.8, 16 幀，用子幀 `frame_set(int, subframe=)`）。**不取 t=0.8**（與 t=0 完全相同，實測姿勢差 1.6e-18）。
- 4 向 × (1+6) = **28 格**。播放時 6 格走完 0.8 s ＝ 7.5 fps（若要與 H20 走路節奏一致由工程師定）。
- Walk 為原地踏步（Hips 只上下 12 mm），不需要消除位移。

## 4. 渲染與風格
1. 4× 渲染（Eevee Next，`film_transparent`，`view_transform=Standard`，無 AA 或最小 filter）。
2. **Toon**：材質用 **Shader to RGB → Color Ramp（常數插值，2–3 階）**。亮暗階只相差 1 階（第 1 段 §3：烘的光要輕，亮緣最多亮 1 階、暗緣最多暗 1 階、高光像素 ≤8%）。
3. **描邊**：反向外殼（Solidify、flip normals、純 `#0d0c0a` 自發光，厚度＝1 px＝1/52＝0.0192 單位）。外輪廓另外在降採樣後補 1 px `#0d0c0a`（見 §6 的順序），**不要內外各描一次造成 2 px 線**。
4. **降採樣**：4×→1×，對平塗 toon 圖取每個 4×4 區塊中心像素（最近鄰）；alpha 只有 0／255。
5. **量化**：最近色（Lab 距離）吸進色票（§6），再加 1 px 外輪廓。
6. 光向見 §7。

## 5. 圖層（各一張同格線的透明 PNG 表）
**類別**由 `scripts/samurai_parts.py` 的 `setup(glb, helmet, props)` 產生（已在 Blender 4.2.3 測過；每類是獨立網格，保留 Armature 修改器與權重，會跟著 Walk 動）：

| 類別 | 內容 | 去向 |
|---|---|---|
| BODY | 其餘全部（含完整頭殼、耳、手、衣、袴） | `body.png` |
| FACE | 6 個臉材質＋Hair_Black 的 6 個眉毛小島（7,648 面） | **不渲**（空白臉） |
| HAIR_F / HAIR_B | 髮罩，以過頭中心且垂直臉向的平面切：`HAIR_SPLIT_Y=−0.01`（3,447／3,321 面） | `hair_front.png`／`hair_back.png` |
| HELMET | 頭盔（5,772 面） | 無盔版不渲；有盔版併入 BODY |
| PROP | 刀（1,072 面） | 不渲 |

1. **`body.png`**：只渲 BODY，**不含臉、髮、盔、刀**。頭殼是完整的，髮下不留洞。
2. **髮層（visible-only）**：(a) 渲一張 ID 圖：BODY＝紅、HAIR_F＝綠、HAIR_B＝藍，平塗無 AA（`scripts/probe_cell.py` 已含此流程，4× 圖在每個 4×4 區塊中心取樣）。(b) 另渲一張只含 HAIR_F＋HAIR_B 的 toon 圖（中性灰材質）。(c) `hair_front` 取 ID 為綠處、`hair_back` 取 ID 為藍處的 (b) 像素。這樣髮層**只含真的看得見的髮**，不會蓋住臉。
3. **髮的色階用我們的灰階**：**55 / 90 / 127 / 168，輪廓 13（#0d0d0d）**，供程式染色。Toon 亮暗階對應這 4 級；每層髮自己的外輪廓用 13。
4. **疊圖順序（所有方向相同，因為遮罩不重疊）**：`body → face → hair_back → hair_front`；N 無臉。`frames.json` 的 `layer_order` 保留逐方向欄位以備日後需要。
5. 附加（有盔版）：`helmet.png`（HELMET 的看得見像素，彩色），髮層可省略。

## 6. 色票與換色
- **色票出處**：H20 基準 25 色（取自 `chibi-ai/trial-asf/smith_8dir_stand_sheet.png`）：`#27241f #0d0c0a #353332 #45403c #cd9476 #3b2518 #6e4a28 #5d3a1c #6f665d #4f2a17 #837a73 #1a1818 #928c80 #be7d5b #865439 #554f3b #1e1713 #9a7040 #61361f #1b1814 #7f7770 #7d1d2f #60360d #fdfdfb #522015`。
- 第 1 段 §2 色票（`/workspace/shanhailu-art/stage1-trial/src/palette_stage1.json`；金屬 `#2b2723 #4b4640 #736d64 #9c958a #c6bfb1`、木、石、赭土、朱紅 `#c23a2a` 等）是**物件與牆地材質**用的，**沒有膚色與衣料**，且明文禁用冷藍黑 `#2c2f36 #38383a #2e3238 #1b2128 #15161a`。人物量化以 **H20 25 色為主**；需要新色（如朱紅第 3 階、金第 3 階）請標「NEW」交 AD 核。
- **渲前換色（Blender 材質底色→暖色，建議；暗／中／亮三階）**：

| 材質 | 暗 | 中 | 亮 |
|---|---|---|---|
| Skin_3 | #865439 | #be7d5b | #cd9476 |
| Lacquer_Red | #522015 | #7d1d2f | NEW |
| Navy → 暖布灰（H20 衣袖） | #45403c | #6f665d | #928c80 |
| Charcoal → 暖深灰 | #1a1818 | #353332 | #45403c |
| Black / Rubber_Black | #1e1713 | #27241f | #353332 |
| Gold | #6e4a28 | #9a7040 | NEW |
| White | #837a73 | #928c80 | #fdfdfb |

- 順序：4× toon → 取中心降採樣 → Lab 最近色量化 → 補外輪廓 `#0d0c0a`（髮層用 13）。

## 7. 光向（TA 光影規格）
- 採 `light-shadow-spec` v1.11（本機最新為 v1.12：`/tmp/shl-cfd/docs/handoff/tafix/light-shadow-spec-v1.12.md`，同一套主光）：主光朝向太陽 **(−0.664, +0.707, +0.242)**（仰角 45°，**從左上來**），第 1 段 §3：立牌上烘的光要輕，遊戲再用整體色調乘數（figure B，人物不做逐像素 Lambert）。
- 該世界向量換到相機空間，太陽略在角色後方（對相機的分量 −0.30），朝鏡頭的面會偏暗。**所以渲染時建議把太陽掛在相機下**：相機空間朝光向量 ≈ **(−0.55, +0.65, +0.52)**（左上前），與「左上、亮暗各 1 階」一致。要嚴格用世界向量請 TA 指定。
- 無環境光以外的補光、無地面陰影、無輪廓光（遊戲端另有主角專用邊光 #c5b8a0，不要烘進圖）。

## 8. `frames.json`（每格一筆；參考實作 `scripts/make_frames_json.py`，樣本 `frames.sample.json`）
```
{ "schema":1, "cell":[40,56], "foot_anchor":[20,52], "ppu_1x":52, "pitch_deg":30,
  "layout":{"cols":["stand","walk0"…"walk5"],"rows":["S","W","E","N"]},
  "layer_order":{"S":["body","face","hair_back","hair_front"], "W":…, "E":…, "N":["body","hair_back","hair_front"]},
  "frames":[{"dir":"S","name":"stand","col":0,"row":0,"foot_anchor":[20,52],
             "face_anchor":[19,23], "head_yaw_deg":0.0, "face":"front"}, … N: "face_anchor":null,"face":"none"] }
```
- **face_anchor**＝「頭前點」投影後取整的像素 (x,y)（格內座標）。頭前點＝綁在 Head 骨上的點，靜止姿勢 Blender 座標 **(0, −0.233, 0.785)**（臉正前方、眼與嘴之間；`samurai_parts.setup()` 回傳 `S['anchor']` 空物件，逐格讀 `matrix_world`）。投影：`x = 20.5 + 52·X'`、`y = 52.5 − 52·(Y'·sin30° + Z·cos30°)`，(X',Y') 是依朝向轉 ROOT 後的世界座標；像素＝floor。
- **head_yaw_deg**＝頭骨朝向相對相機：用第二個綁 Head 骨的點 (0, +0.20, 0.785)（頭後點），前點減後點的水平向量，`atan2(fx, −fy)`；0＝朝鏡頭、+90＝朝螢幕右、±180＝背對。Walk 中頭只擺 ±1°。
- **N 沒有臉**：`face_anchor=null`（不要輸出隱藏點）。
- 樣本實測：S 臉錨 ≈ (20,23)、E ≈ (32,17)；錨點在 Walk 6 格中只動 ≤1 px（頭幾乎不晃）。S 比 E/W 低 6 px，是俯角 30° 讓近處的點投影更低，屬正常。

## 9. 交付物
1. `body.png`、`hair_front.png`、`hair_back.png`（280×224，7×4）；有盔版加 `helmet.png`。
2. `frames.json`。
3. 渲染腳本（Blender，`blender -b -P render_samurai.py -- chibi-samurai.glb out/`），固定參數可重跑；起點可重用 `scripts/samurai_parts.py`、`scripts/probe_cell.py`、`scripts/anchors_probe.py`。
4. `preview@8x.png`（疊好 body＋hair＋face A 或 B）與 `compare_E_vs_Wmirror.png`。
5. 驗收：28 格齊全；W 為真渲；同一格 face_anchor 與 head_yaw 非空（N 除外）；色數 ≤ H20 25 色＋標註的 NEW；全部 alpha 只有 0／255；髮層只有 4 級灰＋13。
- **工具**：Blender 4.2.3 LTS 官方 tarball `https://download.blender.org/release/Blender4.2/blender-4.2.3-linux-x64.tar.xz`（351,870,156 bytes）。無 `xz` 指令時用 `python3 -c "import tarfile;tarfile.open('b.tar.xz').extractall('.')"`（約 12 秒）。盒子上已解開在 `blender-dl/`。

## 10. 手繪臉與蓋章（已備好，等真渲後微調）
- 兩組臉 **A（平靜：點眼、平眉、小嘴）**、**B（溫和：笑眼、淡腮紅、小笑）**，各有正面（S，15×10）與右側面（E，8×10；**W＝E 左右鏡像，錨點 x 也鏡像**）。檔案在 `faces/`，色全取自 H20 色票。`faces/make_faces.py` 重畫。
- `scripts/stamp_faces.py`：依 `frames.json` 的 face_anchor 蓋章並依 `layer_order` 疊所有層；N 不蓋。自測 `scripts/selftest_stamp.py`（假錨點、假圖層）**12 項全過**（錨點對位、N 無臉、W＝E 鏡像、邊緣裁切、疊序）；輸出在 `selftest_out/`。
- 粗略實測（stand 4 向，`out/rough_final_sheet@6x.png`）：臉落在瀏海下方、大小合理；側面臉有一點貼近髮緣，需真渲後調 anchor（側面 anchor x 已退 1 px）。

## 11. 已知風險與待 TA／工程師決定
| # | 項目 | 建議 |
|---|---|---|
| 1 | yaw 45° 的解讀（§2） | 先用螢幕相對；TA 確認 |
| 2 | 裙襬貼底邊（y≈56.2） | 錨點改 (20,51) |
| 3 | Walk 看不到腿 | 接受，或換 Vinish 其他褲裝角色（Explorer、Ninja）再試 |
| 4 | 無髮髻 | 若要髻需自建，或換角色 |
| 5 | 40×56 是螢幕 px；第 1 段 §6 說人物原生 16×24（螢幕 48×72，DIV=3） | 請 TA 確認引擎是否再 ÷3 |
| 6 | 冷色材質 | §6 換色表，需 AD 核可 NEW 色 |
| 7 | 鼻子凸起仍在皮膚上 | 可當立體感；或在 Blender 壓平 |
| 8 | 無 GPU 的雲端 session | Eevee Next 用軟體 GL 已測可跑 |
| 9 | E／W 側面：碗蓋髮的前半蓋住大半側臉，手繪側臉露出的皮膚很少（`out/rough_final_sheet@6x.png` 右兩欄） | 真渲後調側面 face anchor；必要時調 `HAIR_SPLIT_Y` 或把側面臉只畫眼＋嘴 |

# 第 1 段 TA 交接（three.js 直建）：工程師先看這份
2026-12-02 17:5x（Asia/Taipei）v1.1｜3D 技術美術。

**2026-12-02 17:44 mumi 決定第 1 段不用 Blender。** 工程師用 three.js 讀 JSON 直接建場景；我們看遊戲截圖和 `renderer.info` 驗收。
- `blender/` 留著：**第 1 段不使用**，只給之後的複雜模型和買來的素材用。
- 沒寫遊戲 js、沒動 repo、沒開遊戲網頁。

**已經用 8621010 開工的話，先看 `handoff/diff-vs-8621010.md`。** 座標系、單位不變，沒刪欄位。要改程式的是 3 項：`occupancy` 多了代碼 `e`、地面改讀 `ground_material`、貨品點擊框改成底邊貼層板。

## 1. 交接檔案（工程要讀的）
| 檔 | 讀什麼 |
|---|---|
| `params/stage1-params.json` | 鏡頭、立牌、主光、陰影 4 條、夜間三級、後製、視野格（含虛線）、點擊／hover（`interaction`）、**材質槽 `material_slots`（50 個）**、色票 `palette`、砌石貼圖規格、效能預算 |
| `layout/huiyao-44x36-layout.json` | 全鎮：13 棟、台地（T2 邊 `edge_treatment`）、石階、街、道具（`mat_slots`）、柵、燈 15 盞、高度表、佔格表、**地面材質圖 `ground_material`**、night_lit、夾邊、12 個鏡位 |
| `interior/gd05-smith-interior.json` | 石記鐵鋪室內：家具（`part` 對零件）、架子層高 `shelves`、門三態、窗、人、燈、10 件貨、每格 lit、視線測試、掀頂前排淡出 |
| `specs/furniture-parts.json` | **家具幾何（語言中立）**：6 個零件，加上門片和 T2 欄杆／坡邊。每塊是 box／cylinder／mesh＋材質槽＋要省略的面，three.js 照著拼 |
| `interior/goods-sizes.json` | 貨品原圖尺寸（AD 表，mumi D 案已定）、貨位 |
| `contrast-results.json` | 視野格外框對比（驗收用；執行時不要讀，鍵名帶色碼） |
| `handoff/diff-vs-8621010.md`／`.json` | 和第一批 JSON 的差異 |
| `lighting/wall-light-multipliers.md`／`.json` | 室內牆面受光倍數（白天、夜裡） |
| 說明文件 | `params/stage1-params.md`、`layout/*.md`、`interior/*.md`、`specs/*.md`、`interior-light-door-table.md`、`questions-and-conflicts.md` |

## 2. 欄位怎麼讀
- **座標：** 全鎮 44×36 格；c 往東＝+x、r 往南＝+z、y 往上；1 格＝1 單位。
  - 世界 x＝c−22、z＝r−18 是格的西北角；格中心是 (c−21.5, r−17.5)。
  - 一層 0.54；牆高 2.61。
- **室內：** 局部 i 往東 0..4、j 往南 0..3；全域 c＝31+i、r＝21+j；局部原點在世界 (9, 0, 3)。牆厚 0.375，南、東牆掀頂時削到 0.54。
- **`occupancy`：**
  - `.` 可走、`A`／`B` 建築、`p` 物件擋、`f` 柵、`s` 石階（可走）、`i` 鐵鋪室內；
  - `e` 台基邊（不可走，hover 也不出走格）。
- **`ground_material`：** 每格一個字：`.` 地皮、`m` 街、`l` 後巷、`p` 廣場（廣場優先）。對應的材質槽在 `ground_slots`。地面用一張平面 mesh，按格切換材質，不要拿 `streets` 矩形疊盒子。
- **材質槽：** 物件上的槽名（`wall_mat`、`tile`、`mat_slots.*`、`fence_mat`、`lamp_mats`、`terrace_mats`、零件 `pieces[].mat`）都查 `params.material_slots`。
  - 每個槽＝一張 32×32 貼圖：先用程式佔位（色票＋雜訊＋Bayer 4×4，NearestFilter、Repeat），之後換 AD 貼圖。
  - 色票從 AD 的 `/workspace/shanhailu-art/stage1-trial/src/palette_stage1.json` 集中讀。
  - 砌石：母圖 32×32，三種層高 4／8／16，每層石寬加起來 32，灰縫 #47423c（`masonry_texture`）。
- **零件：** box 給 `center`、`size`、`skip`（省略的面）；cylinder 給半徑、高、段數。UV 用世界對齊，PPU 16。
- **立牌／貨品：** 低解析 RT 265×173、DIV 3 → 1 原圖 px＝1 低解析 px＝螢幕 3×3。
  - 人物原圖 16×24（螢幕 48×72）。
  - 自由立牌向鏡頭傾斜正對；貼牆的薄面照 0.866 不補（A5）。

## 3. 燈光表
| 光 | 來源 | 數值 |
|---|---|---|
| 主光（日／月） | `params.main_light` | 指向光源 (−0.664, 0.707, 0.242)，仰角 45°，方向固定，時段只改色和強度。面亮度：頂 1.0／受光側 0.53／背光側 0.35 |
| 陰影 | `params.shadow_rules`、`main_light.shadow_map` | 2048、PCF 1 tap、靜態；門前格和外一格 ≥0.85；地面影 ≥0.70；影長 ≤3 格；東門亮邊、夜裡門縫 |
| 夜間三級 | `params.night_lighting` | lit 1.0／0.5／0 → 亮度 1.0／×0.55／×0.22（估）；44×36 DataTexture，格邊 0.25 格抖色 |
| 街燈 15 盞 | `layout.lamps` | 半徑 3、#ffb060；FORGE_OUT 光到後巷 R3（38.9%） |
| 室內 | `interior.lights` | 爐火半徑 2（全天）；櫃檯油燈半徑 3（只在黃昏）；東窗、門縫各只照自己那格 0.5 |
| 室內牆受光 | `lighting/wall-light-multipliers.md` | 屋頂掀起後照樣投影：白天牆是地面的 0.49；屋頂不投影的話北牆 0.53、西牆 0.35 |

## 4. 合併與 draw call（three.js 直建）
**起點（PR #50 實測）：** 室內 16 材質／54 primitive；全鎮 257 primitive；全鎮 2,594 三角、室內 586；30 張 32×32 貼圖，約 120 KB。
**目標：** 室內 ≤8 call、全鎮合併後 ≈30 call、整體上限 150。

做法：
1. **同材質合併：** 靜態物件按材質槽分組，用 `BufferGeometryUtils.mergeGeometries` 合成一個 mesh，跨棟一起合（牆、屋頂、門窗框各一份）。
2. **小件 atlas：** 小件（鐵砧、桶、架子、櫃檯、門片）共用一張 atlas。
   - 每格 36 px＝32 加上 2 px 邊緣複製，UV 不 repeat。
   - 大面（地板、牆）保留自己的 32×32 repeat 貼圖。
3. **自發光分開：** 爐火、燈籠、窗光放一張自發光 atlas（MeshBasic），不吃光、不投影。
4. **重複物件：** 柵、燈柱、燈籠、門扇、腳影用 `InstancedMesh`。
5. **立牌：** 人物和貨品用圖集合批。
6. **陰影：** 靜態，只在建場景和天氣改變時重畫；掀頂用透明度，不改 `castShadow`。

估算（`params.performance`）：室內約 5 call（地板、牆、小件 atlas、自發光、門片）；全鎮總計 67。

三角形增量：T2 欄杆／坡邊 +146、門片牆帽 +10；室內 586→596、全鎮約 2.8k（上限 30k）。

## 5. 驗收鏡位（每個都截圖＋記 `renderer.info`）
每張截圖記下 `renderer.info.render.calls`、`.triangles`、`renderer.info.memory.textures`、`.geometries`。

| 鏡位 | 看哪 | 時段 | 要看什麼 |
|---|---|---|---|
| V01 | 入口牌坊 (20.5, 29.5) | 白天 | 牌坊柱擋主角只剪影；中軸街、皮匠鋪東門、H3；名牌不擠 |
| V02 | 廣場 (20.5, 18.5) | 白天 | 井、鎮衙 B、H1、H4；一畫面 3–7 棟 |
| V03 | 鐵鋪外 (33.5, 25.5) | 白天 | 門前格 ≥85%；H6 淡到 0.32、不掀頂 |
| V04 | 鐵鋪室內 (33.5, 22.5) | 夜、打烊、門半開 | lit 三級對 `lit_map.night_closed`；10 件貨可點；掀頂 0.25 s；**室內 ≤8 call** |
| V05 | 鐵鋪室內 (32.5, 23.0) | 白天營業 | 貨品框 ≥32、不互疊；視野格對比 ≥3:1；牆／地明暗（白天約 0.49） |
| V06 | 北後門＋後巷 R1 (9.5, 12.0) | 夜 | R1 全暗；夜間主角腳底亮圈（E8） |
| V07 | 北坡台地 (28.5, 7.5) | 白天 | 崖面 0.54×2、兩階石階、台頂緣亮邊 |
| V08 | 西後巷 R2 (6.35, 26.0) | 夜 | R2 全暗；左側不露地圖外 |
| V09 | H6 東門 (37.65, 28.0) | 白天 | 東門前 ≥85%、門框亮邊 1 px；影 ≤3 格 |
| V10 | 窯神廟台基 (12.0, 22.5) | 黃昏 | T2 南／東欄杆、西／北坡邊看起來走不上去 |
| V11 | 東南坡＋稅卡 (37.65, 29.65) | 白天 | 兩邊夾邊不露底 |
| V12 | 客棧 B (35.0, 14.0) | 白天 | 二樓留位；B 型門第 1 段淨寬 1.0 |
| 全鎮 | 俯瞰 | 白天 | **全鎮 ≤30 call（合併後）**、總 call ≤150、三角 ≤30k、貼圖 ≤20 MB；地面沒有黑方塊 |

## 6. 驗收項目
| # | 項目 | 標準 |
|---|---|---|
| 1 | 鏡頭 | 格在螢幕上 64×32（±1 px）；立牌 48×72 一比一；捲動不閃；V08、V11 看不到地皮邊 |
| 2 | 效能 | 真顯卡平均 ≥60；沒顯卡平均 ≥30、最低 ≥20；call ≤150；室內 ≤8；三角 ≤30k；貼圖 ≤20 MB |
| 3 | 三級光 | V04 同畫面 lit 1.0／0.5／0，格對得上 |
| 4 | 陰影 | V03、V09：門前和外一格 ≥85%；最暗影 ≥70%；影長 ≤3；東門亮邊；夜裡門縫光 |
| 5 | 對比 | 視野格雙色框：朱 #4a0e08／#ffc8b8 實線 3.48、琥珀 #3a2200／#ffe08a 虛線 5／4 px 3.66、斜線 #111111／#f4efe4 4.49（色待 AD） |
| 6 | 貨品 | 點擊框 ≥32、蓋住整件、中心距 ≥32（最近 32.4）；架前淨空 ≥0.70；門三態不被擋；hover／點擊出 48×24 大圖（UI 層） |
| 7 | 視線 | `sight_tests` 10 格 × 7 種目擊者全對 |
| 8 | 掀頂 | 0.25 s；前排 W 架／櫃檯擋人或貨時淡到 0.32；(32,22) 全擋測試格保留；門片加帽 #aea48f |
| 9 | 走路 | 13 個門前格、鐵鋪 12 個可站格都走得到；`e` 格走不上去 |
| 10 | 資料 | `python3 tools/check_data.py` 通過 |

## 7. 2026-12-02 17:3x 起的更動（工程要改的行為）
- **點擊：** 優先序 人物 → 貨品 → 架子／櫃檯 → 腳下格。
  - 人物＝不透明像素 ∪ 軀幹框 24×40（框心在腳上方 44 px）。
  - 貨品框＝max(32, 圖寬)×max(32, 圖高)，底邊貼層板。
- **hover：** 人物玉色描邊＋名牌、貨品金色框（色待 AD）；同一像素只亮一個。
- **視野格：** 雙色框，琥珀改虛線 5／4 px（每格邊 4 段，`fract(4t+0.28)<0.56`）。
- **剪影：** 只畫主角；牌坊柱擋到也只畫剪影。
- **掀頂：** 前排淡到 0.32；門片加帽。
- **鐵鋪門：** 東框、貼圖鏡像；半開 50° 只是畫面（判定縫 0.5），角度待 UIUX。
- **W 架：** 加高到 1.52，下層淨高 1.07。
- **T2：** 欄杆 0.60、坡邊、`e` 代碼。
- **地面：** 改讀 `ground_material`。
- **V05：** 改看 (32.5, 23.0)。
- **貨品（mumi D 案，17:59 已定）：** 架上小圖照 AD 尺寸表重排（全部放得下）；hover 或點擊跳 48×24 大圖，大圖走 UI 層、不進 RT.low，渲染成本約 0（顯示方式 UIUX 定）。場景不再要求長邊 ≥24 px。
- **房數：** B 案 13 棟（維持）。B 型門第 1 段淨寬 1.0，鎮衙／客棧第 2 段再定，屆時只改 layout JSON。
- **PR #50 問題的成因：**
  - 黑方塊：`streets` 矩形重疊、同平面 → 資料已修（`ground_material`）。
  - 藍屋頂：Blender 腳本的標記色，不在資料裡。
  - V04＝V05：資料已修。

## 8. 指令（本機，Python 3）
```
cd /workspace/shanhailu_gridmap_eval/stage1
python3 tools/make_params.py && python3 tools/contrast_calc.py
python3 tools/make_layout.py && python3 tools/make_layout_md.py
python3 tools/relayout_goods.py          # 照 goods-sizes.json 排貨位 → interior/goods-placement.json，順便跑 make_interior
python3 tools/make_interior.py && python3 tools/make_docs_tables.py
python3 tools/export_parts.py            # → specs/furniture-parts.json
python3 tools/wall_light_calc.py         # → lighting/wall-light-multipliers.json
python3 tools/diff_vs_commit.py          # → handoff/diff-vs-8621010.json
python3 tools/check_data.py              # 資料自檢，有錯 exit 1
python3 -m py_compile tools/*.py blender/*.py
```

## 9. 還沒定的
| 項 | 誰定 |
|---|---|
| B 型門第 2 段寬（U2；第 1 段淨寬 1.0；到時只改 layout JSON） | 製作人（第 2 段） |
| 門半開 50°（A2；判定固定 0.5） | UIUX |
| 視野格三色、hover 色（A7／U8） | AD |
| 稅卡名稱（U5） | 本地化編輯 |
| 新美術（A6） | mumi |
| 西北角兩面牆同亮（北牆貼圖調亮一階，或掀頂時屋頂不投影） | AD／工程 |
| 煙罩 #2e2218 在 AD 的 banned_cool 裡 | AD |

## 變更紀錄
- 2026-12-02 17:5x v1.1：
  - 改成 three.js 直建交接（mumi 17:44 決定不用 Blender）。
  - 加差異清單、資料自檢、牆面受光、貨品重排。
  - v1.0 備份在 `handoff/README-v1.0-1750.md`。
- 2026-12-02 17:50 v1.0 初版。

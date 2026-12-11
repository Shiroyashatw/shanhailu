# 工程師實作定值清單：人物 64×96（紙娃娃）

定案 2026-12-02 20:44（台北）mumi：人物畫面 **64×96 px**（32×48 原圖放大 2 倍，2 screen px/texel）。**96×144 不採用。**優先順序不變：66×54 逐格版面檔已交（`stage1/layout/tanyao-66x54-layout.json`）。數值取自本節既有文字與 `scale-eval/tools/paperdoll_calc.py`／`paperdoll_calc_out.json`（已重跑核對），不另造數字。本清單另存 `scale-eval/ta-paperdoll-final-64x96.md`。

**1. 畫法**
- 後製最後一道寫到畫面之後，用 1 個 InstancedMesh 把人物直接畫在畫面上（螢幕座標 overlay）。人物不進 RT.low，不加額外全螢幕通道（備案：先畫進 398×260 RT 再合成，多 ~2.8 ms【推估】，不選）。出處：`ta.md:901`（§11.1 畫法）。
- 場景、RT.low、DIV 都不動：場景照舊進 RT.low **265×173**，DIV＝3。出處：同上。

**2. 畫面尺度與 quad**
- 1 texel＝**2 screen px**。出處：`paperdoll_calc.py:37`；`paperdoll_calc_out.json:129-133`（`screen_px_per_texel: 2`，`screen_px: [64, 96]`）。
- `SPRITE_PPU＝22.585`＝45.17／2（與 DIV 無關）。45.17＝`stage1/params/stage1-params.json:45` `px_per_unit_h`（`paperdoll_calc.py:9`）；22.585＝`paperdoll_calc_out.json:143` `texel_per_unit`；`ta.md:901`。
- 成人 quad **1.417×2.125** world units（畫布 32×48 → 螢幕 64×96）。算法：`round(w×2／45.17, 3)`（`paperdoll_calc.py:48`）。出處：`paperdoll_calc_out.json:240-246`；`ta.md:894,944`。
- 守衛 quad（畫布 32×60）**1.417×2.657** world units（螢幕 64×120）。出處：`paperdoll_calc_out.json:255-273`；`ta.md:945`。
- 孩童 quad（畫布 24×36）**1.063×1.594** world units（螢幕 48×72）。出處：`paperdoll_calc_out.json:282-300`；`ta.md:946`。
- 位置（頂點）吸到螢幕 **2 px** 格。出處：`ta.md:901`。

**3. 圖集格與腳點（pivot；原點左上 `origin=top-left`）**

| 類型 | 畫布 | 圖集格（+1 px 邊） | pivot | 內容上限（各邊內縮 1 px） |
|---|---|---|---|---|
| 成人 | 32×48 | 34×50 | (16,48) | 30×46 |
| 守衛 | 32×60 | 34×62 | (16,60) | 30×58 |
| 孩童 | 24×36 | 26×38 | (12,36) | 22×34 |

- 格與 pivot：`paperdoll_calc.py:47-48`（格＝畫布 +2）；`paperdoll_calc_out.json:226-307`；`ta.md:941-946`。
- 內容上限、最外 1 px 留給合成時重描輪廓 `#0d0c0a`：只見 `ta.md:947、1011`（JSON 無此欄）。算法：畫布寬高各減 2。
- 圖集格外那 1 px padding 保持全透明（透明邊 ≥1 px；P8 邊緣 alpha＝0）。出處：`ta.md:947、995`；§10.2 `ta.md:732`。
- 接觸幀下沉 **1 texel**（＝2 螢幕 px）；下沉畫進圖裡，pivot 列不動。跑步幀 2 texel 只建議另試，不作預設。出處：`ta.md:1010`。
- 翻面在 shader 做（`flip` 實例屬性），不另烘翻面格。出處：`ta.md:950`。

**4. 遮擋與屋頂淡出**
- 人物每個片段深度＝腳點（pivot）深度，`gl_FragDepth`，整個立牌同一深度，不用傾斜面深度。出處：`ta.md:903`。
- RT.low 加 DepthTexture（`ta.md:901` 寫 183 KB；265×173×4 bytes＝183,260）。與 RT.low 深度比較：近的場景（牆、屋頂、前排家具）遮人，遠的不遮。遮擋邊緣量化到 3 px（場景像素格）。出處：`ta.md:901,903`。
- 屋頂／前排淡出照 §11.1「牆與屋頂淡出規則」（`ta.md:931`）：掀頂近牆切到 0.54（21 px）；V2 人高 96＜牆高 102；前排淡出閾值 0.6 不變（W 架 1.52＝59.5 px、櫃檯 0.80＝31 px）；判定矩形改 64×96（建議軀幹框 32×53）；不再靠 mesh 排序；剪影規則不變。

**5. 紙娃娃**
- 執行時分層合成→烘成一格→進圖集快取，一人一個 instance。出處：`ta.md:880、949-985`（方案 B）。
- 51 外觀×14 格＝**714 格＝4.6 MB**（JSON `MB: 4.63`，本節四捨五入為 4.6），單頁 2048²（佔 30%；頁 16 MB）。出處：`paperdoll_calc.py:119`；`paperdoll_calc_out.json:576-583`（`runtime_cache_51_looks_shader_flip`）；`ta.md:880,958,975`。
- 烘焙（本機 node、5 層、34×50）：**0.057 ms／格**、一個外觀 14 格 **0.8 ms**（JSON 0.0572／0.801，本節寫 0.057／0.8）。出處：`paperdoll_bake_bench_out_L5.json`；收入 `paperdoll_calc_out.json:636-645`；`ta.md:880,965`。
- 部件用索引色＋LUT 對應職業色票，**不要乘色（tint multiply）**；合成與重描外輪廓只寫一份 JS 實作。出處：`ta.md:979-980`。

**6. 走路相位（沿用 v2 §10，不改）**
- `CYCLE_CELLS=2`：相位由走過的距離推進，`phase += dist_cells / CYCLE_CELLS`；4 幀循環＝2 格。出處：`ta.md:730`（§10.2）。
- 合批：`InstancedMesh`＋`ShaderMaterial`；實例緩衝 **64**（`INSTANCE_MAX=64`）。出處：`ta.md:733`（§10.2）；`ta.md:985`（P1「實例緩衝 64 不變」）。

**7. 效能【推估】**
- 24 人 **+1.0 ms**、40 人 **+1.6 ms**（烘成單格；JSON `ms_est` 0.98／1.64，本節寫 1.0／1.6）。算法：人數×64×96 片段 ÷ 150 Mpix/s（`paperdoll_calc.py:69-72`，`ASSUME.fill_mpix_per_s=150`）。出處：`paperdoll_calc_out.json:412-414、427-429`；`ta.md:878,907`。

**8. 尚未定／暫行**
- 常態 ≤24、硬上限 40 要不要調：數值設計師決定（V2 下若維持同樣可讀性約等於 ≤14／≤24；TA 不改數字）。出處：`ta.md:932-939`。
- 新尺寸描邊寬度（人物 2+2 或維持 3+3）：UIUX 決定。貨／門／確認框 DOM 3+3 不變。出處：`ta.md:906,997`。
- 大關②先用 16×24 占位，尺寸／pivot 從圖集 JSON 讀；不等 AD 32×48 試作。出處：`ta.md:988`。

**暫停／改動清單（仍有效，現在以本清單定值為準）**（`ta.md:993-1004`）
- **P2 作廢**：不要把成人 quad 改成 1.063×1.594；改用 `SPRITE_PPU＝22.585` 與上列 quad。
- **P1、P8 改規格**：P1＝後製後畫、每人 1 實例、格大小不限 32×32、門檻「40 人比 1 人多 ≤2.0 ms」；P8＝格 34×50／34×62／26×38、單頁 2048²、逐格 rect、快取 51×14。
- **P11 暫停**到 AD 32×48 走路幀出來。
- **hover 遮罩改規格**：`RT.mask` 在人物層解析度；做法 B 對人物作廢；寬度等 UIUX。
- **新增 P12**（人物層管線）、**P13**（烘圖快取）。

出處檔案根目錄：`/workspace/shanhailu_gridmap_eval/`。對應評估全文：`scale-eval/ta.md` §11（`<!-- PAPERDOLL-BEGIN -->` 至 `<!-- PAPERDOLL-END -->`）。

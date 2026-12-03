# 交接：開發工程師｜灰窯 80×96 套版（v2.0.7）
2026-12-03（台北）｜3D技術美術。資料：`town-v2-80x96.json`（v2.0.7）、`town-v2-validate.json`、`town-v2-80x96.png`。產生：`calc/make_town_v2.py` 寫 JSON，`calc/emit_from_json.py` 讀 JSON 再出 txt／png／validate／csv（JSON 為準；三者一致檢查已通過）。

## 0-layout80c. PR #58（HEAD 7b2c286）T2 坡邊／柱數／program／櫃檯材質（2026-12-03 18:55；本機，未推、未傳）

資料：`town-v2-80x96.json` v2.0.7（只加欄位，灶台／藥爐座標不變）。`emit_from_json.py` 已重跑，`consistency_ok`，可走 6,159，不可達 0，圈長 184，`town-v2-paths.csv` 與 v2.0.6 零筆變動。工程師下一輪 gdtown2 已依 v2.0.6 開工：合併時只補 `terraces.T2.edge_treatment` 的 `slopes`、`post_rule`、`E_n.posts`／`E_s.posts`，不要動灶台、藥爐，也不要重跑 `make_town_v2.py`（會蓋掉手改）。

params `1.2.5`→`1.2.6`；光影規格 v1.12。

### 可轉貼給工程師（整段複製）
> layout80c（PR #58 HEAD 7b2c286）三題已定。請照本機 `town-v2-80x96.json` v2.0.7 的 `terraces.T2.edge_treatment`（未推 repo）。v2.0.7 只加欄位；灶台／藥爐不要動。gdtown2 若已依 v2.0.6 開工，合併時只補這段 edge_treatment，不要重跑 make_town。
>
> **1. 西、北坡邊：要畫**
> 台基本體已依 `body_inset` 西、北各縮 0.5，不畫會在西南角（南欄杆西端從 c=5.5 起）留下半格缺口。鏡頭在目標東南、看西北（yaw 45°、俯角 30°），西／北坡面本身多半背向鏡頭，但西坡南向端蓋正對鏡頭，約 0.5×0.54 單位＝7.5×7.0 低解析 px，看得出來；東北角近 E_n 也有一小條。44×36 的 `extra.T2_edge` 本來就有這兩塊。
> 幾何（材質 `wb_terrace`，各 4 tris，不佔格；拓撲同 44×36 `t2_slope_W`／`t2_slope_N`，請直接用 JSON 的 `verts`／`faces`）：
> - 西：外側 x=−35、y=0；內側 x=−34.5、y=0.54；z 從 −10 到 −4。
> - 北：外側 z=−10、y=0；內側 z=−9.5、y=0.54；x 從 −34.5 到 −27。
> 【估】+8 tris、+0 call：請併進現有 T2_edge atlas mesh（同一張 atlas、同一個 phong；現況 1 mesh／1 call／158 tris → 約 166 tris、仍 1 call）。不要拆第二個 mesh，不要新增 shader program。
>
> **2. E_n、E_s 柱數：各 2（與你現況相同）**
> 柱距規則（已寫進 JSON `post_rule`）：柱距＝南緣 7.5／6＝1.25；短段柱數＝max(2, 1+round(L/1.25))。E_n L=0.5 → 2；E_s L=1.0 → 2。與 44×36 短段兩端 2 柱相同。JSON 已寫 `posts: 2`。
>
> **3a. shader program：54 可接受；上限 64**
> 效能預算檔原本沒寫 program 上限。現已寫進 `stage1-params.json` 1.2.6：`performance.shader_programs_max = 64`。你量的鐵鋪整幀 52→54＝貼片 unlit ShaderMaterial +1（v1.11 已預算）＋欄杆 DoubleSide 投影的 MeshDepthMaterial 變體 +1（本輪補進預算）。54 可接受，還留約 10 個給後續 A6／貨品 FIG、其他店鋪室內。不要為了省 1 個 program 關掉欄杆投影（高 0.60，朝鏡頭）。坡邊不應再加 program。
>
> **3b. 櫃檯 plank_dark：另開 `counter_v1_dark`，只給鐵鋪 80×96／v2.2 用**
> 上一輪 HANDOFF 讓你改共用 `counter_v1.counter_top` 為 plank_dark，所以 `&lay=44`（載入 `gd05-smith-interior.json`，同一份 `furniture-parts.json`）的舊櫃檯台面也跟著變了。請改回來並拆零件：
> 1. 在 `furniture-parts.json` 複製 `counter_v1` → 新 id `counter_v1_dark`，只把 `counter_top` 設成 plank_dark。
> 2. 共用 `counter_v1` 的 `counter_top` 改回 plank_light。
> 3. 只有 `interior-smith-v2.2.json`（80×96 鐵鋪）的櫃檯改指向 `counter_v1_dark`。`gd05-smith-interior.json`／v2 維持 `counter_v1`。
> 理由：gd05 沒有 decor_2d，暗台面不是為它設計的。其他店鋪室內還沒做，客棧／藥鋪／救苦棚若日後用同一櫃，2D 貼片對比尚未對暗台面設計，不要預先牽著變暗。展示台 `display_2x3_v1`／`display_2x2_v1` 的 `dt_top` 維持 plank_dark（那是鐵鋪專用零件，不必拆）。

---

## 0-gdtown. PR #58（HEAD 1de5e6b）營地 3D 與灶台／藥爐（2026-12-03 17:35 後；本機，未推、未傳）

資料：`town-v2-80x96.json` v2.0.6。`emit_from_json.py` 已重跑，`consistency_ok`，可走 6,161→6,159（新擋 2 格），不可達 0，圈長 184 不變。既有 `town-v2-paths.csv` 路徑 0 筆變動；只新增灶台、藥爐兩列（進城點 46／48，出生點 4／10）。8 件既有營地件沒有移動。

### 可轉貼給工程師（整段複製）
> 營地 8 件與稅卡新灶台／藥爐，請照 `town-v2-80x96.json` v2.0.6（`props`、`interactables`、`camp_3d`）。未推 repo，以本機 JSON 為準。
>
> **1. 投影（不要全關）**
> 分件：火塘、柴、翻找 **投**（高 1.56／1.04／1.11，INTER scale 1.3）；獸跡 **不投**（高 0.39，平面爪印，必要時腳底接觸陰影）。現況主街 59 call（44＋色 8＋影 7），上限 76，餘 17；走路最多 62，餘 14。全關影可省 7 call（59→52），但火塘／柴／翻找體積看得出，關了密度不夠（光影規格 v1.11：大道具投影；太陽 45°，這三件影長約 1.0–1.6 格）。獸跡本來就不該算進那 7 影。新灶台、藥爐也投。
>
> **2. 佔地／高度已寫進 JSON**
> 8 件：`footprint` 1×1、`height`、`cast_shadow`／`castShadow` 已寫。**不擋路**（`blocks_move: false`），互動格仍是物件格，玩家站法不變，所以沒改你現在的走到 JSON 格再互動。mesh 比 1 格大（火塘約 2.34×1.95），視覺會溢出，這點寫在 note。Scale 維持 INTER 1.3。
>
> **3. 火塘／柴不併批次：可以**
> 翻找、獸跡已 bake；火塘有火苗 scale／煙、柴堆撿柴時會縮，加上 InstancedMesh，不併是對的。主街仍在 76 內。低畫質（自動降級 level 1）會關 shadowMap，那 7 影 call 本來就沒了，不必另做一套併批。高畫質維持不併。若之後還要再省：可把火塘靜態（石圈、坑柴、圓木凳）bake、火苗／stock 留 live，兩處都進鏡頭時色 call【推估】約少 6–8；主街實測色只 +8，兩處可能沒同時滿入鏡頭，實際少到的更少。
>
> **4. CAMP 燈不跳動：可以接受，不要加真光源**
> 沿用既有 CAMP_GD12／CAMP_GD11（#ff7a30，r=3，post false），48 盞不變。uLamp 是烘好的俯視圖，每幀重烘要 7.3–17.8 ms，不要為了跳動去重烘。鎮上 `H.camp` 目前是空的，`fireTick` 沒掛上，火苗可能是靜的；請把已生火的那一處火塘設成 `H.camp`，只動火苗／煙，**不要**開 `W.fireLight`／uP1。
> 若要便宜的光跳動（高畫質 level 0 開、低畫質 level≥1 關）：加一個 uniform，例如 `uCampFlick = 1.0 + 0.06 * sin(t*7.3) * sin(t*3.1)`（週期與 `fireTick` 火苗相近），只乘在 CAMP 兩盞對應的 uLamp 取樣（或只對燈色 #ff7a30 的 texel），不要動街燈。不要每幀重烘 uLamp，不要加 PointLight。
>
> **5. 稅卡補灶台、藥爐（製作人交辦；沒有移動既有件，已寫進 v2.0.6）**
> - 灶台 `gd11_cookstove`：佔 (70,89) 1×1 擋走，互動格 (70,88) 可站，面南，高 0.78，投影開。零件（現有幾何、scale 1.0，【算】68 tris）：`Box 0.85×0.50×0.70` brick 座身、`Box 0.85×0.28×0.18` 後擋、`Cylinder(0.24,0.18,0.28,8)` 鐵鍋（同 firepit kettle）、縫火 `Box 0.28×0.16×0.04` emissive #ff6a20、不投影（同 medstove／forge）。靜態可 bake，縫火可留 live。
> - 藥爐 `gd11_medstove`：佔 (67,92) 1×1 擋走，互動格 (68,92) 可站，面南，高 0.92，投影開。直接用現有 `PR.medstove`（【算】124 tris）。
> - 火光：兩件都在 CAMP_GD11 半徑 3 內（中心距燈 2.24；互動格距燈 2.83／2.00），只吃既有 uLamp＋縫火 emissive，不加燈、不加 PointLight。
> - 通道：官道 r85–87 未佔；r88 整排仍可走，寬 ≥2。不擋巡邏圈、不擋採集格、不擋 8 件既有營地件。
> - 主街 draw call：投影決定前 59；決定後（保持 7 影）仍 59；加上這兩件【推估】61–63（影 +2，若進主街鏡頭再 +2～4 色），上限 76。
>
> T2_edge、貼片不打光仍排在下一輪 layout80c，本輪 JSON 不衝到那兩項。

### 可轉貼給製作人
> 稅卡營區已補烹食灶台、藥爐各一件，沒有移動工程師剛放的 8 件營地件，也沒有擋官道或巡邏圈。
> 灶台在 (70,89)，人站 (70,88)；藥爐在 (67,92)，人站 (68,92)。都緊挨稅卡火塘，夜間吃既有營火燈光，沒有加新燈。
> 三角形：灶台約 68、藥爐約 124（用現成藥爐模型）。主街現在 59 call（上限 76）；加上這兩件預估 61–63，還在預算內。

---

## 00. 鐵鋪 2D 貼片光照（light-shadow-spec v1.11、params 1.2.5；2026-12-03 17:05；本機，未推、未傳）

AD 要求：貼片要跟人物一樣吃全域光、色數不爆；白天金屬對台面／掛板 ≥3:1；黃昏營業牌匣字對牌底 ≥3:1。TA 已在本機把改法套到 PR #58（0392f18）的複本上跑過，補丁與量測腳本在 `calc/decor_light/`（`decor-unlit-v1.11.diff`，兩個 js 檔共約 30 行；`mkfinal.py` 可重產；`harness.js`＋`analyze.py`＋`cmp2.py`＋`summ2.py` 量對比與色數）。

### 可轉貼給工程師（整段複製）
> 鐵鋪 2D 貼片（A1／A2／A4／A5／A7，共 11 片）請改成「不打光」著色器，跟人物同一套全域光。見 light-shadow-spec v1.11「2D 裝飾貼片光照」、stage1-params 1.2.5 `figure_light_v2.decor_unlit`，補丁 `calc/decor_light/decor-unlit-v1.11.diff`（已在 0392f18 上跑過，可直接 `patch -p1`）。
> 1. **shader**（`stage3d_e3_shop.js` `decor()`）：不再用 `mk()`／`X.phong`（lit()）。改 `ShaderMaterial`，`side: DoubleSide`、貼圖＝現有 atlas、alphaTest 0.5 手寫 `discard`（`c.a < 0.5`）、NearestFilter 不變、depthWrite 開、仍是一個 mesh 一個 call。fragment：`gl_FragColor = vec4( c.rgb * ( vB * uTintC ), 1.0 );`。vertex 多一個 `attribute float aB`（每片 6 個頂點同值）傳 `vB`。
> 2. **uniform**：`uTintC` 直接共用人物那個（`X.sun.TINTC`，補丁在 `X.sun` 多導出 `TINTC`、`decorB`）。沒有新 uniform、沒有新貼圖、沒有新光源。
> 3. **B（每片一個常數）**：`B = min(1, max(T × uTint, 0.35) × uFigGain)`，S 固定 1（不吃陰影格），不加燈光加色。T＝取點那格的室內 lit 三級 `TIER{1:1.0, 0.5:0.55, 0:0.22}` 以 `DARK[phase]` 內插（跟 `figFx` 同一段，補丁新增 `decorB(W,x,z)`）。取點＝貼片四角平均往屋內推 0.3 格；A4／A7 取立片所在格。白天 B＝1.0；黃昏西牆（lit 0）B＝0.651。`decorFx(W)` 掛在現有 `X.onFrame` 裡（營業中才跑），只在 `isOpen／phase／sunTint／sunDark／figGain` 變時重算 11 片（過場 3 s 內每幀變就每幀算，11 片很便宜）。
> 4. **牌匣 A5**：營業中（`window.SHL.isOpen('hy_smith')`）B 固定 `figure_light_v2.decor_unlit.A5_open_B`＝**1.0**，不看 phase、不看 lit 格；打烊走公式。**不要加真點光**：貼片 unlit 吃不到；引擎也沒有真點光（50 個 PointLight 全 `visible=false`，光只進 uLamp 燈光圖）；做成 uLamp 燈會連西牆貨架的貨與人物 B 一起提亮。
> 5. **台面頂換材質槽**（3D 那邊，不改 shader）：新槽 `plank_dark`＝`[#2e2218, #2e2218, #3a2a1e, #3c2c1e]`（已在 params `material_slots` 與 `interior-smith-v2.2.json` `material_slots_new` 的寫法一致；補丁用 `mkfinal.py` 產的 data 覆蓋）。把 `display_2x3_v1`、`display_2x2_v1` 的 `dt_top` 與 `counter_v1` 的 `counter_top` 的 `mat` 從 `plank_light` 改 `plank_dark`；台身 `plank`、踢腳 `wood_dark` 不動。沒有這一步，金屬對台面只到 1.8–2.4:1。
> 6. **驗收**（同機同鏡位，貼片顯示／隱藏各截一張，台面色取隱藏那張同位置像素；WCAG 相對亮度、8 位元最終色，`calc/decor_light/cmp2.py`／`analyze.py`）：
>    - 白天 10:00：A4／A7 金屬 #9c958a（A4 帳本另有 #ada08a）對台面 **≥3.0**（TA 實測 3.20–3.87，最亮 10% 台面像素 ≥3.05）；A1／A2 金屬對掛板 #2e2218 **≥3.0**（實測 4.15／4.57）；A5 字 #b9ac95 對牌底 #4a3626 **≥3.0**（實測 4.11）。
>    - 黃昏營業 19:30：A5 字對牌底 **≥3.0**（實測 3.22；公式 B 0.651 只有 2.20）。打烊 20:30 不要求。
>    - 色數：貼片內部像素（邊界各剝 2 px）去重 RGB ≤ 定稿色數＋8（實測 A2 8→14、A1 6→16、A7 3–4→2–8；現況 A2 41），類內 ΔE76 p90 ≤2.0（實測 ≤1.0）。色數不超過定稿調色盤加上全域色調（uTintC）與後製漸層帶來的少量色。
>    - 預算：貼片仍 1 call／20 tris；新增 0 光源、0 call、0 貼圖、+1 shader program；室內 calls 不得高於改前。
>    - 截圖（沿用 `docs/evidence/v2-layout80b/` 並多三張）：`smith_day.png`（10:00）、`smith_night.png`（19:30 黃昏營業，檔名沿用）、`smith_closed.png`（20:30）、`smith_day_nodecor.png`、`smith_night_nodecor.png`（貼片隱藏的對照，量台面用）、`smith_north_day.png`（人站 (68,41)，A1 看得到）、`smith_north_night.png`。
> 7. **這版沒動**：A6 鐵鏟與全部貨品走另一個 InstancedMesh（`gm`＝`X.phong`＋自發光 0.35）。下一版建議改用人物 FIG shader 的 instanced 版（`X.sun.figMat(tex, true)`，貨品已有 `uvR` 屬性，再補每個貨位一個 fx）。要不要同批做請工程師評估，不在這次驗收內。
> 8. **限制**：量測在 SwiftShader；真顯卡（大關⑥）重量一次。黃昏 3.22 的餘裕只有 0.22，B 已夾在 1.0，再要高只能動 AD 的字色。

### 要回 AD 的短文（可轉貼）
> AD，鐵鋪 2D 小件的光照定案，TA 已在本機把 PR #58 的鐵鋪場景重跑實算：
> ①貼片改成不打光，跟角色 sprite 同一套全域色調與亮度（B＝min(1, max(T×uTint, 0.35)×uFigGain)×uTintC，S 固定 1，不吃逐像素場景光與陰影、也不加燈光加色），每片一個常數，所以調色盤不會被打散：白天 A2 去重色從 41 降到 14（定稿 8），類內 ΔE p90 從 1.7 降到 0.8。
> ②台面、牆是 3D 材質；掛板（#2e2218）和牌底（#4a3626）是貼片自己的 2D 色。金屬對掛板由貼片光照決定，白天 A2 2.36→4.57、A1 3.04→4.15。金屬對台面要靠 3D 這邊：只改 shader 只到 1.8–2.4:1，TA 另把展示台與櫃檯的台面頂換成只用既有色值的暗一階木槽（#2e2218／#3a2a1e／#3c2c1e），結果白天金屬 #9c958a 對台面 1.0–1.3→3.2–3.9:1。你的貼片色一個都不用動。
> ③黃昏營業的牌匣「石記」：西牆在黃昏是 lit 0，照公式只有 B 0.65，字對牌底 2.2:1。營業中把 A5 的 B 固定 1.0（等於牌匣自己有燈，暖色已經由全域色調帶出 #ffb060 的方向），實測 1.12→3.22:1；打烊照公式，不要求。這次沒有加真點光：貼片不打光，點光照不到它，而且會連鋪內其他東西一起提亮；若你要書面上的燈，等效位置是牌匣中心往屋內 0.3 格、半徑 1.5 格、只在營業時開。
> ④沒做到的：A6 鐵鏟與貨品走另一條貼圖路徑，這版沒動，下一版再接同一套。量測用 SwiftShader，真顯卡再量一次。

## 0. PR #58 layout80b（0392f18）TA 回覆（2026-12-03 16:22 後；本機，未推、未傳）

資料：`town-v2-80x96.json` v2.0.5、`interior-smith-v2.2.json`、`INTERIOR-DRESSING.md`。`emit_from_json.py` 已重跑，`consistency_ok`，圈長 184，`town-v2-paths.csv` 與 v2.0.4 完全相同。v2.2 仍是草稿、未經 mumi 同意。

### T2_edge
請用 JSON `terraces.T2.edge_treatment` 的 80×96 世界座標重建 mesh（或替換 `furniture-parts.json` extra.T2_edge），並拿掉 `shop.js` 在 lay80 不畫的判斷。不可再用 44×36 的 (−14.5,7)–(−10,7)。

- 南 S：(5.5,44)→(13,44)，世界 (−34.5,−4)→(−27,−4)，長 7.5，7 柱（西端 body_inset 0.5）
- 東 E_n：(13,38.5)→(13,39)，世界 (−27,−9.5)→(−27,−9)，長 0.5
- 東 E_s：(13,43)→(13,44)，世界 (−27,−5)→(−27,−4)，長 1.0
- 東中段 r40–42（S2＋門前 (13,41)）不設欄杆
- 柱徑 0.08、橫木 0.06、高 0.60；欄杆 `wb_fence`、坡邊 `wb_terrace`；不佔格

### W 貨架
工程師已載入 `interior-smith-v2.2.json`（不是 v2.1），但 W 仍是 `shelf_v1_2tier`（1.7625），建議修正沒有套用。請改用 `shelf_v1_2tier_L`，長度 **3.625**（4 格 − 兩端各 0.1875，與 N1／N2 同一套邊距）。不要把舊 mesh 拉長。等 mumi 同意 v2.2 再合進正式檔。

### 牆貼平行四邊形
建議接受，不要改成面向鏡頭的牆貼平片。牆沿 x／z，鏡頭 yaw 45°，斜切是透視正確（水平 ×0.707、垂直 ×0.866 的補償已在 `wall_quad_rule`）。像素圖邊緣會有鋸齒，屬 HD-2D 牆貼常態；「石記」可讀。主觀可讀性若 AD 要再修，再另案，不擋這次套版。A4／A7 立片朝鏡頭是對的（台面件，不是牆貼）。

### 影子浮空
工程師實際用的是 bias **−0.003**、normalBias **0.10**（與 JSON／證據一致，不是另一組值）。最大間隙 0.28 單位（約 4.2 低解析 px）在 H1、H6 黃昏；夜間 H6 0.08、鍛棚黃昏 0.12。先不要改全域 bias。先前懷疑夜間沒影子的 7 棟（hy_market、H1、hy_smith、H6、kiln_1、kiln_3、forgeshed）截圖都有影；kiln_1／3 夜間「該有影 0」是太陽仰角高、量測面沒有被擋的樣本，不是缺 shadow map。若之後要收，優先牆根接觸陰影；若試 bias，建議先小試 −0.0040／0.12 並重驗 acne，不要當第一刀。

### 展示台 A7（已寫入本機 v2.2）
AD 定案：T1／T2 各 3 件裝飾（不是貨位）：刃胚 12×5、劍胚 12×4、鐵條束 10×6；T2 另一款、尺寸相同。鐵鏟 12×6 不變（A6 貨位）。鐮刀胚、馬蹄鐵、鎚頭取消。2×3 台面放得下（中心距 0.85、中心跨 1.70、端到端約 2.50，台面 1.8×2.8）。引擎 layout80b 已先畫這組，與本次 JSON 無衝突。

---

## 1. JSON schema（相對 v2.0.0／66×54）
`schema: "shl.layout.v1"`，舊欄位名不變。v2.0.1 重點：

| 欄 | 內容 |
|---|---|
| version | 2.0.6（v2.0.5＋營地 8 件佔地／高度／投影；稅卡灶台、藥爐） |
| shacks[2] | `hut_gd12`、`hut_gd12_stall`，北坡 level 2 |
| props[38] | 原 30 ＋採集 8（`role: gather`）。樹／石 `blocks_move`＋`castShadow`；藥叢 kind `herb`、枯枝 kind `brush` 不擋走、不投影 |
| lamps[48] | AD 必改 44 ＋行商擺位小燈籠 3（`L_PED3` (36,43)、`L_PED4` (42,70)、`L_PED5` (56,36)）＋ UIUX 12:21 路引燈 `L_GUIDE` (33,83)。`L_GUIDE` 規格同街燈：`post: true`、半徑 3、色 #ffb060、立燈柱；占地衝突檢查通過，未挪。擺位燈籠 `kind: lantern_stall`、半徑 2、色 #ffb060、`post: false`，**不要立燈柱 mesh**，不改 occupancy。火塘／窯／爐棚 6 盞同樣 `post: false`（FORGE_OUT、KILN_1–3、CAMP_GD12、CAMP_GD11）。其餘 39 盞 `post: true`、半徑 3 |
| interactables[36] | 原 28 ＋採集 8，kind `gather`，`cell`＝互動格，`facing: S`，`prop`＝同 id |
| npcs[20] | 含行商 5（`peddler_1`…`peddler_5`，status 定版） |
| gather_zones[0] | status 定版，含 `gather_points` 8 筆 |
| guards.bell | `cell: null`，status **不適用** |
| guards.patrol | **方案 C 環線已寫入**（製作人 11:54；issue #59；mumi 可推翻）。`loop_cells` 184（8 向 179.31）。節點 mk(13,32)、l1(18,34)、l2(59,34)、in(66,32)、se(59,55)、a(39,55)、g(39,69)、sw(18,55)。走法 l1→mk→l1→l2→in→l2→se→a→g→a→sw→l1。停點 g／in／mk 不變；in 每圈 10 現實秒，g／mk 1.5–3.0 秒，週期約 209.4 秒 |
| occupancy | 擋走採集樹 2×2、石 1×1 為 `p`；燈柱不改 occupancy（與 66×54 相同，燈格為可走 `.`） |
| shadow.casters | 56 件、35＋4＝39 件 castShadow（三棵採集樹＋石） |
| lamp_conflicts | L_APOTH 自 AD (33,48) 東移 1 至 (34,48)，因压到藥鋪 `cell_front_out` |
| guards.posts | 新增 `post_east`「東哨（白天）」(65,48)，只排白天班，黃昏／夜不站。稅卡白天只留 `post_toll_1` (67,84)；`post_toll_2` (73,84) 白天調東哨、夜間照舊。守衛總數維持 8（東哨＝稅卡白天那名差役，不要多生 1 人） |
| pending | 路引燈已插入為 `L_GUIDE` (33,83)。民宅門前 5 盞仍不插。方案 C 已寫入（mumi 可推翻）。採集物夜間亮邊色 AD 12:29 已定 `#a8bccc` |

套版要點仍是：拿掉「點了才切」與 44→66 軸映射，直接讀 JSON 格座標；客棧／鎮衙只留街上外框。鏡頭夾邊不變（target c 6.35–73.65、r 6.35–89.65）。`night_lit`／陰影格 DataTexture 96×112。

自動測試：從 spawn 走到全部門前、互動、NPC、哨點；11 條街矩形不可有擋格；棟距 ≥2。box 上結果全過（`town-v2-validate.json`，可走 6,161，從出生點走不到 0）。採集 8 個互動格從 (39,73) 與 (72,86) 都走得到。

## 2. 光相機與 bias（不變，texel 仍 15.8）
採集點與 AD 樹石都在 80×96 圖內，光相機框重算後仍是 ±65、15.8 texel／單位、70／1／122、bias −0.0030、normalBias 0.10（×2.5，**推估**，要截圖重驗）。記憶體 16 MB。

## 3. 燈怎麼實作、48 盞會不會爆（從 repo 程式碼確認）
不是逐盞 PointLight 著色，也不是 per-lamp uniform 陣列。

| 層 | 程式 | 48 盞的影響 |
|---|---|---|
| 地面／牆的燈光 | `ui_local3d.js` `lampMap()`：把所有 `A.lights` 烘進一張俯視 DataTexture `uLamp`（LPU＝4）。著色器 `texture2D(uLamp, …)` **取樣一次**。註解寫明「不再用點光（點光逐像素算八盞太貴）」 | 貼圖尺寸跟地皮走，v2 為 96×112×4＝384×448，**不隨燈數變**。烘圖次數隨燈數增加，只在建場景／關店時跑。**推估**更貴、**未量**毫秒 |
| 夜間三級亮度 | `night_lit` 烘進 DataTexture `uLit`（R 通道），著色器讀格值 | 格表尺寸不變（43 KB）；只是亮格變多（現 1,142 格）。**不是** shader 迴圈加長 |
| 兩盞特殊光 | uniform `uP0`、`uP1`（固定 2 個 vec4，不是陣列） | 與燈數無關 |
| three.PointLight | `ui_local3d.js:786` 會 new，但 `visible = false`（:823 再關一次）。光強度不進著色器 | 物件比 66×54 的 15 盞多 33 個，有一點 CPU／記憶體，**未量**；**不會**碰到 three 的 MAX_POINT_LIGHTS／per-light uniform 上限，因為根本沒進 shader |
| 燈籠 mesh | 正交區 `lanternI`＋`instOf`（:815）：繩、燈身、蓋各 1 個 InstancedMesh | 盞數增加，**draw call 仍是 3**（程式結構，**未量**畫面） |
| 燈柱 mesh | `lamppost`：`postM` 方柱＋橫臂，目前跟其他擺件走 `bake()` 合批，**不是** InstancedMesh | 請改 instancing（柱、臂各 1 個 InstancedMesh）。改完後盞數增加 **draw call 不變**。路燈柱仍是 39（3 盞擺位燈籠不立柱；含 L_GUIDE）。這是 **推估**，**未量** |

結論：48 盞不會讓 shader 多跑一圈燈、也不會打爆 uniform。真正要盯的是燈柱／燈籠改 instancing 後 call 數不變，以及 `lampMap` 烘圖時間（未量）。PointLight 保持 invisible，不要改成真的逐盞點光。

## 4. 其他 draw call 建議（沿用）
66×54 實測站定 52、走路最多 69（v2-move3/perf.txt）。v2 走路 **推估** 69–77，貼著 76（22 ms）這條線。建議 instancing：營地件、窯／灰／柴堆、樹／枯樹／石／草叢、採集樹／藥叢／枯枝、街燈柱 39、木柵 267 格合 1 mesh。量測請照 v2-move3，北坡／稅卡／採集區各站一次。**未量**真顯卡、1% low。

## 5. 請截圖驗證：66×54 邊緣缺影（現有 PR #58）
依程式幾何推算（`calc/cur_frustum_check.py`），現行 ±26 蓋不住整個 66×54。晨：H1、kiln_3；白天／黃昏：H6、kiln_1；夜：hy_market、H1、鐵鋪、H6、kiln_1、kiln_3、forgeshed。請四時段各截這些棟，看影子有沒有缺。這是 **推估**，我沒有看過畫面。

## 6. AD 燈位落實時注意
- 路引燈 `L_GUIDE` (33,83) **要生成**，規格同街燈（立柱、r＝3、#ffb060）。民宅門前 5 盞不要生成。
- `post: false` 的 9 盞只掛光、不立柱（火塘／窯／爐棚 6 ＋行商擺位燈籠 3）。含 `L_GUIDE` 共 39 根燈柱。
- L_APOTH 用 JSON 的 (34,48)，不要用 AD 原稿 (33,48)。
- 燈柱不要寫進 occupancy、不要擋路。主街／官道上的路口燈是故意的，不擋 3 格淨寬。`L_GUIDE` 也不改 occupancy。
- 行商擺位小燈籠 3 盞（`kind: lantern_stall`）只掛燈籠、不立柱；元件類型請與路燈 `lamppost` 分開。r＝2。
- 光圈疊層（格中心距 ≤ 各燈半徑；可走格 .／s／t）：加 `L_GUIDE` 後仍**沒有任何格同時落在 3 個以上光圈內**（0 格）。剛好 2 個光圈的可走格仍 14 個（L_GUIDE 與最近街燈 L22 (39,79) 距離 7.21＞6，不相切；12 格仍是擺位燈籠與鄰近街燈／井燈：L_PED3–L_WELL 4、L_PED4–L21 4、L_PED5–L09 4；另 2 格是既有的 TOLL–CAMP_GD11）。
- 8 個採集點互動格中心**都不在任一盞燈的光圈內**。最近是 `hy_g_stone_1` (29,82) 距 `L_GUIDE` 4.12（r＝3 外）；其餘距 L_GUIDE 8.06–28.07。

## 7. 大關③第 1 輪・P12 那一組（UIUX 12:21）
下列三項同屬大關③第 1 輪的 P12 後製後 overlay，請一起做：

1. **路引燈 `L_GUIDE` (33,83)**：街燈規格，已進 JSON v2.0.3。
2. **採集物夜間亮邊**（`light-shadow-spec` v1.9、`stage1-params.json` `figure_light_v2.gather_rim` v1.2.3）：只限 `kind gather`、只在夜間；最多 1 texel、朝光側（最近 `lit≥0.5` 燈，否則月光）；不畫泛光、不投光到地上；與 `ringK` 無關；P12 之後 overlay，和主角邊光同一階段，色值＝最終色（不乘夜間 gain）。色值 **待 AD 定**；暫定建議 `#a8bccc`（冷色／月光色，須與主角暖色邊光 `#c5b8a0` 分開）。驗收：亮邊對周圍地面 ≥3:1（公式與圈外實測皆已達標，見 `calc/gather_rim_contrast.py`）。
3. **hover**：照 UIUX §9.8 雙環外框；夜間也畫在 P12 之後的 overlay，不乘夜間 gain，不會被壓暗。

### 請交的夜間灰階截圖
- 一張夜間、灰階截圖，**要包含整個採集帶**（`gather_zone_1`：c 2–33、r 76–93，連東緣 `L_GUIDE`）。
- UIUX 用 1 秒一眼測試，要能看出最近的 3 個採集點。
- 截圖時採集物亮邊與 hover 都要開著（P12 overlay）；人物地板 0.35 不是這一輪要靠的手段。


## 8. 巡邏方案 C：請改套版（數值 12:45／製作人 11:54）
請改讀 JSON 的 `guards.patrol`（環線，不再用 repo 舊圈形中心點 c(39,34)、舊 a(39,54)）。新節點含 se(59,55)、sw(18,55)，a 改為 (39,55)。

**兩名巡邏員相位要錯開（建議相差半圈）。** 理由：客棧夜間覆蓋 0.42 只比下限 0.40 高 0.02；如果兩人接近同步，會掉到約 0.24。請在實作裡把兩人的出發相位錯開，不要同時走同一段。

東哨 `post_east` (65,48) 只在白天出現；黃昏、夜撤走。`post_toll_2` 白天不在稅卡。不要同時擺兩處（總數 8）。

自動測試請把新環線節點、東哨納入可走／可達檢查。本機已驗：路徑格與 (65,48) 均可走、不在採集帶，4 向圈長 184，街寬未被佔。

進城點 (39,73) 到稅卡橫木改為 **47 格**（舊表 46 是量到橫木西側相鄰可走格，少算踩上觸發格的 1 步）。paths.csv 已統一。

## 9. 更動紀錄
- 2026-12-03 17:35 後（台北）PR #58 gdtown TA：JSON 升 v2.0.6。8 件營地寫入佔地／高度／投影（不擋路）。稅卡補灶台 (70,89)、藥爐 (67,92)。可走 6159，圈長 184 不變。未推、未傳。詳 §0-gdtown。
- 2026-12-03 17:05：新增 §00 鐵鋪 2D 貼片光照（v1.11／params 1.2.5）：工程師轉貼段＋回 AD 短文；補丁 `calc/decor_light/decor-unlit-v1.11.diff`。
- 2026-12-03 16:22 後（台北）PR #58 layout80b TA：JSON 升 v2.0.5，寫入 T2_edge 80×96 座標（不佔格）；本機補寫 smith v2.2 A7／A6 12×6。未推、未傳。詳 §0。
- 2026-12-03 12:45（台北）數值：方案 C 定版寫入 JSON v2.0.4（環線＋東哨；橫木路徑 46→47）。相位錯開見 §8。
- 2026-12-03 12:21（台北）UIUX：採集帶夜間可讀性不夠（地板 0.35 與地面一樣暗）。JSON v2.0.3 加 `L_GUIDE` (33,83)，總燈 48；規格文件 v1.9、params v1.2.3 新增採集物夜間亮邊。
- 2026-12-03（台北）AD 12:12：L_APOTH (34,48) 已定；行商 p3／p4／p5 加擺位小燈籠，總燈 47（v2.0.2）。

## 12-03 12:29 補充（AD）
- 採集物夜間亮邊色 `#a8bccc` 定案（params v1.2.4 `figure_light_v2.gather_rim.color`；spec v1.10）。
- 驗收加三條：(a) 亮邊對採集物本體緊鄰像素 ≥3:1；(b) 採集物本體中間調對內側地面 ≥1.4:1；(c) 夜間灰階截圖要並排主角與採集物，並量主角邊光 #c5b8a0 與採集物亮邊的色相差 ≥120°。

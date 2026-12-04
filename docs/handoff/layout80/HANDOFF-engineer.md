# 交接：開發工程師｜灰窯 80×96 套版（v2.0.4）
2026-12-03（台北）｜3D技術美術。資料：`town-v2-80x96.json`（v2.0.4）、`town-v2-validate.json`、`town-v2-80x96.png`。產生：`calc/make_town_v2.py` 寫 JSON，`calc/emit_from_json.py` 讀 JSON 再出 txt／png／validate／csv（JSON 為準；三者一致檢查已通過）。

## 1. JSON schema（相對 v2.0.0／66×54）
`schema: "shl.layout.v1"`，舊欄位名不變。v2.0.1 重點：

| 欄 | 內容 |
|---|---|
| version | 2.0.4 |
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
- 2026-12-03 12:45（台北）數值：方案 C 定版寫入 JSON v2.0.4（環線＋東哨；橫木路徑 46→47）。相位錯開見 §8。
- 2026-12-03 12:21（台北）UIUX：採集帶夜間可讀性不夠（地板 0.35 與地面一樣暗）。JSON v2.0.3 加 `L_GUIDE` (33,83)，總燈 48；規格文件 v1.9、params v1.2.3 新增採集物夜間亮邊。
- 2026-12-03（台北）AD 12:12：L_APOTH (34,48) 已定；行商 p3／p4／p5 加擺位小燈籠，總燈 47（v2.0.2）。

## 12-03 12:29 補充（AD）
- 採集物夜間亮邊色 `#a8bccc` 定案（params v1.2.4 `figure_light_v2.gather_rim.color`；spec v1.10）。
- 驗收加三條：(a) 亮邊對採集物本體緊鄰像素 ≥3:1；(b) 採集物本體中間調對內側地面 ≥1.4:1；(c) 夜間灰階截圖要並排主角與採集物，並量主角邊光 #c5b8a0 與採集物亮邊的色相差 ≥120°。

依據（layout80c）：town-v2-80x96.json v2.0.5、HANDOFF-engineer.md §00／§0、interior-smith-v2.2.json v2.2.1（INTERIOR-DRESSING.md §0）、light-shadow-spec v1.11、stage1-params 1.2.5（figure_light_v2.decor_unlit）、decor-unlit-v1.11.diff、AD 修正兩項，以及製作人／數值設計師 2026-12-03 17:3x 的 pick_cells 補充；文末貼上原文。

> 說明字數：本輪加上去後未超過 65,536 字，gdtown 那一版保留在下面（折疊）；layout80b 版在 `docs/evidence/v2-layout80b/PR58-body-layout80b.md`。這裡只放本輪（layout80c，起點 1de5e6b）。證據都在 `docs/evidence/v2-layout80c/`（README 有清單與重產指令）。

## 本輪提交（起點 1de5e6b）
| 提交 | 範圍 |
|---|---|
| 5448bf9 | (1a) 80×96 版面換成 TA v2.0.5（17c1023，逐位元）；參考檔放 `docs/handoff/layout80c/`；CI 釘 17c1023；`tests/lib-layout80c.js` |
| 6732422 | (1d) stage1-params.json 換成 TA 1.2.5（逐位元） |
| eba2423 | (1c) 鐵鋪室內換成 v2.2.1；拿掉 N 架 `shortcut:` 後備，8 個貨位全讀 JSON pick_cells |
| 5f99ad5 | (1b) T2_edge 欄杆照 JSON from_world／to_world |
| 3efa6d1 | (1e)＋(2) 台面頂 plank_dark 資料改動；TA 原版放 ref/，CI 檢查只差列出的 mat |
| e1b01ba | (2) 套 decor-unlit-v1.11.diff（貼片不打光 ShaderMaterial） |
| e62d029 | 驗收套件 `tests/e2e-v2layout80c.js`＋量測腳本 `tests/evidence-v2layout80c-decor.py`＋截圖 |
| f22158d | 證據：perf、baseline、差異檔、pick_cells 比對、smith_decor_dev.txt、README；(1c) 套件舊站位照 1de5e6b 實際邏輯 |
| 7b2c286 | (2) 連帶：e2e-v2layout80b (3) 材質斷言改讀法；tests.txt |

## 範圍狀態
| 項 | 狀態 | 摘要 |
|---|---|---|
| 1a | 完成 | `data/stage1/town-v2-80x96.json`＝TA v2.0.5 逐位元。對 v2.0.4 只差 `/version`、`/generated`、`/basis`（加一行）、`/terraces/1/edge_treatment`（`town-v2.0.4-to-2.0.5-diff.txt`）。可走 6161、巡邏環線 184、`town-v2-paths.csv` 46 列×8 起點逐列重算相同（v2.0.4 也相同）。`tools/ci/stage1-data.sh`：釘 17c1023／7e46b12，版本檢查 2.0.4→2.0.5，89beabd 的舊釘改比對 `docs/handoff/layout80/` 的複本 |
| 1b | 完成（坡邊缺資料沒畫） | 欄杆 S（7 柱）、E_n、E_s（JSON 沒寫柱數，取兩端 2 柱）；每段頭尾柱心＝JSON from_world／to_world；柱 0.08、橫木 0.06（中段＋頂）、高 0.60，底＝台基頂 T2.level×level_h＝0.54；`wb_fence`；室內家具 atlas 材質，1 個 mesh（17 件、158 三角形）、1 call；東中段 r40–42 沒有件；不佔格（c0–20、r34–50 okCell 逐格＝JSON）；沒有點擊框。拿掉 lay80 不畫的判斷。坡邊（W、N）JSON 沒給座標 → 不畫，列缺資料 |
| 1c | 完成 | 室內 v2.2.1（7e46b12）。拿掉 `shortcut: N1／N2` 後備，`pickOf = (g) => g.pick_cells_grid`。遊戲裡 8 個貨位 Sh.pick 逐件＝JSON。站 (69–71,39) 偷得到 N1、(72,39)(73,39) 偷得到 N2；(74,39)＝(11,1) 木箱站不上去；離架兩格偷不到 |
| 1d | 完成 | params＝TA 1.2.5 逐位元；遊戲讀的鍵（figure_light_v2.uFigGain、night_ring、shadow_rules.R4_east_door、material_slots 舊槽）跟 v1.2 相同（v2move3 加一條驗） |
| 1e | 完成 | `display_2x3_v1`／`display_2x2_v1` 的 dt_top、`counter_v1` 的 counter_top → `plank_dark`。TA 原版放 `docs/handoff/layout80c/ref/`；CI `tools/ci/json-only-diff.py` 檢查 data 版只差這三個 mat（反例測過會擋） |
| 2 | 完成，驗收全過 | 見下方「驗收指標」 |
| 3 | A1 完成；A7 本機重現不了，沒改碼 | 見下方「AD 修正」 |

## patch 套用（decor-unlit-v1.11.diff）
`patch -p1` 全部成功、0 失敗：`js/stage3d_e3_shop.js` hunk 1 偏移 −1 行、hunk 2 偏移 +15 行（中間有 1b／1c 的改動），`js/stage3d_e3_sun.js` 無偏移。內容沒改，`.orig` 已刪。

## 驗收指標（範圍 2；SwiftShader 1280×720；`tests/e2e-v2layout80c.js`＋`tests/evidence-v2layout80c-decor.py`）
台面／掛板／牌底色取「貼片隱藏那張」同位置像素；WCAG 相對亮度、8 位元最終色。
| 項 | 量到 | 門檻 | 過 |
|---|---|---|---|
| 白天 10:00 A7 金屬對台面（6 件） | 3.202／3.202／3.202（T1）、3.869／3.217／3.731（T2）；最亮 10% 3.063–3.144 | ≥3.0 | 過 |
| 白天 A4 金屬對台面 | 3.766（最亮 10% 3.052） | ≥3.0 | 過 |
| 白天 A4 帳本 #ada08a 對台面 | 3.674 | ≥3.0 | 過 |
| 白天 A1 金屬對掛板（站 (68,41)） | 4.156 | ≥3.0 | 過 |
| 白天 A2 金屬對掛板 | 4.568 | ≥3.0 | 過 |
| 白天 A5 字對牌底 | 4.109 | ≥3.0 | 過 |
| 黃昏營業 19:30 A5 字對牌底 | 3.220 | ≥3.0 | 過 |
| 色數（去重 RGB ≤ 定稿＋8） | A2 8→14、A1 6→14、A5 5→5、A7 2–8（定稿 3–4） | ≤ 定稿＋8 | 過 |
| 類內 ΔE76 p90 | 0.430–0.905 | ≤2.0 | 過 |
| 每 texel 一種色 | 全部片 texel 1 色（A2 281/281、A1 212/212…）；低解析格 1 色 | 1 | 過 |
| texel 比例（水平分量、垂直分量÷場景 texel 3.0038 px） | 全部 1.000／1.001 | ±10% | 過 |
| 光源 | 可見燈 2＝1de5e6b | +0 | 過 |
| draw call（鐵鋪室內整幀） | 77＝77；貼片仍 1 mesh、20 三角形 | +0 | 過 |
| 貼圖（鐵鋪室內） | 76＝76 | +0 | 過 |
| shader program | 貼片 +1（ShaderMaterial）；另 +1 是 1b 欄杆的陰影深度變體（見效能） | 貼片 +1 | 過（貼片本身） |
| B 值 | 白天全 1.0；19:30 A5＝A5_open_B 1.0、其他＝decorB（0.651；A4 0.9114、T2 刃胚 0.7063）；20:30 A5 走公式 0.35 | 照 spec | 過 |
| aB 只在狀態變時重寫 | 60 幀沒重寫、換時段才寫 | — | 過 |

**斜視不是拉伸**：牆貼沿牆不轉向鏡頭；yaw 45°、pitch 30° 下沿牆方向在畫面是斜率 0.5 的斜線。每 texel 的 u 邊＝(3.004, 1.503) px：水平分量＝場景 texel，v 邊 3.006＝場景 texel；斜邊長 √(3.004²＋1.503²)＝3.359＝1.118× 場景 texel。拉伸的話水平或垂直分量會偏，實測都是 1.000／1.001。A4／A7 立片 u 邊 (3.004, 0)。「A2 2.68× 對 2.07×」這兩個數派工文沒附量法，我用 A2 的外框、邊長、面積都對不上（A2 39×16 texel：寬 117.2 px＝3.004/texel、豎邊 48.1 px＝3.006/texel、外框高 106.7 px＝6.67/texel），列待確認。

## AD 修正
- **A7 T2 劍胚（smith_a7_t2_sword_blank）**：**本機重現不了，沒改程式**。1de5e6b、layout80b 截圖和 HEAD 都看得到，從 (69,45)(68,41)(70,43)(72,46) 拍，拿掉這一片畫面變 375–378 px；PNG 12×4 完好、在 atlas 沒重疊、UV 對；T1／T2 各 3 件都看得到、同一台相鄰間隙 >0（0.119／0.053）。證據 `a7_tables_day.png`、`a7_T1_day_x4.png`、`a7_T2_day_x4.png`。假設（未證實）：AD 看的畫面上有對話泡或地名牌蓋住這件。請 AD 給是哪張截圖、哪個時刻／站位。
- **A1 命名**：輪替照遊戲日序號 floor(t/1440)：偶數＝`smith_a1_tools_1`、奇數＝`smith_a1_tools_2`；資料 DEC 的鍵＝textures 檔名＝遊戲裡 d.a1。layout80b 的 `smith_decor_dev.txt`（tools_1）和 `decor_quads.json`（tools_2）是不同遊戲日拍的，名字本身都對，不用改。證據 `A1_day0_smith_a1_tools_1.png`、`A1_day1_smith_a1_tools_2.png`；第 0–3 日依序 1、2、1、2。

## pick_cells：JSON 對舊做法（`pick_cells_compare.txt`）
| 貨位 | 1de5e6b 遊戲實際 | v2.2.1 JSON＝HEAD | 變化 |
|---|---|---|---|
| C1 | 10,5 10,6 11,7 | 同 | 相同 |
| N1-a | 6,1 | 6,1 7,1 8,1 | 多 7,1 8,1 |
| N1-b | 7,1 | 6,1 7,1 8,1 | 多 6,1 8,1 |
| N1-c | 6,1 | 6,1 7,1 8,1 | 多 7,1 8,1 |
| N2-a | 9,1 | 9,1 10,1 | 多 10,1 |
| N2-b | 9,1 | 9,1 10,1 | 多 10,1 |
| W1-a／W2 | 1,2 1,3 1,4 1,5 | 同 | 相同 |
JSON ⊇ 舊四向相鄰（N 五件），N 五件 JSON＝「架格的四向相鄰可走格」規則逐格相同。C1 照同規則會多 (11,4)，JSON 沒列；C1 不在 v2.2.1 改動內，照 JSON（待確認）。門 (6,9)→(11,7) 7 步，路寬 ≥2。

## 像素基準（不帶 3e，`&art=3&fx=0`）
dawn／day／dusk／night／rain 五個時刻對現行基準（tree 3c2ea2b，`tests/lib-base.js`）：**全部 0 px**（`baseline.txt`）。

## 效能（對 1de5e6b；SwiftShader、白天 10:00；`perf.txt`）
| 區 | 1de5e6b calls／三角形 | HEAD calls／三角形 |
|---|---|---|
| 主街 r34（3 次） | 59／15,575 | 59／15,575 |
| 北坡 (39,10) | 49／15,294 | 49／15,294 |
| 稅卡 (68,86) | 60／15,577 | 60／15,577 |
| 採集區 (17,82) | 44／15,008 | 44／15,008 |
| gd12 棚戶營地 | 60／15,509 | 60／15,509 |
| gd11 稅卡營地 | 60／15,577 | 60／15,577 |
| T2 台基南緣 (9,45) | 56／15,662 | 57／15,820（欄杆 +1 call、+158 三角形） |
| 鐵鋪室內（整幀） | 77／16,843、tex 76、programs 52 | 77／16,843、tex 76、programs 54 |
主街 FPS 平均 52.1／49.4／56.1 → 53.8／55.1／58.1。鐵鋪室內單次 10 秒 48.6 → 44.4（1% low 25 → 20），單次量分不出雜訊或變慢，列不確定。programs +2 的拆解：貼片 ShaderMaterial +1；欄杆 castShadow（DoubleSide）的 MeshDepthMaterial 變體 +1（鎮上就編了，50→51）。驗證：暫存 worktree 把欄杆 castShadow 關掉 → 鎮上 50、鐵鋪 53。鎮上 textures／geometries 各 +1＝欄杆用的室內家具 atlas 與欄杆 geometry。

## 測試（全部循序、一次一支；`tests.txt`）
| suite | 通過/總數 | exit | 備註 |
|---|---|---|---|
| e2e | 461/461 | 0 |  |
| dev01b | 81/81 | 0 |  |
| dev02 | 109/109 | 0 |  |
| dev03 | 38/38 | 0 |  |
| dev04 | 92/92 | 0 |  |
| dev05 | 103/103 | 0 |  |
| fpsprobe | 10/15 | 1 | 既有不穩定失敗（另列）：整套跑時 10/15（面板 4 秒內沒量到幀：fps 0、calls 0）；HEAD 單跑 2 次都 15/15；1de5e6b 單跑 2 次都 10/15、同樣 5 條（見下） |
| stage0cam | 17/17 | 0 |  |
| stage1b1 | 35/35 | 0 |  |
| stage1b2 | 29/29 | 0 |  |
| stage1b2b | 33/33 | 0 |  |
| v2pre | 10/10 | 0 |  |
| v2pre-rules | 9/9 | 0 |  |
| v2pre2 | 32/32 | 0 |  |
| v2hints | 52/52 | 0 |  |
| v2move | 70/70 | 0 |  |
| v2move2 | 35/36 | 1 | 已知既有失敗：R1 x<8（跟 gdtown 同一項、件數不變）；不修 |
| v2move3 | 26/26 | 0 | params 1.2.5：逐位元改釘 17c1023＋加一條遊戲讀的鍵＝v1.2（25→26） |
| v2redoA1 | 31/31 | 0 |  |
| v2redoA2 | 23/23 | 0 |  |
| v2layout80 | 44/44 | 0 |  |
| v2layout80b | 20/20 | 1 | 整套跑時第 20 條後當掉：(3) 讀 material.map.magFilter，貼片 v1.11 改 ShaderMaterial 後 map 在 uniforms → 斷言改讀法（見改過的測試）；修後單跑 38/38 |
| v2layout80c | 43/43 | 0 | 新套件 |
| v2gdtown | 47/47 | 0 |  |
| devart3b | 25/25 | 0 | 這次 25/25 |
| devart3e | 28/28 | 0 |  |
| devart3l | 42/42 | 0 |  |
| devchild | 33/33 | 0 |  |
| devguideb | 37/37 | 0 |  |
| devguidec | 30/30 | 0 |  |
| devhand | 42/42 | 0 |  |
| devnpc | 48/48 | 0 |  |
| devnpcb2 | 38/38 | 0 |  |
| devseason2 | 43/43 | 0 |  |
| devui2c | 62/62 | 0 |  |
| devui2f | 22/22 | 0 |  |
| devdyn | 59/59 | 0 |  |
| devevt | 21/21 | 0 |  |
| v2layout80b（修後單跑） | 38/38 | 0 | 斷言修正後 |
| bash tools/ci/stage1-data.sh | 通過 | 0 | 80×96 v2.0.5、params 1.2.5 跟 17c1023 相同；室內 v2.2.1 跟 7e46b12、furniture-parts 跟 f8d88ae 相同（兩檔只差台面頂 mat，json-only-diff 驗） |

**已知既有失敗（另列，沒修）**
- v2move2 35/36：R1 x<8，跟 gdtown 同一項。
- fpsprobe：整套跑時 10/15（面板 4 秒內沒量到幀）；HEAD 單跑 2 次 15/15；**1de5e6b 單跑 2 次都 10/15、同 5 條**，不是本輪造成。假設（未證實）：跟機器負載有關。
- devart3b 這次 25/25。

整套跑時 v2layout80b 在第 20 條後當掉（本輪範圍 2 造成，見下表最後一列），修斷言讀法後單跑 38/38；其他套件沒重跑（只改了測試檔）。

## 改過的既有測試
| 檔：行 | 舊 | 新 | 原因 |
|---|---|---|---|
| e2e-v2layout80b.js:140（C-6，註解 138） | N1-a／N1-c (6,1)、N1-b (7,1)、N2-a／b (9,1)（四向相鄰後備） | N1-* (6,1)(7,1)(8,1)、N2-* (9,1)(10,1) | v2.2.1 改 N 架 pick_cells，後備拿掉 |
| e2e-v2gdtown.js:134（(3)） | 「N 的 JSON pick_cells 是架格（站不上去），維持四向相鄰」 | 「N 的可偷站位＝JSON，且全在 walk.cells」 | 同上 |
| e2e-v2gdtown.js:151（EVID 的 csv 表頭文字） | 「N1／N2 維持 layout80b 四向相鄰」 | 「layout80c 起 N1／N2 也照 JSON v2.2.1」 | 同上（只是文字） |
| e2e-v2layout80.js:209 | `e0.v === '2.2.0'` | `'2.2.1'` | 室內 JSON 版本 |
| e2e-v2move.js:50 | `IN2.v === '2.2.0'` | `'2.2.1'` | 室內 JSON 版本 |
| e2e-v2move3.js:28–34 | params 對 9232eed v1.2 逐位元 | 對 17c1023 1.2.5 逐位元＋新加一條「遊戲讀的鍵跟 v1.2 相同」（25→26 條） | params 換 1.2.5 |
| e2e-v2layout80b.js:174–177（(3) 材質） | 讀 `mat.alphaTest`、`mat.map.magFilter` | alphaTest 或 shader 的 `c.a < 0.5 ) discard` 視為 0.5；貼圖讀 `mat.map \|\| mat.uniforms.map.value`；判斷不變 | v1.11 貼片改 ShaderMaterial |

## 截圖（`docs/evidence/v2-layout80c/`）
smith_day、smith_night（19:30 營業）、smith_closed（20:30）、smith_day_nodecor、smith_night_nodecor、smith_closed_nodecor、smith_north_day、smith_north_night（＋_nodecor）、A1_day0_smith_a1_tools_1、A1_day1_smith_a1_tools_2、a6_{C1,N1-a,N1-b,N1-c,N2-a,N2-b,W1-a,W2}_x4、a7_tables_day、a7_T1_day_x4、a7_T2_day_x4、t2_edge_{day,night}（＋_json、_diff、_x4、_diff_x4）。拍前關掉互動高亮、對話泡、地名牌；學徒南移離開 A1。

## 缺資料／矛盾／不確定
1. **坡邊（T2 的 W、N 邊 `wb_terrace`）缺資料**：v2.0.5 只給欄杆座標，`cells.slope` 空，沒畫。
2. **A7 T2 劍胚**本機看得到，AD 說的「沒出現」重現不了；需要 AD 的截圖條件。
3. **「A2 2.68× 對 2.07×」**來源量法不明，對不上；以水平／垂直分量證明不是拉伸。
4. **C1 pick_cells**：照 v2.2.1 規則會多 (11,4)，JSON 沒列；照 JSON。
5. **E_n／E_s 柱數** JSON 沒寫，取兩端 2 柱。
6. **欄杆可讀性**：`wb_fence` 暗木色貼在暗紅廟牆與石台基前，正常截圖幾乎看不出來，要看 `t2_edge_*_diff*.png` 才明顯；是否換色或加粗由 AD 決定，本輪沒動。
7. **欄杆陰影**多 1 個 shader program（陰影深度變體），預算表只寫貼片，欄杆的沒寫；照 `&lay=44` 的 T2_edge 一樣 castShadow。
8. **plank_dark** 改的是共用的 `counter_v1`，`&lay=44` 的櫃檯台面也一起變（照 1e 的檔案改動做）。
9. **鐵鋪室內 FPS** 單次 48.6→44.4，分不出雜訊。


<details><summary>前一輪（gdtown，起點 0392f18）的說明全文</summary>

依據（gdtown）：製作人 2026-12-03 15:04 決定（②重做的一部分）、town-v2-80x96.json v2.0.4 的 interactables／shacks、ask-dev-gather.txt、layout80／layout80b 結束留言，以及數值設計師 2026-12-03 16:23 決定（pick_cells）；文末貼上原文。

> 說明字數：layout80b 那一版（40,946 字）存到 `docs/evidence/v2-layout80b/PR58-body-layout80b.md`；更早的 layout80 版在 `docs/evidence/v2-layout80/PR58-body-layout80.md`。這裡只放本輪（gdtown，起點 0392f18）。證據都在 `docs/evidence/v2-gdtown/`（README 有清單）。

## 本輪做了什麼

1. **gd11（稅卡營地）、gd12（棚戶）的既有互動搬進 80×96 灰窯鎮**：在鎮上點 JSON interactables 的那一件，主角先走到那一格，再用那個地點的野外情境跑原本的 site 動作。19 個動作，荒野和鎮內各跑一次，種子 1–12 全部一致：日誌、整份狀態差、`S.rng` 取值序列都一樣。
2. **營地 3D 件**：棚戶、稅卡兩處各 4 件（火塘、柴、翻找處、舊獸跡）。模型、配色、大小都是荒野那份，位置只用 JSON。翻找處、舊獸跡併進批次；火塘、柴有會動的零件，沒併。燈只用 JSON 既有的 CAMP_GD12／CAMP_GD11，沒有加燈。
3. **鐵鋪可偷站位改讀 JSON `pick_cells`**（layout80b 的 C-6 嚴格站位作廢）：(11,7) 又能偷 C1。N1／N2 照 JSON 字面會變成偷不到，這兩架先維持舊讀法，列為待定（見「缺資料／矛盾」）。

## 方法（範圍 1）：選「鎮內入口」，不放寬場景條件

先讀碼，兩條路要動的地方如下。

**A. 放寬場景條件（沒選）**：要動的不只是場景檢查，還有每一處把 `S.loc` 當成「目前所在的野外地點」的讀法。

- 場景檢查（行號是 0392f18 的 `js/game.js`）：
  - `setTab` 1521（`fromWild`：從野外開建築面板）
  - 配方可用 2495（`R.kind==='cook'` 要 `scene==='wild'`）
  - `cook` 2676、`gather` 2686、`lightFire` 2764、`addWood` 2785、`campSleep` 2822、`camp` 2852、`gatherWood` 2858
  - 另外 `js/sites.js` 的 `act` 265
- `explore`（2383）沒有場景檢查，但整段讀 `S.loc`（`WILDS[S.loc]`、`nodeState(S.loc)`、遇敵表）。
- `exposureOf`（667）在鎮上回傳「鎮內」曝露：露宿的寒、疲勞、伏擊數字會跟荒野不同，要另開分支。
- `game.js` 共有 86 處讀 `S.loc`。放寬的話，上面每個函式都要改成「傳入地點」或「判斷我在鎮上哪一處」，`passTime` 的情境也要跟著改。
- 這些都是荒野本來就走的路徑。改了，荒野逐位元不變就得靠每一處自證，風險最大。

**B. 鎮內入口（選這條）**：`SHL_SITES.atSite(地點, 動作)`。

- 在鎮上（`scene town`、`loc＝錨點鎮`、沒開店、沒在打、沒死），暫時把 `scene` 設成 `wild`、`loc` 設成那個地點。
- 跑**原本那個函式**（規則、數字、亂數都是原本那條），做完拉回鎮上。
- 開了的建築面板、打起來的仗、跳出的事件，要等它們結束才拉回：由 `emit()` 開頭的 `back()` 處理。
- 動作做到一半的 `emit` 不重畫，畫面不會閃到野外，主角也不會跳回生成點。
- 程式改動：
  - `js/sites.js`：+23 行（`atSite`／`back`）
  - `js/game.js`：+1 行（`emit` 第一行呼叫 `back()`）
  - 新檔 `js/stage3d_e3_camp.js`（80 行）：只在 `?art=3e` 的 80×96 載入，放點擊框與火塘小選單
- **荒野的 `scene==='wild'` 路徑一行都沒改**。沒有 `siteHome` 時 `back()` 什麼都不做（測試 `(1) 荒野：back() 沒有 siteHome 時…`）。既有套件沒改斷言（唯一例外是範圍 3 的 C-6）。

**合理但不同的地方（請確認）**：

- 鎮內入口**不經 `enterNode`**：不記到訪（`S.visited`），不擲進場事件，不算野外趕路時間。走到互動格是鎮內走路（照鎮內原本的規則）。
- 新增兩個狀態欄位：
  - `S.siteHome`：做到一半時記住要回哪個鎮，做完清掉。
  - `S.fireAt`：營火生在哪一處。棚戶生的火，在稅卡那邊不算數；離鎮趕路本來就會熄火。
- 比對時排除 `scene`、`loc`、`siteHome`、`fireAt`、`ground.node`（地面欄的地點）。實測只有這些欄位有差，其他欄位 0 差。

## 動作清單（gd11／gd12 在荒野能做的 site 動作）

| 動作（JSON interactable） | 原本的函式 | 鎮內 | 說明 |
|---|---|---|---|
| gd12:fire、gd11:fire → 生火 | `lightFire` | 可用 | 火塘小選單 |
| 同上 → 添柴 | `addWood(1)` | 可用 | 有火時選單換成添柴 |
| 同上 → 烤肉乾糧 | `craft('r_ra')` | 可用 | 跟荒野行動列下方那張烤乾糧卡是同一個 `craft` |
| 同上 → 露宿（有火／沒火） | `campSleep`（含 `camp` 的夜警、伏擊） | 可用 | 伏擊打起來，打完才回鎮上 |
| gd12:wood、gd11:wood → 撿柴 | `gatherWood` | 可用 | 不是採集點，不是 `hy_g_wood_*`（ask-dev-gather.txt）；窯場 `woodpile_1…3` 是裝飾，沒動 |
| gd12:look、gd11:look → 探查 | `explore` | 可用 | 遇敵的仗照打，打完回鎮上 |
| gd12:track0、gd11:track0 → 追蹤獸跡 | `gather('track')` | 可用 | 荒野這兩處獸跡點本來就是 0：兩邊都是「附近已無獸跡」 |
| hut_gd12_stall:market → 棚戶小攤 買（粗鹽、乾糧、柴） | `setTab('gd12_0')` → `buy` | 可用 | 打開的是原本的建築面板，關掉回鎮上 |
| hut_gd12_stall:market → 賣 | — | 不適用 | gd12_0 沒有 `buys`，荒野也不收 |
| hut_gd12:bone → 棚戶通鋪 借宿（5 兩） | `setTab('gd12_1')` → `service('lodge')` | 可用 | 同上 |
| gd11:act_look → 看稅卡 | `SHL_SITES.act('look')` | 可用 | 見「矛盾 2」：0392f18 鎮上其實沒有這個動作，本輪補了入口，文字不變 |
| 採藥、挖礦 | `gather('herb'／'ore')` | 不可用 | JSON 沒有這兩處的採藥、挖礦格；荒野這兩處也沒有點（只會「附近已無…」） |
| 烹食面板（完整烹食）、行腳藥爐煉藥 | overlay `peng`／`furnace` | 不可用 | 這兩個面板要靠野外行動列開；鎮上沒有對應的 JSON 件，沒自己編。只做了選單上的烤肉乾糧 |
| 野外通用（手邊、人路、墳、法、貨郎、觀天） | 非 site 動作 | 不在範圍 | 不是 gd11／gd12 的 site 動作，沒搬 |

## 荒野 vs 鎮內（`tests/e2e-v2gdtown.js`＋`tests/lib-gdtown.js`；輸出 `wild_vs_town.txt`／`.json`）

- 同一個種子、同一個起始狀態（第 1 日 18:00、晴、同一份行囊），荒野直接呼叫原函式，鎮內走 `atSite`。
- 比三樣：日誌文字、整份 `S` 攤平後的差（排除上面 5 個欄位）、`S.rng` 每次被設的值的序列。
- 有仗就打到完（`combatAction('attack')`），再收戰利品。

| 動作 | 種子 1–12 一致 | `S.rng` 取值次數 | 狀態變了幾個欄位 |
|---|---|---|---|
| gd12／gd11 探查 | 12/12、12/12 | 2–29（3、4、12 遇敵） | 11–76 |
| gd12／gd11 撿柴 | 12/12、12/12 | 1 | 13–14 |
| gd12／gd11 追蹤獸跡 | 12/12、12/12 | 0 | 3 |
| gd12／gd11 生火 | 12/12、12/12 | 0 | 3–18（大風生不起火的種子 3 個欄位） |
| gd12／gd11 添柴 | 12/12、12/12 | 0 | 5 |
| gd12／gd11 烤肉乾糧 | 12/12、12/12 | 0 | 23 |
| gd12／gd11 露宿（有火） | 12/12、12/12 | 76–115 | 316–367 |
| gd12／gd11 露宿（沒火） | 12/12、12/12 | 76–115 | 309–360 |
| 棚戶小攤 買粗鹽 | 12/12 | 0 | 10 |
| 棚戶通鋪 借宿 | 12/12 | 75–114 | 306–354 |
| 看稅卡 | 12/12 | 0 | 7–8 |

19 個動作 × 12 個種子 = 228 次，全部一致。非排除欄位差 0。

## 範圍 2：營地 3D 件

- **位置**：只用 JSON `interactables[].world`，經 `js/stage3d_e3_town.js` 寫進 `INTER.huiyao.gd12／gd11`。測試量位置差是 0。
- **模型**：跟荒野同一個 `campObj`，同 key、同模型、同配色，大小用 INTER 的 scale 1.3。荒野原本的建立抽成 `campObj`，輸出不變。
- **擋路**：11 個互動格在 occupancy 都是 `.`。3D 件不進 occupancy，也不擋走（測試真的走到格上）。
- **小攤、通鋪**：就是 JSON `shacks` 的 `hut_gd12_stall`、`hut_gd12`（layout80 已畫）。點擊框用棚屋本身，站位是 JSON 的 (4,7)、(11,7)。
- **火**：只在生火的那一處亮（`S.fireAt`）。
- **燈**：只用 JSON 既有的 CAMP_GD12／CAMP_GD11，沒加光源。
- **併批次**：翻找處（土堆＋布袋併一批，箱子會在探查時轉，留成 live）、舊獸跡（5 個腳印併成 1）用 `X.bake`。火塘（火苗、光池、鍋、鋪蓋、存柴數會開關；石圈、柴是 InstancedMesh）、柴堆（撿柴時柴堆會縮）沒併，原樣是獨立 mesh。
- **截圖**：`3d_<gd12|gd11>_<fire|wood|look|track0>_<day|night>.png`，16 張。

## 範圍 3：鐵鋪可偷站位照 JSON `pick_cells`

- `js/stage3d_e3_shop.js` 改 2 行（另 1 行見下），是乾淨改寫，沒 reset：`PICK[g.id]` 改成 JSON `pick_cells_grid`。條件是那幾格都站得上去。
- 結果：
  - C1 → (10,5)(10,6)(11,7)
  - W1-a、W2 → (1,2)(1,3)(1,4)(1,5)
  - **N1-a／N1-b／N1-c／N2-a／N2-b** 的 JSON `pick_cells` 是**架格本身**（例：N1 是 (6,1)(7,1)(8,1) local＝(69,38)…(71,38) grid，跟 `cell_grid` 同一排），不在 `walk.cells` 裡。照字面就永遠偷不到，所以先維持 layout80b 的四向相鄰（扣掉 NPC 格），程式裡標了 `shortcut:`。
- **連帶**：一件貨現在可有好幾個可偷站位，`steal66` 原本一律換走到最少人看的那一格。已站在某個 pick cell 時，F→偷 會先走開，確認條晚出，v2move 的 W5／9.6、Q11 兩條因此失敗。改成「已站在其中一格＝已在貨旁，就地確認」（製作人 19:49「已在貨旁也確認」），1 行；v2move 回到 70/70，測試沒改。
- 偵測公式沒動（`U<F`），JSON 沒動。
- 對照表 `smith_pick_cells.csv`：每個可站格 × 8 貨位，1＝可偷。

### 改過的既有測試（唯一一處）

| 測試 | 行 | 舊斷言 | 新斷言 | 原因 |
|---|---|---|---|---|
| `tests/e2e-v2layout80b.js` | 140（註解 138） | `(1) C-6：可偷站位只取貨位格四向相鄰…W1-a (1,2)、W2 (1,3)、C1 (10,5)；(11,7) 偷不到 C1`（`pk['W1-a']==='1,2' && pk['W2']==='1,3' && pk['C1']==='10,5'`） | `(1) C-6（16:23 改）：可偷站位照 JSON pick_cells：C1 (10,5)(10,6)(11,7)、W1-a／W2 (1,2)…(1,5)；N1／N2…維持`（`pk['W1-a']==='1,2 1,3 1,4 1,5' && pk['W2']==='1,2 1,3 1,4 1,5' && pk['C1']==='10,5 10,6 11,7'`；N 的五條不變） | 數值設計師 2026-12-03 16:23：C-6 嚴格站位作廢，改照 JSON pick_cells |

### 新增測試（`tests/e2e-v2gdtown.js` 第 3 部分）

- `Sh.pick` 對 C1、W1-a、W2 等於 JSON。N1／N2 走舊讀法（待定）。
- 站 (74,45)，也就是 local (11,7)：互動目標有 `goods:C1`。
- pick_cells 內每個站位都能偷各自的貨；不在 pick_cells、也不在貨旁的站位都偷不到。
- C-2 的 8 個貨位 id 不變；T1／T2 上沒有貨位，T1／T2 旁的站位選不到任何偷的目標。

## 測試（全部循序跑、一次一支；HEAD 351e145 的程式；逐支結果 `docs/evidence/v2-gdtown/tests.txt`）

| 套件 | 通過／總數 | 備註 |
|---|---|---|
| e2e | 461/461 |  |
| dev01b | 81/81 |  |
| dev02 | 109/109 |  |
| dev03 | 38/38 |  |
| dev04 | 92/92 |  |
| dev05 | 103/103 |  |
| fpsprobe | 15/15 |  |
| stage0cam | 17/17 |  |
| stage1b1 | 35/35 |  |
| stage1b2 | 29/29 |  |
| stage1b2b | 33/33 |  |
| v2pre | 10/10 |  |
| v2pre-rules | 9/9 |  |
| v2pre2 | 32/32 |  |
| v2hints | 52/52 |  |
| v2move | 70/70 |  |
| v2move3 | 25/25 |  |
| v2redoA1 | 31/31 |  |
| v2redoA2 | 23/23 |  |
| v2layout80 | 44/44 |  |
| v2layout80b | 38/38 | C-6 斷言改成照 pick_cells（唯一改過的既有斷言） |
| devart3b | 25/25 | 已知的 >100 ms 幀這次沒出現（24/25 → 25/25） |
| devart3e | 28/28 |  |
| devart3l | 42/42 |  |
| devchild | 33/33 |  |
| devguideb | 37/37 |  |
| devguidec | 30/30 |  |
| devhand | 42/42 |  |
| devnpc | 48/48 |  |
| devnpcb2 | 38/38 |  |
| devseason2 | 43/43 |  |
| devui2c | 62/62 |  |
| devui2f | 22/22 |  |
| devdyn | 59/59 |  |
| devevt | 21/21 |  |
| v2gdtown | 47/47 | 新套件 |

**已知既有失敗（另列，沒修）**

| 套件 | 結果 | 說明 |
|---|---|---|
| v2move2 | 35/36 | R1「鎮上 5 個站位…x 夾在 [8, 796−8−牌寬]」：(69,48) 的「灰礦坡稅卡」「窯工棚戶」x=5；跟 layout80b 同一項、件數不變 |
| devart3b | 25/25（這次沒失敗） | 已知的「20 人時區走動 >100 ms 幀 ≤5%」差 1 幀，這次循序跑沒出現；是這台機器的掉幀，數字有變照實寫 |

- `bash tools/ci/stage1-data.sh`：通過（80×96 v2.0.4、鐵鋪 v2.2、2D 裝飾都跟 TA 釘的 commit 相同；JSON 沒改）
- `node --check`：js／tests／tools 340 檔，0 錯
- lint／build：repo 沒有
- 中途：第一次全套跑到 v2move 得 68/70（見範圍 3「連帶」），修好後整套從頭重跑，結果是上表

## 像素基準（不帶 3e，`&art=3&fx=0`，1280×720，對 tests/lib-base.js 現行基準 tree 3c2ea2b）

dawn 0 px／day 0 px／dusk 0 px／night 0 px／rain 0 px（`baseline.txt`）

## 效能（`perf.txt`；SwiftShader、1280×720、白天 10:00；HEAD vs 0392f18，同機依序量）

| 位置 | 0392f18 draw calls／三角形 | HEAD draw calls／三角形 | 差 |
|---|---|---|---|
| 主街（生成點，稅卡旁；3 次都一樣） | 44／13,926（textures 62） | 59／15,575（textures 65） | +15／+1,649 |
| 北坡窯場 (39,10)（看不到營地） | 42／13,842 | 49／15,294 | +7／+1,452 |
| 稅卡 (68,86) | 45／13,928 | 60／15,577 | +15／+1,649 |
| 採集區 (17,82) | 37／13,556 | 44／15,008 | +7／+1,452 |
| gd12 棚戶營地 (7,11) | 45／13,860 | 60／15,509 | +15／+1,649 |
| gd11 稅卡營地 (70,88) | 45／13,928 | 60／15,577 | +15／+1,649 |
| 鐵鋪室內 | 70／15,391（textures 73） | 77／16,843（textures 76） | +7／+1,452 |

增加的原因都是新加的 8 件營地件：

- **+7 是陰影圖那一趟**：營地件沿用荒野模型，會投影。陰影相機 ±65 涵蓋全鎮，所以看不到營地的地方也多 7。
- **另外 +8 是鏡頭裡看得到的營地件**：只出現在營地附近。
- 三角形 +1,452～1,649。textures +3（營地件的貼圖）。
- FPS 平均 58–59，跟 0392f18 一樣。
- 併批次前是 +19（63 call），翻找處、舊獸跡併批次後是 +15。

## 缺資料／矛盾／不確定（沒有自己決定的）

1. **N1／N2 的 pick_cells 是架格本身（站不上去）**：照 16:23「照 JSON pick_cells」，N1-a／b／c、N2-a／b 會變成任何站位都偷不到。先維持 layout80b 的四向相鄰（(6,1)、(7,1)、(9,1)），等數值或 TA 決定：是 JSON 要改成架前的格，還是 N 架就是偷不到。
2. **「看稅卡 layout80 已做成鎮內動作」與程式不符**：0392f18 的 `gd11:act_look` 只當成 `A.spots.gd11.stand` 的站位，鎮上沒有任何觸發 `SHL_SITES.act('look')` 的入口（layout80 (D) 只換了 `acts.look.text`）。本輪補了鎮內入口，文字、結果跟荒野一樣（12/12）。
3. **營地件的佔地、高度、是否投影**：JSON 都沒有。
   - 佔地、高度：沿用荒野件，不擋走。
   - 投影：營地件不在 `shadow.casters` 裡。同類小件（woodpile、cart、well）在 JSON 是 `castShadow:false`，但營地件沒寫，所以照荒野模型會投影，因此 +7 call。要不要關，請 TA 定。
4. **互動距離**：JSON 沒給營地件的互動距離，本輪是「站上那一格才做」。
5. **火塘、柴沒併批次**：零件會動（火苗、光池、鍋、鋪蓋、存柴數、撿柴時柴堆縮），石圈、柴是 InstancedMesh，`bake` 不收。要併得改模型結構，沒做。
6. **鎮上的營火不跳動**：荒野的 `W.fireLight` 只在野外畫面驅動；鎮上用 JSON 的 CAMP 燈，沒加燈。
7. **烹食面板、藥爐不在鎮上**：鎮上沒有對應的 JSON 件，只做了選單上的烤肉乾糧。
8. **鎮內入口不記到訪、不擲進場事件**（見「方法」）：是否要算「到過棚戶／稅卡」，請確認。


---

# 原文（派工單文末貼的原文，逐字）

```text
# ===== 以下為原文（逐字，不要改寫；與上面衝突時停下回報）=====

======= 原文 1：town-v2-80x96.json v2.0.4 的 gd11／gd12 相關 interactables（逐筆）=======
{"id": "hut_gd12_stall:market", "name": "棚戶小攤（GD-12 svc market）", "cell": [4, 7], "world": [-35.5, -40.5], "kind": "svc", "src": "sites_data.js:31"}
{"id": "hut_gd12:bone", "name": "棚戶通鋪（GD-12 svc bone，借宿）", "cell": [11, 7], "world": [-28.5, -40.5], "kind": "svc", "src": "sites_data.js:32"}
{"id": "gd12:fire", "name": "營地・火塘（棚戶）", "cell": [5, 9], "world": [-34.5, -38.5], "kind": "camp", "src": "ui_local3d_hit.js:333"}
{"id": "gd12:wood", "name": "柴（棚戶）", "cell": [2, 9], "world": [-37.5, -38.5], "kind": "camp", "src": "ui.js:928"}
{"id": "gd12:look", "name": "翻找（探查，棚戶）", "cell": [9, 9], "world": [-30.5, -38.5], "kind": "camp", "src": "ui.js:927"}
{"id": "gd12:track0", "name": "獸跡（棚戶）", "cell": [12, 10], "world": [-27.5, -37.5], "kind": "camp", "src": "ui.js:926"}
{"id": "gd11:fire", "name": "營地・火塘（稅卡）", "cell": [68, 90], "world": [28.5, 42.5], "kind": "camp", "src": "ui_local3d_hit.js:333"}
{"id": "gd11:wood", "name": "柴（稅卡）", "cell": [66, 90], "world": [26.5, 42.5], "kind": "camp", "src": "ui.js:928"}
{"id": "gd11:look", "name": "翻找（探查，稅卡）", "cell": [71, 91], "world": [31.5, 43.5], "kind": "camp", "src": "ui.js:927"}
{"id": "gd11:track0", "name": "獸跡（稅卡）", "cell": [76, 90], "world": [36.5, 42.5], "kind": "camp", "src": "ui.js:926"}
{"id": "gd11:act_look", "name": "看稅卡（GD-11 acts look）", "cell": [72, 84], "world": [32.5, 36.5], "kind": "act", "src": "sites_data.js:60"}

======= 原文 2：town-v2-80x96.json 的 shacks（hut_gd12、hut_gd12_stall）=======
[
 {
  "id": "hut_gd12",
  "name": "棚戶通鋪",
  "site": "GD-12",
  "svc": "bone",
  "npc_name": "老窯工",
  "c0": 9,
  "r0": 2,
  "w": 4,
  "d": 5,
  "facing": "S",
  "door": {
   "side": "S",
   "cell_inside": [
    11,
    6
   ],
   "cell_front": [
    11,
    7
   ]
  },
  "enterable": false,
  "level": 2,
  "base_y": 1.08,
  "world_min": [
   -31,
   -46
  ],
  "world_max": [
   -27,
   -41
  ],
  "block": "B2",
  "castShadow": true,
  "height": 2.8
 },
 {
  "id": "hut_gd12_stall",
  "name": "棚戶小攤",
  "site": "GD-12",
  "svc": "market",
  "npc_name": "窯工婆子",
  "c0": 2,
  "r0": 2,
  "w": 4,
  "d": 5,
  "facing": "S",
  "door": {
   "side": "S",
   "cell_inside": [
    4,
    6
   ],
   "cell_front": [
    4,
    7
   ]
  },
  "enterable": false,
  "level": 2,
  "base_y": 1.08,
  "world_min": [
   -38,
   -46
  ],
  "world_max": [
   -34,
   -41
  ],
  "block": "B2",
  "castShadow": true,
  "height": 2.8
 }
]

======= 原文 3：interior-smith-v2.2.json goods 的 pick_cells（id／pick_cells_local／pick_cells_grid）=======
{"id": "C1", "pick_cells_local": [[10, 5], [10, 6], [11, 7]], "pick_cells_grid": [[73, 43], [73, 44], [74, 45]]}
{"id": "N1-a", "pick_cells_local": [[6, 0], [7, 0], [8, 0]], "pick_cells_grid": [[69, 38], [70, 38], [71, 38]]}
{"id": "N1-b", "pick_cells_local": [[6, 0], [7, 0], [8, 0]], "pick_cells_grid": [[69, 38], [70, 38], [71, 38]]}
{"id": "N1-c", "pick_cells_local": [[6, 0], [7, 0], [8, 0]], "pick_cells_grid": [[69, 38], [70, 38], [71, 38]]}
{"id": "N2-a", "pick_cells_local": [[9, 0], [10, 0], [11, 0]], "pick_cells_grid": [[72, 38], [73, 38], [74, 38]]}
{"id": "N2-b", "pick_cells_local": [[9, 0], [10, 0], [11, 0]], "pick_cells_grid": [[72, 38], [73, 38], [74, 38]]}
{"id": "W1-a", "pick_cells_local": [[1, 2], [1, 3], [1, 4], [1, 5]], "pick_cells_grid": [[64, 40], [64, 41], [64, 42], [64, 43]]}
{"id": "W2", "pick_cells_local": [[1, 2], [1, 3], [1, 4], [1, 5]], "pick_cells_grid": [[64, 40], [64, 41], [64, 42], [64, 43]]}
======= 原文 4：ask-dev-gather.txt（採集定版；其中「窯場柴堆 gd12:wood 與稅卡營地柴 gd11:wood 不是採集點」與驗收 8 與本輪有關）=======
主旨：灰窯城外採集點已定版（mumi 11:42，幕僚長轉述）——請按下列資料實作

工程師你好，城外採集 8 個點的產出、耗時、回補、犯罪與收購已定版。格位交給 TA 寫進 `town-v2-80x96.json`（見 `town-layout-v2/ask-ta-gather.txt`）；你接 JSON 的 interactables／props，並接下列數值。來源：`scale-eval/GATHER-proposal.md`、ALIGN-v2 §16。沒改程式、沒改 SHOP-PRICES-draft（皮匠收樹皮請一併做；價格稿由另一人改文件）。

定版資料（每點每日 1 次；徒手可採；互動距離 2 格，與買賣 Q10 同規）

| id | 種類 | 占地 (c0,r0,w,d) | 互動格 | 面向 | 耗時（遊戲分／現實秒） | 疲勞 | 每次產出（機率） |
|---|---|---|---|---|---|---|---|
| hy_g_herb_1 | 藥叢 | 22,78, 1×1 | 22,79 | S（玩家面 N） | 2／3.2 | +1 | 止血草 herb_zx ×1，100%；品級沿用既有採藥擲骰 |
| hy_g_herb_2 | 藥叢 | 26,86, 1×1 | 26,87 | S | 2／3.2 | +1 | 同上 |
| hy_g_tree_2 | 樹 | 16,84, 2×2 | 17,86 | S | 3／4.8 | +1 | 柴 wood 1 或 2，各 1/2；雨雪 100% 改為濕柴 wood_wet |
| hy_g_tree_3 | 樹 | 9,89, 2×2 | 10,91 | S | 3／4.8 | +1 | 同上 |
| hy_g_tree_old | 老樹 | 6,79, 2×2 | 7,81 | S | 3／4.8 | +1 | 同上，並另得樹皮 bark ×1，100% |
| hy_g_wood_1 | 枯枝堆 | 5,84, 1×1 | 5,85 | S | 2／3.2 | +1 | 柴 2 或 3，各 1/2；雨雪 100% 濕柴 |
| hy_g_wood_2 | 枯枝堆 | 20,90, 1×1 | 20,91 | S | 2／3.2 | +1 | 同上 |
| hy_g_stone_1 | 石 | 29,81, 1×1 | 29,82 | S | 4／6.4 | +2（有礦鎬 pickaxe 則 ×0.85，約 1.7） | 粗鐵 ore_fe ×1，100% |

規則
- 回補：每日 00:00 與貨架、荒野採集點同一拍，重設次數。不中途重生。不套用荒野「雨後藥叢上限 +1」，不套用林地 15% 硬木。
- 夜間可採，不設伏擊。
- 採集不是偷竊：不加罪、不進待證、不開 G2、守衛不管。窯場柴堆（gd12:wood）與稅卡營地柴（gd11:wood）不是採集點，不能當這 8 個點採。
- 行囊滿：比照既有採集（多出的丟棄／落在地面，不耗時的預檢若完全放不下則不採）。
- 時間推進用短互動的遊戲分（不是荒野的 1–2 小時）。1 遊戲分＝1.6 現實秒。
- 收購【定版】：止血草賣藥鋪或天星 3 兩；粗鐵賣鐵鋪或天星 4 兩；樹皮賣天星 1 兩，**皮匠開始收樹皮、也是 1 兩**（基準價 1，專門店 ×1.15 向下取整仍是 1；請給皮匠的 buys 補上樹皮類或等效做法）。柴無基準價，賣不掉。

驗收
1. 從進城點 (39,73) 能走到 8 個互動格；在互動格 2 格內可採，超過 2 格先走過去再點。
2. 同一點同一曆日採第二次：已採盡，不給物、不耗時（或只提示已採盡）。跨過 00:00 後可再採 1 次。
3. 藥叢必得止血草 ×1；石必得粗鐵 ×1；老樹必得樹皮 ×1，且柴為 1 或 2；普通樹只有柴、沒有樹皮；枯枝堆柴為 2 或 3。晴天是乾柴，雨雪是濕柴。
4. 採這 8 個點：通緝／罪狀／待證／G2 都不觸發；守衛不因採集而警戒。
5. 天星買賣視窗能收樹皮，賣價 1 兩；皮匠也能收樹皮，賣價 1 兩。把 1 張樹皮分別賣給兩家，各得 1 兩（單筆 <20，免稅）。
6. 清空 8 點且賣出可賣物（2 止血草＋1 粗鐵＋1 樹皮），稅前共 11 兩。
7. 不帶礦鎬採石，疲勞 +2；帶礦鎬，疲勞為 2×0.85（約 1.7，依你現有取整方式，寫進註解即可）。
8. 窯場／稅卡的柴互動仍是營地件，行為不變，不是 hy_g_wood_*。

歷史／不要做：不要用荒野 1–2 小時；不要在近郊出鹽、生鐵、獸皮、清心葉、毒藤、玄石、赤銅；不要給林地硬木。

======= 原文 5：layout80 結束留言「需要決定」3 與 layout80b 結束留言「不確定」中與本輪有關的摘錄 =======
layout80 結束留言（HEAD 97fc83c）：
3. **gd11、gd12 的營火、小攤、柴堆互動**：還沒搬進鎮內。既有的 site 動作要求 `scene==='wild'`、`loc==='gd11'／'gd12'`。
   - 硬接會改到地點系統，超出這輪「先刪再加」的範圍。
   - 鎮內目前只有互動物的格位與可達性。
   - 要不要另開一輪接？
（layout80「(B)」另寫：換場景只有稅卡橫木 3 格 (74,85–87)；gd11、gd12、稅卡名牌原本「點了才切」的做法拿掉了。layout80「(D)」：GD-11 `acts.look.text` 換成定稿原文，「看稅卡」按鈕與「第一批不收（Q4 甲）」保留。）

======= 原文 6：layout80b 結束留言（全文；HEAD 0392f18；issuecomment-7372101492）=======
Grok 請求：shanhailu-v2-layout80b 結束

**結果**：部分成功。範圍 1–5 大多做完；T2_edge 照指示停下（80×96 JSON 沒有欄杆座標），C-3 的「降級」只驗了顯示規則（遊戲沒有降級事件）。
- **HEAD**：0392f184a488f88b4a9ff7a65d64e8b231a0e835，已推送到 `feat/v2-move-2026-12-02`，PR #58 維持 draft。
- **提交數**：本輪 13 個提交（97fc83c..0392f18）。layout80 寫的「11 個」核對後應為 **10**（`git rev-list --count 978a60e..97fc83c`）。
- **PR 說明**：已更新，開頭是「依據（layout80b）…」那一句，文末貼原文。layout80 那一版存到 `docs/evidence/v2-layout80/PR58-body-layout80.md`。

## 範圍
1. **鐵鋪 C-1…C-7**：做了，C-3 是部分（降級沒有觸發事件，只驗顯示）。O-1 沒做。C-2、C-4、C-5、C-7 程式現況已經符合，只補測試。
2. **經濟**：(a) 核對 game.js L1462–1492 已符合，沒改；(b) 做了，black.js L353：沒被發現時發 `law.deed{seen:false}`、不叫 L.act，所以 favor 不扣、evil 照算。npcb.js 沒動。
3. **2D 裝飾**：做了。1:1 是部分：寬高對，但牆貼片在螢幕上是斜的，請 TA／AD 確認。
4. **layout80 偏差**：爐棚框、稅卡 47、影子、俯瞰、提交數、instancing 都做了。T2_edge 停下沒做，W 貨架照指示沒做。
5. **補充**：A、B、C、D 都做了。B 的原因不是載入順序，而是 `bind()` 只綁裝備。

## 測試
並行跑時全過的 28 支：devguidec 30、devhand 42、devguideb 37、devchild 33、devnpcb2 38、devseason2 43、devart3l 42、devnpc 48、devui2f 22、stage1b2 29、devart3e 28、devui2c 62、v2hints 52、stage1b2b 33、v2pre 10、dev01b 81、v2move3 25、devevt 21、v2pre2 32、dev03 38、stage0cam 17、devdyn 59、dev04 92、stage1b1 35、dev05 103、e2e 461、dev02 109、v2layout80 44。
- 新套件 **v2layout80b 38/38**；fpsprobe 15/15；v2pre-rules 9/9；stage1-data.sh 通過；node --check 334 檔 0 錯。
- 改測試後單獨重跑：v2move 70/70、v2redoA1 31/31、v2redoA2 23/23。
- **v2move2 35/36**（R1 x<8）：97fc83c 單獨跑也失敗，是原本就有的。
- **devart3b 24/25**（>100 ms 幀 1/17）：97fc83c 單獨跑也失敗（1/18），是這台機器的問題。

## 數字
- **巡邏 P**（種子 7，固定 2 人）：2:00 0.466、6:00 0.446、10:00 0.444、14:00 0.465、18:00 0.475、**22:00 0.459**。相位差 0.495–0.500；換圈時圈頭圈尾差 0 格；最快 1.3 格／秒。
- **套利**：>0 的組合 **0 組**，共 2,272 組。和 82cecad 共有的 2,192 組逐列 0 差。跨店（套利 A，只報）>0 共 114 個情境組合。
- **鐵鋪被發現機率表**：12 × 8 對 §3A.3 最大差 **0.05 pp**。(1,5) 15.3%、(10,5) 17.2%。C-1 長跑：西 64.93、南 25.11、東 6.92、北 3.04。
- **鐵鋪室內**：8 draw call、952 三角形（上限 12、1,500）。整幀比 97fc83c 多 1 call、20 三角形。
- **貼片 1:1**：寬、高誤差 ≤0.06 px。對預覽圖：A1 0／−1.7 px，A2 0.7／−2.8 px，A5 −1.3／0 px（對 JSON）。
- **影子**：bias −0.003、normalBias 0.10。浮空間隙最大 0.28 單位，約 4.2 低解析 px（H1、H6 黃昏）。
- **instancing**：窯、灰、柴、樹、石、草、採集點、木柵都是 bake 合批，不是 InstancedMesh。燈柱是 InstancedMesh×39。營地件在 80×96 沒有 3D 件。
- **art 關基準**：0 px（5 個時段）。
- **街上效能**：和 97fc83c 相同，44 call／13,926 三角形。

## 改過的測試
- **e2e-v2layout80 (E)**：改成「8 位全有貨」，因為鐵鏟已經綁上。P 的 INFO 多印人數。
- **e2e-v2redoA2**：hover 點改回 0.6，和 978a60e 相同。
- **e2e-v2move N1**：原本量「離開・地圖」的字級和間距，改成要求它不存在。
- **e2e-v2redoA1 #2**：跳過藏起來的牌樓元素。

## 矛盾／不確定
1. **C-6 vs JSON pick_cells**：JSON 的 pick_cells 比較寬，C1 含 (11,7)，和 C-6「(11,7) 偷不到」衝突。本輪照 C-6 做。
2. **偵測擲骰**：引擎用 `U<F`，沒有乘 D／L／X／AL，實際被發現的機率遠高於 §3A。X＝0.6 是倒推的（假設）。
3. **降級**：遊戲沒有降級事件。
4. **T2_edge**：沒有 80×96 的欄杆座標。
5. **W 貨架長度**：要不要做？
6. **2D 貼片**：螢幕上是斜的，請 TA／AD 確認。
7. **(5D) 範圍**：只拿掉 80×96 灰窯街上的按鈕，荒野、地城保留（假設）。沒有 dev 入口，因為遊戲沒有 dev 模式。
8. **巡邏人數**：沒有守衛死亡或缺勤的狀態，所以恆為 2 人。
9. **layout80 的說法重現不了**：layout80 寫 v2move2 單獨跑會過，這次 97fc83c 單獨跑也不過。

======= 原文結束 =======
```

https://claude.ai/code/session_01LdUmBHmWg9jywvWqdwSJBe

</details>

## 原文（layout80c 派工文附的原文，逐字）

# ===== 以下為原文（逐字，不要改寫；與上面衝突時停下回報）=====

======= 原文 1：HANDOFF-engineer.md §00（鐵鋪 2D 貼片光照）與 §0（layout80b TA 回覆；含 T2_edge）=======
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
======= 原文 2：light-shadow-spec v1.11「2D 裝飾貼片光照」節 =======
## 2D 裝飾貼片光照（v1.11，AD 2026-12-03 16:37 來信；TA 實算）
範圍：鐵鋪 2D 貼片 A1（北牆工具組）、A2（西牆兵器架）、A4（櫃檯帳本算盤）、A5（西牆牌匣「石記」）、A7（展示台半成品 6 片）。A6 鐵鏟與所有貨品走另一個 InstancedMesh（貼圖 atlas＋phong＋自發光 0.35），本版沒動，下一版再改（見 HANDOFF 末段）。數值在 `params/stage1-params.json` `figure_light_v2.decor_unlit`。

**診斷（為什麼 1.0–1.9:1、色數爆）：** 現行貼片走 `mk()`→`lit()`：Lambert（hemi＋太陽）＋AO＋bounce＋mist＋rim＋uIn＋Bayer 抖色。指向太陽的方向 (−0.664, 0.707, 0.242)：西牆貼片（A2、A5，法線朝東）點積 −0.66、立片 A4／A7（法線 (0.71, 0, 0.71)）−0.30，都 <0，只剩環境光；北牆 A1（法線朝南）只有 0.24；台面頂是水平面，吃滿太陽。實測白天金屬 #9c958a（原色 L 0.30）渲染後只剩 [93–98, 76–80, 61–62]，台面頂是 [127, 90, 57]，所以金屬反而比台面暗，比值 1.0–1.3。另外連續的 AO／bounce／mist 斜坡加抖色，把 8 個定稿色打散成上百個（A2 去重 135 色）。
**台面、掛板是 3D 還是 2D：**
- 展示台 T1／T2（台面頂 `plank_light`）、櫃檯 C（`counter_top`）、西牆、北牆（wall_smith／wall_smith_N）＝**3D 材質**，吃 lit()。
- 貼片本身＝2D（一張 atlas、一個 mesh）。A1／A2 的「掛板」＝貼片裡的深色底 #2e2218，**屬 2D 貼片自己**；A5 牌底 #4a3626 也是貼片自己。
- 所以：金屬對**掛板**的對比由貼片光照決定（TA 這邊的 shader 解決，AD 的色不動）；金屬對**台面**要靠 **3D 台面頂變暗**（TA 這邊的材質槽），AD 的 #9c958a 不動。純改 shader 只到 1.8–2.4:1（實測，見下）。

**做法（定案）：**
1. 貼片改 unlit 著色器，與人物同一套全域光：`gl_FragColor = vec4(tex.rgb × (B × uTintC), 1)`；`B = min(1, max(T × uTint, 0.35) × uFigGain)`，**S 固定 1**，T 取貼片所在格的室內 lit 三級（TIER{1:1.0, 0.5:0.55, 0:0.22} 以 DARK[phase] 內插）；`uTintC` 就是人物那個 uniform（lerp(1, 場景光色, TINTC_WARM)，黃昏 0.40）。B 每片一個常數（頂點屬性），lit／陰影／AO／bounce／mist／rim／燈光加色／抖色全部不吃。白天 B＝1.0，黃昏西牆 0.651、北牆／爐旁依 lit。
2. 台面頂換新槽 **`plank_dark`**＝[#2e2218, #2e2218, #3a2a1e, #3c2c1e]（只用既有 plank／wood_dark 色值，沒有新色）。套用：展示台 `display_2x3_v1`／`display_2x2_v1` 的 `dt_top`、櫃檯 `counter_v1` 的 `counter_top`。台身、踢腳不動。（`wood_dark` 也試過：金屬對台面 2.43–3.20，T1 刀胚不過，不採用。）
3. **牌匣 A5 營業中固定 B＝1.0**（不看 phase、不看 lit 格）；打烊照公式。這就是「牌匣燈」，**不加真光源**：理由見下。

**為什麼不加點光：**
- 貼片 unlit，點光照不到它；真光源不會改字對牌底的對比。
- 引擎沒有真點光：場景裡 50 個 PointLight 全是 `visible=false`，光只進燈光圖 uLamp（3 級量化）＋室內一個 uIn 點。要把「牌匣燈」做成 uLamp 燈，西牆那排格會變 lit 1.0，連西牆貨架的貨、人物 B 一起被提亮，反而動到鋪內其他東西。
- 若 AD 仍想要書面上的「燈」：等效虛擬燈＝位置 世界 (23.7, 2.6, −2.2)＝局部 (0.7, 2.6, 7.8)（牌匣中心往屋內 0.3 格）、r＝1.5 格（牌長 2.82 格，半徑 ≥1.41）、強度＝B 1.0、色＝#ffb060 的暖色已由 uTintC 帶（黃昏 [1.157, 0.967, 0.867]），**只在營業時開**。實作＝A5 那一片的 B，不佔光源數、不加 call。
- 不加燈光加色：lamp add 是加色（最大 0.55），加在字和底兩邊，只會把比值往 1 拉。

**實算（本機 SwiftShader 重跑 PR #58 0392f18 的鐵鋪場景，同機同鏡位，貼片顯示／隱藏各截一張對照；WCAG 相對亮度，8 位元最終色；腳本與補丁在 `scale-eval/town-layout-v2/calc/decor_light/`）：**

| 項目（白天 10:00） | 現況 | 只改 shader | shader＋台面頂 `plank_dark`（定案） |
|---|---|---|---|
| 展示台 A7 金屬 #9c958a 對台面（6 片） | 1.01–1.30 | 1.83–2.42 | **3.20–3.87**（最亮 10% 台面像素 ≥3.05） |
| 櫃檯 A4 帳本金屬 #9c958a／#ada08a 對台面 | 1.01／1.18 | 2.13–2.40 | **3.77／3.67** |
| 西牆 A2 金屬對掛板 #2e2218 | 2.36 | — | **4.57**（對牆 1.57→**3.41**） |
| 北牆 A1 金屬對掛板 #2e2218（站 (68,41)） | 3.04 | — | **4.15**（對北牆本身 1.01→1.44，北牆是亮一階的牆，靠掛板底隔開） |
| A5 字 #b9ac95 對牌底 #4a3626 | 2.17 | — | **4.11** |

| 黃昏營業 19:30（引擎 phase＝dusk） | 現況 | B 照公式 0.651 | tier 1.0（B 0.911） | **定案 A5 營業 B＝1.0** | B＝1.2／1.4（不採，色相被削） |
|---|---|---|---|---|---|
| A5 字對牌底 | 1.12 | 2.20 | 2.96 | **3.22** | 3.39／3.46 |

- 黃昏附帶：A2 金屬對牆 1.12→2.44、A7 金屬對台面 1.2–1.4→1.97–2.67（AD 沒要求，不是驗收）。打烊 20:30：A5 不要求。
- **色數**（貼片內部像素，邊界各剝 2 px；白天）：A2 去重 RGB **41→14**（定稿 8 色）、A1 21→16（定稿 6 色，A1 那 16 含一個遮擋物）、A7 現況 4–12→2–8（定稿 3–4 色）；類內 ΔE76 p90 A2 1.7→0.8、A7 ≤0.8。剩下的色是全域色調（uTintC）與後製漸層（bloom／DOF／暗角，人物同樣吃）。ΔE 分群（6，面積 ≥2%）：A2 8 群＝定稿 8 色。AD 報的 136–194 色我這邊重現為 A2 全貼片去重 135（白天）／273（黃昏），改後 82／142（含邊界混色，所以上面改用內部像素）。
- **預算：** 貼片 mesh 仍 1 call、20 tris、同一張 atlas；新增 0 光源、0 call、0 貼圖、+1 shader program（一次編譯）；多 1 個 float 頂點屬性；B 只在營業狀態／phase／sunTint／figGain 變時重算 11 片。引擎自報貼片 calls＝1、tris＝20，改前改後相同。
- **對鋪內其他東西的影響：** 黃昏 A5 B 0.65→1.0 只改 A5 自己的像素＋約 50 px 內的 bloom 暈；其餘區域差分只剩 NPC 走動與火光閃爍。台面頂變暗：台面對台身仍分得出（見 `evidence/before_after_day_northview.png`）。台面頂比現況暗約 0.8 倍（渲染後 [127,90,57]→[82,56,37]）。
- **驗收（工程師）：** 白天 10:00 A4／A7 金屬對台面 ≥3.0、A1／A2 金屬對掛板 ≥3.0、A5 字對牌底 ≥3.0；黃昏營業 19:30 A5 字對牌底 ≥3.0；貼片內部像素去重色 ≤ 定稿色數＋8、類內 ΔE p90 ≤2.0。量法：同機同鏡位，貼片顯示／隱藏各截一張，台面色取隱藏那張同位置像素。截圖檔名見 HANDOFF。
- **限制：** SwiftShader 實測，真顯卡（大關⑥）重量一次；黃昏 3.22 的餘裕只有 0.22；B 夾 1.0，要更高只能改 AD 的字色。


======= 原文 3：stage1-params 1.2.5 的 decor_unlit／plank_dark 條目 =======
{
 "version": "1.2.5",
 "figure_light_v2.decor_unlit": {
  "src": "light-shadow-spec v1.11「2D 裝飾貼片光照」；TA 本機以 SwiftShader 重跑 PR #58 鐵鋪三張截圖實測（calc/decor_light/，補丁 decor-unlit-v1.11.diff）",
  "scope": [
   "A1",
   "A2",
   "A4",
   "A5",
   "A7（_t1／_t2 共 6 片）"
  ],
  "scope_next": "A6 與全部貨品走 goods InstancedMesh（貼圖 atlas＋phong 自發光 0.35），本版未動；下一版改用人物 FIG shader 的 instanced 版（已有 uvR，加 fx 屬性）",
  "shader": "ShaderMaterial；gl_FragColor＝vec4(tex.rgb×(aB×uTintC), 1)；aB＝每片一個常數（頂點屬性 float）；uTintC＝人物同一個 uniform（TINTC，已做過 lerp(1, 場景光色, TINTC_WARM)）；alphaTest 0.5 不變；不吃 hemi／sun／AO／bounce／mist／rim／lamp 加色／uIn／Bayer 抖色／陰影",
  "B": "min(1, max(T×uTint, 0.35)×uFigGain)，S 固定 1；T＝室內 lit 三級（TIER{1:1.0,0.5:0.55,0:0.22}）以 DARK[phase] 內插；取點＝貼片中心貼地點往屋內 0.3 格（A4／A7 取立片所在格）",
  "A5_open_B": 1.0,
  "A5_open_B_note": "牌匣營業中（window.SHL.isOpen('hy_smith')）固定 B＝1.0，不看 phase；打烊走公式。黃昏西牆 lit＝0 → 公式 B＝0.651，字對牌底只有 2.20:1；B＝0.911（tier 1.0）2.96:1；B＝1.0 3.22:1。這就是「牌匣燈」，用 B 做、不加真光源",
  "recompute_on": "營業狀態／phase／sunTint／sunDark／figGain 變更時（11 片，不逐幀算）",
  "new_lights": 0,
  "new_draw_calls": 0,
  "new_textures": 0,
  "new_shader_programs": 1,
  "accept": {
   "day_10_00": {
    "metal_vs_tabletop_A4_A7_min": 3.0,
    "metal_vs_hanging_board_A1_A2_min": 3.0,
    "A5_text_vs_base_min": 3.0,
    "metal_def": "#9c958a（A4 帳本另有 #ada08a）",
    "table_def": "貼片金屬像素同位置、不含貼片時的台面像素中位數（同機同鏡位 visible=false 對照）",
    "also_report": "金屬對台面最亮 10% 像素≥3.0（實測 3.05）"
   },
   "dusk_open_19_30": {
    "A5_text_vs_base_min": 3.0
   },
   "closed_20_30": {
    "A5": "不要求"
   },
   "colors": {
    "def": "貼片內部像素（邊界各剝 2 px）去重 RGB 數；類內 ΔE76 對該類中位 p90",
    "max_distinct_over_source": "定稿色數 + 8（全域色調＋後製漸層）",
    "dE_p90_max": 2.0,
    "measured_day": {
     "A2": "8→14（現況 41）",
     "A1": "6→16（現況 21）",
     "A7": "3–4 色貼片→2–8（現況 4–12）"
    }
   },
   "screens": [
    "smith_day.png",
    "smith_night.png（19:30 黃昏營業；檔名沿用）",
    "smith_closed.png",
    "smith_day_nodecor.png",
    "smith_night_nodecor.png",
    "smith_north_day.png（站 (68,41)，看得到 A1）",
    "smith_north_night.png"
   ]
  },
  "table_top_slot": "台面頂（展示台 display_2x3_v1／2x2_v1 的 dt_top、櫃檯 counter_v1 的 counter_top）由 plank_light 改 plank_dark；身體、踢腳不動"
 },
 "material_slots.plank_dark": {
  "kind": "palette",
  "colors": [
   "#2e2218",
   "#2e2218",
   "#3a2a1e",
   "#3c2c1e"
  ],
  "src": "v1.11（AD 16:37 要求金屬對台面 ≥3:1）：只用既有 plank／wood_dark 色值，不加新色；只給台面頂",
  "texture": "32×32 程式佔位（色票＋雜訊＋Bayer 4×4），NearestFilter、Repeat；之後換 AD 貼圖"
 },
 "palette.scene.plank_dark": [
  "#2e2218",
  "#2e2218",
  "#3a2a1e",
  "#3c2c1e"
 ]
}
======= 原文 4：town-v2-80x96.json v2.0.5 的 terraces.T2（含 edge_treatment）=======
{
 "id": "T2",
 "name": "窯神廟台基",
 "c0": 5,
 "r0": 38,
 "w": 8,
 "d": 6,
 "level": 1,
 "edge_treatment": {
  "src": "UIUX U6。原始定義在 44×36／furniture-parts.json extra.T2_edge（世界座標 x=c−22、z=r−18）：南、東欄杆高 0.60＋西、北坡邊 0.5。66×54 台基改為 8×6（10,29），railings 已換算但 mesh 未改。80×96 台基同尺寸平移到 (5,38,8×6)。shop.js 目前在 lay80 不畫（仍是 44×36 座標）。",
  "why": "窯神廟台基朝鏡頭的南、東外緣看起來像走得上去（UIUX U6），用欄杆擋住視線上的「假路」；背鏡頭的西、北做坡邊，不佔格。",
  "cells": {
   "railing": [],
   "slope": []
  },
  "rule": "朝鏡頭的南、東外緣做欄杆（高 0.60，≤0.6 不擋視；不佔格）。背鏡頭的西、北外緣做坡邊（格外側 0.5 由 +1 斜降到地面），不佔 c=4（西側走廊 c1–4 可走）。北側坡邊只到 r37.5，不到主街 r33–35。東側中段 r40–42 是石階 S2 與門前 (13,41)，不設欄杆。南側 r44–45 是與救苦棚的 2 格縫，欄杆不佔格。",
  "slope_sides": [
   "W",
   "N"
  ],
  "slope_run": 0.5,
  "railing_h": 0.6,
  "railings": [
   {
    "side": "S",
    "from_cell": [
     5.5,
     44
    ],
    "to_cell": [
     13,
     44
    ],
    "from_world": [
     -34.5,
     -4
    ],
    "to_world": [
     -27,
     -4
    ],
    "length": 7.5,
    "posts": 7,
    "note": "南緣；西端從 body_inset 0.5 起，與 44×36／furniture-parts 同一套邊距（不是 66×54 文件裡未經 inset 的全寬 8）"
   },
   {
    "side": "E_n",
    "from_cell": [
     13,
     38.5
    ],
    "to_cell": [
     13,
     39
    ],
    "from_world": [
     -27,
     -9.5
    ],
    "to_world": [
     -27,
     -9
    ],
    "length": 0.5,
    "note": "東緣北端；北端從 body_inset 0.5 起"
   },
   {
    "side": "E_s",
    "from_cell": [
     13,
     43
    ],
    "to_cell": [
     13,
     44
    ],
    "from_world": [
     -27,
     -5
    ],
    "to_world": [
     -27,
     -4
    ],
    "length": 1.0,
    "note": "東緣南端；與 S 相交於 (13,44)／(-27,-4)"
   }
  ],
  "body_inset": {
   "W": 0.5,
   "N": 0.5
  },
  "world": "x=c−40、z=r−48（格西北角）；y 往上；台基頂 y＝0.54",
  "occupancy_code": "e",
  "occupancy": "不佔格（railing／slope cells 皆空）。與 66×54 相同。欄杆／坡邊是視覺件，不改 occupancy，4 向 BFS 與圈長不變。",
  "hover": "不出現走格",
  "sight": "不擋（欄杆 0.60、坡邊 ≤0.54）",
  "conflict_check": "未擋門口 (13,41)、石階 S2 (13,40–42)、主街 r33–35、通道（西側走廊佔 1 格後仍 ≥3；南側縫仍 2）、採集互動格、巡邏環線、東哨 (65,48)。",
  "engineer": "請用本節 from_world／to_world 重建 T2_edge mesh（或替換 furniture-parts.json extra.T2_edge）。柱徑 0.08、橫木 0.06、高 0.60，材質欄杆 wb_fence、坡邊 wb_terrace，與室內家具同一張 atlas、一個 draw call。shop.js 的 `if (!W.A.lay44 || W.A.lay80) return` 在有 80×96 資料後改為可畫。不可再使用 44×36 的 (-14.5,7)–(-10,7) 那組座標。"
 }
}
======= 原文 5：INTERIOR-DRESSING.md §0（v2.2.1 變更記錄）=======
### 0. v2.2.1（2026-12-03 17:36 台北；工程師 PR #58 1de5e6b 回報，數值設計師要求修正）

JSON 升 **2.2.1**，**仍是草稿，未經 mumi 同意**。只改 N 架貨位的 `pick_cells_*`；家具、走格、門到櫃檯、視線都沒動。

**問題：** v2.2.0 把 N1、N2 的 `pick_cells` 寫成架格本身（`cells_of`），那些格 `walkable=false`，人站不上去，也走不到，偷不到。`sight_v22.stand_cells` 和本檔「貨位所在家具與站位」表本來就是架前可走格，只有 JSON 貨位欄寫錯（emit 腳本 `shelf_slot()` 用了架格）。

**座標系（核對過）：** 室內局部 i 往東 0..11、j 往南 0..9；80×96 全圖 c＝63＋i、r＝38＋j。N 架靠北牆（j＝0）、貨朝南，架前＝j＝1。N2 架佔 (9,0)(10,0)(11,0)；四向相鄰可走格只有 **(9,1)、(10,1)**（全圖 (72,39)、(73,39)）。(11,1) 是木箱 k6，不可走，不列入。與數值設計師說的「N2 應包含 (9,1)、(10,1)」一致。

**改後 pick_cells（局部 → 80×96）：**
| 貨位 | 品項 | 改前 | 改後 | 可走／可從門到 | 可偷 |
|---|---|---|---|---|---|
| N1-a | 鐵鏟 | (6,0)(7,0)(8,0)→(69–71,38) | **(6,1)(7,1)(8,1)→(69–71,39)** | 是／8、9、10 步 | 是（本來就可以，只是站位寫錯） |
| N1-b | 鐵鏟 | 同 N1-a | **同 N1-a** | 同上 | 是 |
| N1-c | 短刃 | 同 N1-a | **同 N1-a** | 同上 | 是 |
| N2-a | 鐵鏟 | (9,0)(10,0)(11,0)→(72–74,38) | **(9,1)(10,1)→(72,39)(73,39)** | 是／11、12 步 | 是 |
| N2-b | 木盾 | 同 N2-a | **同 N2-a** | 同上 | 是 |
| C1、W1-a、W2 | — | 不改 | 不改 | — | — |

**檢查【算，只用 Python，沒跑遊戲】：**
- 新 pick_cells 6 格全部在 `walk.cells`，從門 (6,9) 都能走到（不可達 0 格）。
- 門→櫃檯接客格 (11,7) 仍是 **7 步**，這條最短路全程寬 **≥2**（家具沒動，路徑不變）。
- **視線盲點不變，沒重算 per_cell。** `sight_v22.stand_cells` 本來就是 N1 (6–8,1)、N2 (9–10,1)，與這次改後的 pick_cells 相同；盲區仍是 8 格：(9,1)(10,1)（N2 全盲）、(1,2–5)（W 全盲）、(10,6)(11,7)（C 的兩格）。N1 架前 (6–8,1) 掌櫃看得到（F 0.6）。鐵鏟三個貨位：N1-a、N1-b 在有人看到的站位偷；N2-a 在盲區偷。

emit 腳本 `calc/interior_smith_v22_emit.py` 的 `shelf_slot()` 已改成 `stand_cells(on)`，避免再寫回架格。沒有重跑整份 emit（以免蓋掉後續寫入的 A6／A7 等欄）。
======= 原文 6：decor-unlit-v1.11.diff（為 0392f18 做的；dry-run 在 1de5e6b 可套用）=======
--- a/js/stage3d_e3_shop.js
+++ b/js/stage3d_e3_shop.js
@@ -227,9 +227,25 @@
     const T = X.T(), Q = decorQuads(W), p = [], n = [], uv = [];
     Q.forEach((q) => { const U = decorUV(q.img); [0, 1, 2, 0, 2, 3].forEach((i) => { p.push(...q.P[i]); n.push(...q.N); uv.push(...U[i]); }); });
     const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
-    const c = SD.art.cnv(DEC_AT[0], DEC_AT[1]), cg = c.getContext('2d'), tex = X.tx(c), mat = mk({ map: tex, alphaTest: 0.5, side: T.DoubleSide });
+    const c = SD.art.cnv(DEC_AT[0], DEC_AT[1]), cg = c.getContext('2d'), tex = X.tx(c), SN = X.sun;
+    // v1.11：不再走 mk()／lit()（Lambert＋AO＋bounce＋mist＋dither），改成跟人物同一套的不打光著色器：色＝貼圖×(B×uTintC)；B 每片一個常數（頂點屬性 aB）；uTintC 與人物共用同一個 uniform
+    if (!SN.TINTC.value) SN.TINTC.value = new T.Color(1, 1, 1);
+    const aB = new T.Float32BufferAttribute(new Float32Array(Q.length * 6).fill(1), 1); g.setAttribute('aB', aB);
+    const mat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { map: { value: tex }, uTintC: SN.TINTC },
+      vertexShader: 'attribute float aB; varying vec2 vUv; varying float vB; void main(){ vUv = uv; vB = aB; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
+      fragmentShader: 'uniform sampler2D map; uniform vec3 uTintC; varying vec2 vUv; varying float vB; void main(){ vec4 c = texture2D( map, vUv ); if ( c.a < 0.5 ) discard; gl_FragColor = vec4( c.rgb * ( vB * uTintC ), 1.0 ); }' });
     Object.keys(DEC).forEach((img) => { const im = new Image(); im.onload = () => { SH.decN = (SH.decN || 0) + 1; cg.drawImage(im, DEC[img][1][0], DEC[img][1][1]); tex.needsUpdate = true; X.touch(); }; im.src = DEC_DIR + img + '.png'; });
-    const m = X.mesh(g, mat, false, false); m.userData.decor = 1; G0.add(m); SH.decor = { m, Q, a1: Q[0].img };
+    const m = X.mesh(g, mat, false, false); m.userData.decor = 1; G0.add(m); SH.decor = { m, Q, a1: Q[0].img, aB, key: '' };
+  }
+  // v1.11：每片的 B。取點＝貼片中心貼地點往屋內推 0.3 格（A4／A7 取立片所在格）；階段、sunTint、figGain、營業狀態一變才重算（11 片，不逐幀算）
+  // A5 牌匣：營業中固定 B＝DECOR_UNLIT.A5_open_B（黃昏西牆 lit 三級＝0，公式只有 0.65，字對牌底 2.2:1）；打烊走公式
+  const DU = (PRM.figure_light_v2 && PRM.figure_light_v2.decor_unlit) || { A5_open_B: 1.0 };
+  function decorFx(W) {
+    const d = SH.decor; if (!d || !d.m.parent || !X.sun) return;
+    const open = window.SHL.isOpen('hy_smith', window.SHL.state.t), key = [open, W.phase, W.sunTint, W.sunDark, W.figGain].join('|'); if (key === d.key) return; d.key = key;
+    d.Q.forEach((q, i) => { let cx = 0, cz = 0; q.P.forEach((p) => { cx += p[0] / 4; cz += p[2] / 4; }); cx += q.N[0] * 0.3; cz += q.N[2] * 0.3; if (q.at) { cx = IN.coords.world_origin[0] + q.at[0]; cz = IN.coords.world_origin[2] + q.at[1]; }
+      const B = q.id === 'A5' && open ? DU.A5_open_B : X.sun.decorB(W, cx, cz); for (let k = 0; k < 6; k++) d.aB.setX(i * 6 + k, B); });
+    d.aB.needsUpdate = true; X.touch();
   }
   // A1 輪替：換日時只改那一片的 UV
   function decorDay() { const d = SH.decor; if (!d || !d.m.parent) return; const img = a1Of(gameT()); if (img === d.a1) return; d.a1 = img; const U = decorUV(img), a = d.m.geometry.attributes.uv; [0, 1, 2, 0, 2, 3].forEach((i, k) => a.setXY(k, U[i][0], U[i][1])); a.needsUpdate = true; d.Q[0].img = img; X.touch(); }
@@ -865,7 +881,7 @@
   X.onLayout.push((C) => { if (C.W.shell && C.W.a === 'huiyao') sync(C); });
   // C-1：學徒立牌跟著朝向轉（換段時才重設）
   function appFig(W) { const m = SH.figs.apprentice; if (!V22 || !m) return; const f = appFace(); if (m.userData.face === f) return; m.userData.face = f; const d = { W: 1, E: 2, N: 3, S: 0 }[f]; m.userData.dir = d; X.setFig(m, d, 0, W.phase === 'night', 'man'); X.touch(); }
-  X.onFrame.push(() => { const C = cur(); if (!C) return false; if (SH.open) { appFig(C.W); decorDay(); } const p = C.W.pc.position, s = p.x.toFixed(3) + p.z.toFixed(3) + C.W.tgt.join(); if (s !== SH.pf || SH.eye) { SH.pf = s; sync(C); } return false; });
+  X.onFrame.push(() => { const C = cur(); if (!C) return false; if (SH.open) { appFig(C.W); decorDay(); decorFx(C.W); } const p = C.W.pc.position, s = p.x.toFixed(3) + p.z.toFixed(3) + C.W.tgt.join(); if (s !== SH.pf || SH.eye) { SH.pf = s; sync(C); } return false; });
   window.addEventListener('keydown', (e) => {
     if (e.key === 'Escape' && SH.menu) { closeMenu(); e.preventDefault(); }
     else if (e.key === 'Escape' && POP.g && (POP.pin || POP.walk)) { popHide(); e.preventDefault(); }
--- a/js/stage3d_e3_sun.js
+++ b/js/stage3d_e3_sun.js
@@ -117,6 +117,13 @@
     return out;
   }
 
+  // v1.11 2D 裝飾貼片（鐵鋪 A1/A2/A4/A5/A6/A7）：不吃場景光與陰影，每片一個常數 B（同人物公式 B＝min(1, max(S×T×uTint, FLOOR)×uFigGain)，S 固定 1）
+  function decorB(W, x, z) {
+    const lit = litAt(W, x, z), dk = W.sunDark === undefined ? CFG.DARK[W.phase] || 0 : W.sunDark;
+    const T = lerp(1, CFG.TIER[lit] !== undefined ? CFG.TIER[lit] : CFG.TIER[0], dk);
+    return Math.min(1, Math.max(T * (W.sunTint || 1), CFG.FLOOR) * (W.figGain === undefined ? CFG.FIG_GAIN[W.phase] || 1 : W.figGain));
+  }
+
   // ---- 人物著色器（一批：InstancedMesh；主角：一般 mesh、同一段著色） ----
   const FIG_V = 'attribute vec4 uvR; attribute vec4 fx; attribute vec3 fxa; varying vec2 vUv; varying vec4 vFx; varying vec3 vAdd;\n' +
     '#ifndef USE_INSTANCING\n uniform vec4 uUvR; uniform vec4 uFx; uniform vec3 uFxa;\n#endif\n' +
@@ -350,7 +357,7 @@
 
   X.onBuild.push((W) => { if (W.A.lay44 && W.A.cam.ortho) { eastDoors(W); doorTex(W); } });
   X.onLayout.push((C) => { const E = C.W.eastDoor; if (E) E.slit.visible = C.W.phase === 'night'; });
-  X.sun = { atlas: ATL, heightAt, ghostMat, roomLit, ta, taUV, walkFrame, offscreen, bobbed, CFG, SUN, dir: (ph) => (SUN[ph] || SUN.day).d.slice(), grab, after, figMat, blobMat, blobs, figFx, bake, stats, shadeOf: (W, x, z) => figFx(W, x, z, new Float32Array(8)), busy: () => !!FADE };
+  X.sun = { decorB, TINTC, atlas: ATL, heightAt, ghostMat, roomLit, ta, taUV, walkFrame, offscreen, bobbed, CFG, SUN, dir: (ph) => (SUN[ph] || SUN.day).d.slice(), grab, after, figMat, blobMat, blobs, figFx, bake, stats, shadeOf: (W, x, z) => figFx(W, x, z, new Float32Array(8)), busy: () => !!FADE };
   L3._sun = {
     CFG, SUN, stats,
     pause: () => { PAUSE = true; }, resume: () => { PAUSE = false; LAST = performance.now(); },   // G2 面板、暫停（P）之後接線

======= 原文 7：gdtown 結束留言（全文；HEAD 1de5e6b；issuecomment-7373818797）=======
Grok 請求：shanhailu-v2-gdtown 結束

**結果：成功**（有待定項，見最後「缺資料／矛盾／不確定」）
- 最新 HEAD：`1de5e6ba90bcd59df3da76b553276b1b764ea5fd`（從 0392f18 起，普通 push 到 `feat/v2-move-2026-12-02`，**已推送**）
- PR 維持 draft。PR 說明改成本輪全文；layout80b 那一版存在 `docs/evidence/v2-layout80b/PR58-body-layout80b.md`。

**範圍**
- **範圍 1（gd11／gd12 互動搬進 80×96 灰窯鎮）：做完。** 19 個動作在鎮內可用，荒野 vs 鎮內種子 1–12 全部一致。不可用的動作與原因列在 PR 說明。
- **範圍 2（營地 3D 件）：做完。** 8 件，位置只用 JSON。翻找處、舊獸跡併進批次；火塘、柴有會動的零件，沒併。沒加燈。日夜截圖 16 張。
- **範圍 3（可偷站位照 JSON pick_cells）：部分。**
  - C1、W1-a、W2 照 JSON：(11,7) 可以偷 C1。
  - N1／N2 的 pick_cells 是架格本身（站不上去），先維持 layout80b 的讀法，待決定（見矛盾 1）。

提交：68541e7 (3)、a4a8667 (1) 引擎、ba64876 (2) 3D、1413a21 (1) UI、16e993b 測試、5bec204 (2) 併批次、351e145 (3) steal66，其餘是證據。

**方法：鎮內入口 `SHL_SITES.atSite(地點, 動作)`，不放寬場景條件**
- 改動：`js/sites.js` +23 行，`js/game.js` +1 行（`emit` 呼叫 `back()`），新檔 `js/stage3d_e3_camp.js`（只在 art=3e 80×96 載入）。
- 荒野的 `scene==='wild'` 路徑一行沒改。
- 沒選放寬，因為那條路要動：
  - `game.js` 1521、2495、2676、2686、2764、2785、2822、2852、2858 的場景檢查
  - `sites.js` 265
  - `explore`（讀 `S.loc`）
  - `exposureOf` 667（鎮上的寒、伏擊數字不同）
  - 以及 86 處把 `S.loc` 當野外地點的讀法
  - 這些全是荒野原本走的路徑，荒野逐位元不變就難保證。

**荒野 vs 鎮內**（同種子、同起始狀態；比日誌文字、整份狀態差、`S.rng` 取值序列；排除 `scene`、`loc`、`siteHome`、`fireAt`、`ground.node`）

| 動作 | 種子 1–12 |
|---|---|
| gd12／gd11 探查（含遇敵的仗） | 12/12、12/12 |
| gd12／gd11 撿柴 | 12/12、12/12 |
| gd12／gd11 追蹤獸跡（兩邊都「附近已無獸跡」） | 12/12、12/12 |
| gd12／gd11 生火 | 12/12、12/12 |
| gd12／gd11 添柴 | 12/12、12/12 |
| gd12／gd11 烤肉乾糧 | 12/12、12/12 |
| gd12／gd11 露宿（有火） | 12/12、12/12 |
| gd12／gd11 露宿（沒火） | 12/12、12/12 |
| 棚戶小攤 買 | 12/12 |
| 棚戶通鋪 借宿 | 12/12 |
| 看稅卡 | 12/12 |

228 次全部一致，非排除欄位差 0。輸出在 `docs/evidence/v2-gdtown/wild_vs_town.txt`。

**請確認的合理差異**
- 鎮內入口不經 `enterNode`：不記到訪，不擲進場事件，沒有野外趕路時間。
- 新欄位 `S.siteHome`、`S.fireAt`：營火只算在生的那一處。

**測試**（全部循序跑、一次一支）

| 套件 | 結果 | 套件 | 結果 |
|---|---|---|---|
| e2e | 461/461 | v2move3 | 25/25 |
| dev01b | 81/81 | v2redoA1 | 31/31 |
| dev02 | 109/109 | v2redoA2 | 23/23 |
| dev03 | 38/38 | v2layout80 | 44/44 |
| dev04 | 92/92 | v2layout80b | 38/38 |
| dev05 | 103/103 | devart3e | 28/28 |
| fpsprobe | 15/15 | devart3l | 42/42 |
| stage0cam | 17/17 | devchild | 33/33 |
| stage1b1 | 35/35 | devguideb | 37/37 |
| stage1b2 | 29/29 | devguidec | 30/30 |
| stage1b2b | 33/33 | devhand | 42/42 |
| v2pre | 10/10 | devnpc | 48/48 |
| v2pre-rules | 9/9 | devnpcb2 | 38/38 |
| v2pre2 | 32/32 | devseason2 | 43/43 |
| v2hints | 52/52 | devui2c | 62/62 |
| v2move | 70/70 | devui2f | 22/22 |
| **v2gdtown（新）** | **47/47** | devdyn | 59/59 |
| | | devevt | 21/21 |

**已知既有失敗（另列）**
- v2move2 35/36：R1 x<8，同一項，件數不變。
- devart3b：這次 25/25，已知的 >100 ms 幀沒出現；數字有變，照實寫。

**其他檢查**
- `tools/ci/stage1-data.sh` 通過。
- `node --check` 340 檔 0 錯。
- 沒有 lint／build。
- 中途第一次跑 v2move 得 68/70：pick_cells 讓一件貨有多個站位，`steal66` 換走到別格。修了 `steal66`（已站在 pick cell＝已在貨旁，就地確認），整套從頭重跑。

**像素基準**（不帶 3e，`&art=3&fx=0`，1280×720，HEAD 上量）：dawn／day／dusk／night／rain 全部 **0 px**。

**效能**（SwiftShader，白天 10:00，對 0392f18）

| 位置 | 0392f18 | HEAD |
|---|---|---|
| 主街 | 44 call／13,926 三角形 | 59 call／15,575 三角形（+15／+1,649） |
| 營地附近、稅卡 | | +15 |
| 北坡、採集區、鐵鋪室內 | | +7／+1,452 |

- textures +3。FPS 平均一樣（約 59）。
- 原因：新加的 8 件營地件。
  - +7 是陰影圖那一趟：營地件照荒野模型會投影，陰影相機涵蓋全鎮。
  - +8 是鏡頭內看得到的件。
  - 併批次前是 +19。

**改過的測試（唯一一處）**
- `tests/e2e-v2layout80b.js` 第 140 行（註解 138），C-6：
  - 舊：C1 只有 (10,5)、W1-a (1,2)、W2 (1,3)、(11,7) 偷不到 C1。
  - 新：照 JSON pick_cells，C1 (10,5)(10,6)(11,7)，W1-a／W2 (1,2)…(1,5)；N 五條不變。
  - 原因：數值 2026-12-03 16:23，C-6 嚴格站位作廢。
- 其他既有斷言都沒改。

**缺資料／矛盾／不確定**
1. **N1／N2 的 JSON pick_cells 是架格本身**（N1 (69–71,38)、N2 (72–74,38)，跟 cell_grid 同一排，不在 walk.cells）。照字面就偷不到，所以先維持 layout80b 四向相鄰，程式標了 `shortcut:`。請數值或 TA 決定：JSON 改成架前的格，還是 N 架就是偷不到。
2. **「看稅卡 layout80 已做成鎮內動作」跟程式不符**：0392f18 的 `gd11:act_look` 只是 `A.spots.gd11.stand` 的站位，鎮上沒有觸發 `SHL_SITES.act('look')` 的入口。本輪補了入口，文字、結果跟荒野一樣。
3. **營地件的佔地、高度、是否投影，JSON 都沒寫**：
   - 佔地、高度沿用荒野件，不擋走。
   - 投影照荒野模型（+7 call）。JSON 同類小件（woodpile、cart、well）是 `castShadow:false`，但營地件不在 casters 裡。要不要關請 TA 定。
4. **營地件沒有互動距離**：本輪是「站上 JSON 那一格才做」。
5. **火塘、柴沒併批次**：火苗、光池、鍋、鋪蓋、存柴數、柴堆縮放會動；石圈、柴是 InstancedMesh。
6. **鎮上的營火光不跳動**：用 JSON CAMP_GD12／CAMP_GD11 燈，沒加燈。
7. **烹食面板、藥爐不在鎮上**（沒有對應的 JSON 件），只做了選單上的烤肉乾糧。採藥、挖礦在這兩處荒野本來就沒有點，鎮內也不做。
8. **鎮內入口不記到訪、不擲進場事件**：是否要算「到過」，請確認。
9. **小攤「賣」不適用**：gd12_0 沒有 `buys`，荒野也一樣。

證據：`docs/evidence/v2-gdtown/`（README、tests.txt、perf.txt、baseline.txt、wild_vs_town.txt／.json、互動前後截圖、3D 件日夜截圖、smith_pick_cells.csv）。

======= 原文結束 =======

https://claude.ai/code/session_01LdUmBJFq1wxbbfro2VZ7tz

---
_Generated by [Claude Code](https://claude.ai/code)_

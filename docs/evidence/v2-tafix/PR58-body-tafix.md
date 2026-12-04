依據（tafix）：town-v2-80x96.json v2.0.7、HANDOFF-engineer.md §0-layout80c（TA 2026-12-03 19:02 定案）、stage1-params 1.2.6、light-shadow-spec v1.12，以及 gdtown2／layout80c 結束留言；文末貼上原文。

> 說明字數上限：本說明只放本輪（tafix）。gdtown2 那一版存在 `docs/evidence/v2-gdtown2/PR58-body-gdtown2.md`（更早的各版見其中連結）。

## 本輪提交（起點 1f004d4，普通 push，同一分支）
| 提交 | 範圍 |
|---|---|
| 82c3e5d | 0：v2.0.7、params 1.2.6 逐位元；CI TA9 新釘；v2.0.6／1.2.5 改比對 ref 複本；v2gdtown2 改讀 v2.0.6 複本、v2move3 params 釘 |
| c4a175b | 1：坡邊 verts／faces 併進 T2_edge mesh |
| 67f4591 | 2：柱數讀 `railings[].posts`，拿掉 `|| 2` |
| bda809b | 3b：`counter_v1_dark`；共用 `counter_v1` 回到 plank_light；CI json-only-diff |
| 3eded24、68e3888、295bb8c | 測試：新套件 v2tafix；v2gdtown2／v2layout80c 斷言調整 |
| e08465e、f06b75e | 證據 |

## 0. 版面與參數同步
- `data/stage1/town-v2-80x96.json`＝TA 37e6c3e v2.0.7（逐位元，`sha256sum -c` 前後都過）；`stage1-params.json`＝1.2.6（逐位元）。參考檔在 `docs/handoff/tafix/`。
- v2.0.6→2.0.7：只有 version／generated／basis、`self_check.walkable` 6161→6159、T2.edge_treatment 新增 slopes／slopes_budget／slopes_why_draw／post_rule、E_n／E_s `posts: 2`（＋note 文字）。灶台、藥爐、營地 8 件、interactables、props、occupancy、shadow 都沒動。paths.csv 與 v2.0.6 逐位元相同；可走 6159、不可達 0、環線 184。
- params 1.2.5→1.2.6：新增 `performance.shader_programs_max`、`performance.shader_programs`，改 `decor_unlit.table_top_slot` 文字。遊戲不讀這些鍵（grep js/ 0 處），所以繼續。
- CI（`tools/ci/stage1-data.sh`）：新 TA9 段釘 37e6c3e（data 版面、params、docs/handoff/tafix 7 檔、`self_check.walkable==6159`）。版本檢查改成 `['2.0.7','2.0.5','1.2.6','2.2.1']`。TA8 段（ae8a9ec v2.0.6）改比對 `docs/handoff/gdtown2/ref/town-v2-80x96.json`；TA6 段的 params 1.2.5 改比對 `docs/handoff/layout80c/ref/stage1-params.json`。沒有刪檢查。
- 引擎裡寫 2.0.6 的地方只有註解；`js/stage3d_e3_town.js:13` 的版本註解已改。`CFG.map.walkable` 原本就是 6159。

## 1. T2 西、北坡邊
- `t2Rails` 把 `E.slopes` 照 JSON 原樣（`type:'mesh'`、mat、verts、faces）放進同一份 pieces，走同一個 `partMeshes`，所以是同一個 atlas phong mesh。
- T2_edge 仍 1 mesh，158→166 三角形。T2 南緣站定 57 call（不變），三角形 15,936→15,944。主街 61 call、15,755 三角形（與 1f004d4 相同，坡邊不在畫面內）。programs 不變。
- 不佔格：台基周圍 okCell 與 occupancy 一致；環線 184。
- 截圖：`docs/evidence/v2-tafix/t2_slope_*`。坡邊有／沒有在同一凍結畫面的差是日、夜各 108 px，在西南角與東北角近 E_n。另有西南角 4× 對照。

## 2. E_n／E_s 柱數
現況本來就是 2 柱。程式改成直接用 `r.posts`。測試確認 S 7、E_n 2、E_s 2，等於 `post_rule`，而且柱心等距落在 from／to_world。

## 3a. shader programs
鐵鋪整幀（含鎮上）實測 54（1f004d4 也是 54），上限 64。欄杆 castShadow 開。坡邊沒有新增 program。

## 3b. counter_v1_dark
- `furniture-parts.json`：新增 `counter_v1_dark`（`counter_v1` 的複本，只把 counter_top 設成 plank_dark）；共用 `counter_v1` 回到 TA 原版（plank_light）。
- `interior-smith-v2.2.json`：只改櫃檯 C（`furniture[4].part`）→ `counter_v1_dark`。展示台 dt_top 仍 plank_dark。gd05／gd05-v2 不動（仍 `counter_v1`）。
- CI：`json-only-diff.py` 讓列出的路徑可以是新增鍵、值用 JSON 比。允許的差異：`parts/counter_v1_dark`＝TA 原版 counter_v1 改 counter_top 後的整個物件、`furniture/4/part=counter_v1_dark`、兩個展示台 mat。其餘遞迴相等，`counter_v1` 必須與 TA 原版相同。負向試過：把 dark 改回 light 時 CI 失敗。完整 diff 在 `docs/evidence/v2-tafix/furniture-interior-diff.txt`。
- `&lay=44` 鐵鋪對 **1de5e6b**（layout80c 改共用櫃檯之前）整頁 0 px。對 1f004d4 差 531 px，全部落在櫃檯框內。**main 沒有 3e 室內，無法直接跟 main 比**（見不確定 1）。
- 80×96 鐵鋪對 1f004d4：櫃檯框內 0 px、整頁 0 px（人物藏起），表示台面仍 plank_dark。layout80c 的對比數字不變（A4 3.766、A7 最低 3.202，門檻 3.0）。

## 測試（循序；起跑 HEAD 68e3888）
| suite | 結果 | suite | 結果 |
|---|---|---|---|
| e2e | 461/461 | v2layout80 | 43/44（單跑 44/44） |
| dev01b | 81/81 | v2layout80b | 38/38 |
| dev02 | 109/109 | v2layout80c | 43/43 |
| dev03 | 38/38 | v2gdtown | 47/47 |
| dev04 | 92/92 | v2gdtown2 | 61/61 |
| dev05 | 103/103 | devart3b | 24/25（單跑也 24/25） |
| fpsprobe | 15/15 | devart3e | 28/28 |
| stage0cam | 17/17 | devart3l | 42/42 |
| stage1b1 | 35/35 | devchild | 33/33 |
| stage1b2 | 29/29 | devguideb | 37/37 |
| stage1b2b | 33/33 | devguidec | 30/30 |
| v2pre | 10/10 | devhand | 42/42 |
| v2pre-rules | 9/9 | devnpc | 48/48 |
| v2pre2 | 32/32 | devnpcb2 | 38/38 |
| v2hints | 52/52 | devseason2 | 43/43 |
| v2move | 70/70 | devui2c | 62/62 |
| v2move2 | 35/36（已知 R1 x<8） | devui2f | 22/22 |
| v2move3 | 26/26 | devdyn | 59/59 |
| v2redoA1 | 31/31 | devevt | 21/21 |
| v2redoA2 | 23/23 | v2tafix | 25/26（修正後單跑 27/27） |

另外：`bash tools/ci/stage1-data.sh` 通過；`node --check` 347 檔 0 錯；沒有 lint／build。像素基準（不帶 3e）五個時刻都是 0 px。逐支細節在 `docs/evidence/v2-tafix/tests.txt`。

## 改過的測試
- `tests/e2e-v2move3.js:31–32`：params 釘從 17c1023 的 1.2.5 改成 37e6c3e 的 1.2.6（允許改的 params 釘）。
- `tests/e2e-v2gdtown2.js:15`：`LY` 改讀 `docs/handoff/gdtown2/ref/town-v2-80x96.json`（v2.0.6 複本），斷言沒動。82c3e5d 的註解把 `= J(` 吃掉，68e3888 修正。
- `tests/e2e-v2layout80c.js` (1b)，都是範圍 1 的直接結果，**不在可改清單上**：
  - 舊：「沒有坡邊件」。新：坡邊件只准 `t2_slope_W,t2_slope_N`。
  - 柱／橫木尺寸檢查：只看 `t2_rail_*` 件（坡邊 mesh 沒有 size）。
  - 東中段缺口檢查：box 件照舊；mesh 件改看頂點。
- 其他既有斷言沒改。

---
## 原文（逐字）

### 原文 1：HANDOFF-engineer.md §0-layout80c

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


### 原文 2：light-shadow-spec v1.12 變更紀錄條

- 2026-12-03 18:55 v1.12（layout80c 檢視）：鐵鋪 80×96／interior-smith-v2.2 的櫃檯改用新零件 `counter_v1_dark`（`counter_top`＝plank_dark）。共用 `furniture-parts.json` 的 `counter_v1` 改回 plank_light，避免 `&lay=44`（gd05-smith-interior，無 decor_2d）與之後客棧／藥鋪／救苦棚櫃檯被鐵鋪對比需求牽著變暗。展示台 `display_2x3_v1`／`display_2x2_v1` 的 `dt_top` 維持 plank_dark（鐵鋪專用零件）。shader program：上限 64，layout80c 整幀 54 可接受（貼片 unlit +1 已在 v1.11 預算；欄杆影 depth 變體 +1 本輪補進 params）。

### 原文 3：stage1-params 1.2.6 的 shader_programs_max／shader_programs／table_top_slot

```json
{
 "version": "1.2.6",
 "performance.shader_programs_max": 64,
 "performance.shader_programs": {
  "max": 64,
  "measured": {
   "src": "docs/evidence/v2-layout80c/perf.txt（PR #58 HEAD 7b2c286，鐵鋪室內整幀含鎮上）",
   "before_layout80c_1de5e6b": 52,
   "after_layout80c_7b2c286": 54,
   "delta": "貼片 unlit ShaderMaterial +1（v1.11 已預算）；欄杆 DoubleSide castShadow 的 MeshDepthMaterial 變體 +1（layout80c 1b，預算原先沒寫）",
   "town_only_note": "欄杆那 1 個在鎮上就編了（鎮上 50→51）。關掉欄杆 castShadow 則鐵鋪 53＝52＋貼片 1。"
  },
  "accept_54": true,
  "accept_note": "54 可接受。真上限 64（本檔先前沒寫 program 上限；WebGL 沒有這麼緊的硬頂，64 留約 10 個給後續 A6／貨品 FIG instanced、其他店鋪室內）。不要為了省 1 個 program 關掉欄杆投影（高 0.60，朝鏡頭）。坡邊併進同一 mesh，不新增 program。"
 },
 "figure_light_v2.decor_unlit.table_top_slot": "鐵鋪展示台 display_2x3_v1／2x2_v1 的 dt_top、以及新零件 counter_v1_dark 的 counter_top 用 plank_dark。共用零件 counter_v1 的 counter_top 維持 plank_light（&lay=44 的 gd05 室內、以及其他店鋪日後若用同一櫃，不要被鐵鋪對比需求牽著變暗）。"
}
```

### 原文 4：town-v2-80x96.json v2.0.7 的 self_check 與 T2.edge_treatment

```json
{
 "self_check": {
  "gate_start": [
   39,
   73
  ],
  "spawn": [
   72,
   86
  ],
  "walkable": 6159,
  "unreachable_count": 0,
  "door_fronts": [
   {
    "id": "hy_market",
    "facing": "S",
    "front": [
     10,
     31
    ],
    "reachable": true
   },
   {
    "id": "hy_board",
    "facing": "S",
    "front": [
     28,
     31
    ],
    "reachable": true
   },
   {
    "id": "hy_house_h2",
    "facing": "S",
    "front": [
     49,
     31
    ],
    "reachable": true
   },
   {
    "id": "hy_inn",
    "facing": "S",
    "front": [
     69,
     31
    ],
    "reachable": true
   },
   {
    "id": "hy_shrine",
    "facing": "E",
    "front": [
     13,
     41
    ],
    "reachable": true
   },
   {
    "id": "hy_relief",
    "facing": "E",
    "front": [
     13,
     49
    ],
    "reachable": true
   },
   {
    "id": "hy_apoth",
    "facing": "E",
    "front": [
     32,
     48
    ],
    "reachable": true
   },
   {
    "id": "hy_house_h4",
    "facing": "S",
    "front": [
     49,
     52
    ],
    "reachable": true
   },
   {
    "id": "hy_smith",
    "facing": "S",
    "front": [
     69,
     48
    ],
    "reachable": true
   },
   {
    "id": "hy_house_h1",
    "facing": "E",
    "front": [
     15,
     61
    ],
    "reachable": true
   },
   {
    "id": "hy_house_h3",
    "facing": "E",
    "front": [
     34,
     61
    ],
    "reachable": true
   },
   {
    "id": "hy_leather",
    "facing": "E",
    "front": [
     56,
     61
    ],
    "reachable": true
   },
   {
    "id": "hy_house_h6",
    "facing": "E",
    "front": [
     74,
     61
    ],
    "reachable": true
   }
  ]
 },
 "version": "2.0.7",
 "T2.edge_treatment.post_rule": "柱距＝南緣 length／(posts−1)＝7.5／6＝1.25。短段柱數＝max(2, 1+round(L/1.25))。E_n L=0.5 → 2；E_s L=1.0 → 2。與 44×36 extra.T2_edge 短段兩端 2 柱相同。工程師現況已是 2，寫進 JSON 釘死。",
 "T2.edge_treatment.railings_posts": [
  {
   "side": "S",
   "from_world": [
    -34.5,
    -4
   ],
   "to_world": [
    -27,
    -4
   ],
   "length": 7.5,
   "posts": 7
  },
  {
   "side": "E_n",
   "from_world": [
    -27,
    -9.5
   ],
   "to_world": [
    -27,
    -9
   ],
   "length": 0.5,
   "posts": 2
  },
  {
   "side": "E_s",
   "from_world": [
    -27,
    -5
   ],
   "to_world": [
    -27,
    -4
   ],
   "length": 1.0,
   "posts": 2
  }
 ],
 "T2.edge_treatment.slopes": [
  {
   "side": "W",
   "mat": "wb_terrace",
   "tris": 4,
   "slope_run": 0.5,
   "from_cell": [
    5,
    38
   ],
   "to_cell": [
    5,
    44
   ],
   "from_world": [
    -35,
    -10
   ],
   "to_world": [
    -35,
    -4
   ],
   "y0": 0,
   "y1": 0.54,
   "note": "西緣楔形：外側 x=−35（c=5）y=0，內側 x=−34.5（body_inset 0.5）y=0.54；z 從北外緣 −10 到南外緣 −4。拓撲與 44×36 extra.T2_edge t2_slope_W 相同。不佔格。",
   "verts": [
    [
     -35,
     0,
     -4
    ],
    [
     -34.5,
     0.54,
     -4
    ],
    [
     -34.5,
     0.54,
     -10
    ],
    [
     -35,
     0,
     -10
    ],
    [
     -35,
     0,
     -4
    ],
    [
     -34.5,
     0,
     -4
    ],
    [
     -34.5,
     0.54,
     -4
    ],
    [
     -34.5,
     0,
     -10
    ],
    [
     -35,
     0,
     -10
    ],
    [
     -34.5,
     0.54,
     -10
    ]
   ],
   "faces": [
    [
     0,
     1,
     2,
     3
    ],
    [
     4,
     5,
     6
    ],
    [
     7,
     8,
     9
    ]
   ]
  },
  {
   "side": "N",
   "mat": "wb_terrace",
   "tris": 4,
   "slope_run": 0.5,
   "from_cell": [
    5.5,
    38
   ],
   "to_cell": [
    13,
    38
   ],
   "from_world": [
    -34.5,
    -10
   ],
   "to_world": [
    -27,
    -10
   ],
   "y0": 0,
   "y1": 0.54,
   "note": "北緣楔形：外側 z=−10（r=38）y=0，內側 z=−9.5（body_inset 0.5）y=0.54；x 從西內側 −34.5 到東外緣 −27。拓撲與 44×36 t2_slope_N 相同。不佔格。不到主街 r33–35。",
   "verts": [
    [
     -34.5,
     0.54,
     -9.5
    ],
    [
     -27,
     0.54,
     -9.5
    ],
    [
     -27,
     0,
     -10
    ],
    [
     -34.5,
     0,
     -10
    ],
    [
     -34.5,
     0,
     -10
    ],
    [
     -34.5,
     0,
     -9.5
    ],
    [
     -34.5,
     0.54,
     -9.5
    ],
    [
     -27,
     0,
     -9.5
    ],
    [
     -27,
     0,
     -10
    ],
    [
     -27,
     0.54,
     -9.5
    ]
   ],
   "faces": [
    [
     0,
     1,
     2,
     3
    ],
    [
     4,
     5,
     6
    ],
    [
     7,
     8,
     9
    ]
   ]
  }
 ],
 "T2.edge_treatment.slopes_budget": {
  "tris": 8,
  "calls": 0,
  "note": "併進既有 T2_edge atlas mesh（與 44×36 相同，wb_terrace／wb_fence 同一張 atlas、同一個 phong）。【估】+8 tris、+0 call（現況欄杆 1 mesh／1 call／158 tris → 約 166 tris、仍 1 call）。不要拆成第二個 mesh。不新增 shader program。"
 },
 "T2.edge_treatment.slopes_why_draw": "要畫。鏡頭在目標東南、看西北（yaw 45°、俯角 30°），西／北坡面本身多半背向鏡頭；但台基本體已依 body_inset 西、北各縮 0.5，不畫坡邊會在西南角（南欄杆西端從 5.5 起）留下半格缺口，南向端蓋正對鏡頭，約 0.5×0.54 單位＝7.5×7.0 低解析 px，看得出來。東北角近 E_n 也有一小條。44×36 本來就有這兩塊（各 4 tris）。代價只有 +8 tris。"
}
```

### 原文 5：gdtown2 結束留言（issuecomment-7377340527）

<details><summary>展開</summary>

Grok 請求：shanhailu-v2-gdtown2 結束

## 結果
範圍 1–5 做完；6 沒有程式衝突（shadow.casters 有差異，見矛盾 1）。`uCampFlick` 沒做，原因見下。PR #58 維持 draft。

- 最新 HEAD：`1f004d490b875b0a5c748011b57fb607101cc1c5`
- 已推送：是（`feat/v2-move-2026-12-02`，普通 push）
- PR 說明已換成本輪（30,923 字）；舊版存在 `docs/evidence/v2-layout80c/PR58-body-layout80c.md`

## 範圍 1–6
| 項 | 狀態 |
|---|---|
| 1 版面 v2.0.6 | 做完：逐位元（ae8a9ec，`sha256sum -c` 前後都過）；CI TA8 新釘、TA6 改比對 `docs/handoff/layout80c/ref/town-v2-80x96.json`（v2.0.5 複本）、版本檢查 2.0.6；可走 6159、不可達 0、環線 184；paths.csv 48 列逐格重算相同 |
| 2 灶台、藥爐 | 做完：擋格、碰撞、三角形 68／124（差 0）、高 0.78／0.92、火口不投影、不加燈；主街 61 call（上限 76） |
| 3 鎮內烹食面板、藥爐 | 做完：11 個面板動作 × 種子 1–12 荒野＝鎮內；gdtown 19 動作仍 12/12 |
| 4 營地 8 件讀 JSON | 做完（獸跡在 gdtown 時就沒投影，見矛盾 3） |
| 5 營地光源靜態 | 做完：`H.camp`＝生了火的那一處；`uCampFlick` 沒做（原因見下） |
| 6 與 layout80c 衝突 | 沒有衝突：terraces／lamps／heightmap／guards／buildings 沒有差異；v2layout80c 整套時 (1c) 失敗 1 條（`stage3d_e3_v2.js` 可走格驗收值一行跟 1de5e6b 不同），斷言改成只容許那一行後單跑 43/43。**shadow 有差異（多了 casters 10 筆）**，見矛盾 1 |

## 測試
gdtown2 套件（2026-12-03，雲端 SwiftShader 無頭 Chromium；全部循序跑、一次一支、不並行；起跑時 HEAD b279ac7；整套跑完後才改 v2layout80c、v2gdtown 兩條斷言（9641ec3），這兩支改後單跑）

| suite | 通過/總數 | exit | 備註 |
|---|---|---|---|
| e2e | 461/461 | 0 |  |
| dev01b | 81/81 | 0 |  |
| dev02 | 109/109 | 0 |  |
| dev03 | 38/38 | 0 |  |
| dev04 | 92/92 | 0 |  |
| dev05 | 103/103 | 0 |  |
| fpsprobe | 15/15 | 0 | 這次整套 15/15（layout80c 時整套 10/15） |
| stage0cam | 17/17 | 0 |  |
| stage1b1 | 35/35 | 0 |  |
| stage1b2 | 29/29 | 0 |  |
| stage1b2b | 33/33 | 0 |  |
| v2pre | 10/10 | 0 |  |
| v2pre-rules | 9/9 | 0 |  |
| v2pre2 | 32/32 | 0 |  |
| v2hints | 52/52 | 0 |  |
| v2move | 70/70 | 0 | 可走格基準 6161→6159（見改過的測試） |
| v2move2 | 36/36 | 0 | 已知既有失敗 R1 x<8 這次沒出現（35/36 的那條這次過了）；照實列 |
| v2move3 | 26/26 | 0 |  |
| v2redoA1 | 31/31 | 0 |  |
| v2redoA2 | 23/23 | 0 |  |
| v2layout80 | 44/44 | 0 |  |
| v2layout80b | 38/38 | 0 |  |
| v2layout80c | 42/43 | 1 | 整套時 (1c) 失敗：e3_v2 跟 1de5e6b 比多了可走格驗收值 6161→6159 一行 → 斷言改成只容許那一行（見改過的測試）；修後單跑 43/43 |
| v2gdtown | 46/47 | 1 | 整套時「鎮上有 11 個點擊框」失敗：多了灶台、藥爐兩框＝13 → 斷言 11→13（見改過的測試）；修後單跑 47/47 |
| v2gdtown2 | 61/61 | 0 | 新套件 |
| devart3b | 24/25 | 1 | 整套時「20 人時區內走動」幀時間失敗（中位數 50ms、>100ms 1/18、最長 133ms）；沒改，單跑 25/25（layout80c 也寫過這支會時好時壞） |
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
| v2layout80c（斷言修正後單跑）| 43/43 | 0 |  |
| v2gdtown（斷言修正後單跑）| 47/47 | 0 |  |
| devart3b（單跑，程式沒改）| 25/25 | 0 |  |
| bash tools/ci/stage1-data.sh | 通過 | 0 | data 80×96 v2.0.6 跟 ae8a9ec 相同；layout80c/ref 的 v2.0.5 跟 17c1023 相同；params 1.2.5、室內 v2.2.1 不變 |
| node --check（git ls-files js/ tests/ tools/ 的 .js）| 345 檔 0 錯 | 0 | layout80c 343 檔＋本輪新增 2 支測試 |
| lint／build | 無（repo 沒有 package.json、沒有 lint 設定）| — | |

**已知／不穩定失敗（另列，沒修）**：
- v2move2 已知失敗 R1 x<8：這次整套 36/36，沒出現。照實寫，不是修了。
- fpsprobe：整套 15/15（layout80c 時整套 10/15），這次沒失敗，所以沒單跑。
- devart3b：整套 24/25（「20 人時區內走動」幀時間：中位數 50ms、>100ms 1/18、最長 133ms），單跑 25/25。程式沒改。
- v2layout80c 42/43、v2gdtown 46/47：整套跑完後才發現是本輪改動造成，斷言跟著改（見下），改後單跑 43/43、47/47。

## 驗收
| 項 | 量到 | 門檻 | 過 |
|---|---|---|---|
| version | 2.0.6 | 2.0.6 | 過 |
| 可走格（occupancy . ＋ s） | 6159（遊戲 6159＋t 3＝6162） | 6159 | 過 |
| 不可達 | 0 | 0 | 過 |
| 巡邏環線 | 184 | 184 | 過 |
| paths.csv | 48/48 列逐格相同；舊 46 列與 layout80c 相同 | 全同 | 過 |
| (70,89)、(67,92) 擋路 | occupancy p、遊戲不可走、叫主角走進去走不進去 | 擋 | 過 |
| 官道 r85–87 | 不佔格、occupancy 與 v2.0.5 同 | 空 | 過 |
| r88 | 77 格仍可走，每格上下至少再一格可走 | 寬 ≥2 | 過 |
| 巡邏圈／採集格／8 件互動格 | 都可走、走得到 | 不擋 | 過 |
| 灶台三角形 | 68（差 0） | 68 | 過 |
| 藥爐三角形 | 124（差 0） | 124 | 過 |
| 主街 draw call（10:00） | 61（7b2c286：59） | ≤76（TA 估 61–63） | 過 |
| 主街走路最多 | 62（7b2c286：62） | ≤76 | 過 |
| 燈／PointLight | 48／全 visible=false | 不變 | 過 |
| uLamp 重烘 | 0 次 | 0 | 過 |
| 像素基準（不帶 3e） | 0 px ×5 | 0 | 過 |
| 荒野 vs 鎮內 | 360/360 | 全同 | 過 |

## 荒野 vs 鎮內
**荒野 vs 鎮內**（同種子、同起始狀態；比日誌文字、整份狀態差、`S.rng` 取值序列；排除 `scene`、`loc`、`siteHome`、`fireAt`、`ground.node`，其他一律不排除）：

| 動作 | 種子 1–12 |
|---|---|
| gdtown 既有 19 動作（探查、撿柴、追蹤、生火、添柴、烤肉乾糧、露宿×2、小攤買、通鋪借宿、看稅卡） | 228/228 |
| 灶台：沒火打開 | 12/12 |
| 灶台：放料＋烤＋做 | 12/12 |
| 灶台：自動填＋做 | 12/12 |
| 灶台：燻 | 12/12 |
| 灶台：行腳鍋煮 | 12/12 |
| 灶台：拿回／清空／嚐 | 12/12 |
| 藥爐：沒藥爐 | 12/12 |
| 藥爐：沒火 | 12/12 |
| 藥爐：圖譜填料＋煉 | 12/12 |
| 藥爐：自由配 | 12/12 |
| 藥爐：拿回／清空／嚐 | 12/12 |

- 共 360 次全部一致，非排除欄位差 0；有差的只有 `fireAt`、`siteHome`。
- 灶台／藥爐 11 動作的 `S.rng` 取值次數兩邊都是 0：這些動作不經 `S.rng`，所以 rng 這一欄等於沒測到東西，照實寫。
- 鎮內一樣不記到訪、不擲進場事件、沒有野外路程，只花動作時間。

## 像素基準
不帶 3e 的畫面，五個時刻都是 0 px（`docs/evidence/v2-gdtown2/baseline.txt`）。

## 效能（對 7b2c286）
| 位置 | 7b2c286 | HEAD |
|---|---|---|
| 主街（3 次） | 59 call／15,575 三角形；走路最多 62；FPS 平均 47.3／45.6／46.8 | 61／15,755（+2／+180）；走路最多 62；FPS 49.3／47.5／54.2 |
| 稅卡 (68,86) | 60／15,577；走 61 | 62／15,757；走 63 |
| 灶台站位 (70,88) | 60／15,577；走 61 | 62／15,757；走 63 |
| 藥爐站位 (68,92) | 61／15,585 | 63／15,765 |
| 灶台站位、稅卡生了火 | 65／15,593 | 68／15,773 |
| 北坡 | 49／15,294 | 49／15,410 |
| 採集區 | 44／15,008；走 45 | 45／15,172；走 46 |
| gd12 營地 | 60／15,509 | 60／15,625 |
| T2 台基南緣 | 57／15,820 | 57／15,936 |
| 鐵鋪室內 | 77／16,843；textures 76、programs 54；FPS 42.7 | 77／16,959；76、54；FPS 40.2 |

## 改過的測試
- `tests/e2e-v2move.js:43`：
  - 舊：`L.n === 6164 && L.cfg.walkable === 6161`
  - 新：`L.n === 6162 && L.cfg.walkable === 6159`
  - 原因：v2.0.6 新擋 2 格，改用 occupancy 實數。JSON `self_check.walkable` 沒隨 v2.0.6 更新，已回報 TA。
- `tests/e2e-v2layout80c.js:22`：
  - `LY` 改讀 `docs/handoff/layout80c/ref/town-v2-80x96.json`（v2.0.5 複本，跟 17c1023 逐位元相同）。
  - 原因：這支測的是 layout80c 那次同步（2.0.4→2.0.5、可走 6161、46 列 csv）。斷言一條都沒改。
  - v2.0.6 對 v2.0.5 的 terraces（欄杆座標）沒有差異，由 v2gdtown2 驗。
- `tests/e2e-v2layout80c.js:76–81`（(1c)）：
  - 舊：`git diff 1de5e6b -- law black game hand stage3d_e3_v2` 必須是空的。
  - 新：law／black／game／hand 仍必須空；`stage3d_e3_v2.js` 只准有 `CFG.map` 那一行 `walkable: 6161`→`6159`（其他欄位相同），多一行就失敗。
  - 原因：可走格基準改了（允許改的那項）。偷的公式那幾檔沒動。
- `tests/e2e-v2gdtown.js:70`：
  - 舊：鎮上點擊框 `gdt-*` === 11
  - 新：=== 13
  - 原因：範圍 2／3 加了灶台、藥爐兩個框。**這條不在「可改」清單裡（見矛盾 14）。**
- `tests/lib-gdtown.js`：只新增 `acts2`，既有 `acts` 沒改。
- 其他既有斷言都沒改。

## 證據
`docs/evidence/v2-gdtown2/`：
- README.md、tests.txt、perf.txt／perf.json、baseline.txt
- town-v2.0.5-to-2.0.6-diff.txt、gdtown2_out.json、wild_vs_town.txt／.json
- stove_*.png、town_{cookstove,medstove}_*.png

原檔複本在 `docs/handoff/gdtown2/`，v2.0.5 複本在 `docs/handoff/layout80c/ref/`。

## 矛盾／不確定（沒自行決定）
1. **shadow 有差異（矛盾）**：任務說 v2.0.5→2.0.6 的 `shadow` 沒有差異。實際上 `shadow.casters` 多了 10 筆：營地 8 件、灶台、藥爐，cast 旗標跟 interactables 一致。其他 shadow 欄位、舊的 casters 都不變。程式沒有讀 `shadow.casters`（grep 0 處），所以畫面不受影響。沒改 JSON，也沒改程式。
2. **`self_check.walkable` 沒更新（矛盾，已回報 TA）**：JSON v2.0.6 的 `self_check.walkable` 仍是 6161，occupancy 實數與 `town-v2-validate.json` 都是 6159。另外任務說「程式的 `CFG.map.walkable` 讀 JSON `self_check.walkable`」，但程式裡其實是寫死的常數 6161（`js/stage3d_e3_v2.js:26`）。本輪把常數改成 6159，沒改 JSON。
3. **gdtown 留言說「獸跡投影」不符（矛盾）**：gdtown 起，獸跡爪印的 mesh 就是 `castShadow:false`（`js/ui_local3d_hit.js prints()`），那 7 個影 call 來自火塘、柴、翻找。所以「獸跡改不投影」實測少 0 個 call，不是預期的 1–2 個。本輪照 JSON 補上讀 cast_shadow 的程式，畫面不變。
4. **`props` 也多了營地 8 件（不清楚）**：任務只提到兩件 props；v2.0.6 還加了 `gd12-fire` 等 8 筆（kind `camp_fire`／`camp_wood`／`camp_look`／`camp_track0`）。程式的 props 只畫認得的 kind，這 8 筆不會多畫一份；營地件仍由 interactables 的位置畫。
5. **灶台、藥爐這兩件家具本身不是器具（請製作人／數值決定）**：照「結果與野外完全相同」，鎮內走的是野外那條。
   - 灶台：要先在稅卡生火；用的是營火 2 格（烤、燻），帶行腳鍋可煮。
   - 藥爐：要身上帶藥爐＋生火；藥引水要水囊，gd11 沒有水源。
   - 如果希望「站到灶台／藥爐就能用」（像客棧的灶、傷兵帳的藥爐那種設施器具），就要動數值，結果會跟野外不同。本輪沒做。
6. **面板開著時畫面上方是稅卡情境（不確定）**：上方顯示「灰礦坡稅卡」頭、看天色、離開・地圖。這跟 gdtown 的小攤、通鋪面板一樣。在面板開著時點「離開・地圖」，會從稅卡情境離開（`back()` 不再拉回）。沒改。
7. **主角放回原互動格**（行為改動，請確認）：面板關掉回鎮時，主角放回點的那一格。以前會留在稅卡站位 (72,84)。這也套用到 gdtown 的小攤、通鋪面板。
8. **rng 一欄等於沒測到東西**：灶台、藥爐 11 動作兩邊的 `S.rng` 取值都是 0 次，合成用的是 `wrnd` 雜湊，不走 `S.rng`。比對另外兩欄（日誌、整份狀態差）全同。
9. **製作人 18:5x 原文**：沒拿到逐字原文，只有派工單的轉述；文末沒貼。
10. **`uCampFlick` 沒做**：要改共用的燈光取樣著色器，不帶 3e 的畫面也會受影響，還會多 program 變體。是可選項，判斷不做。
11. **三角形 +116～+180**：各處都多（陰影相機涵蓋全鎮）。兩件投影零件理論上共 168（灶台 56＋藥爐 112）；各處數字不一樣，沒追到每一個。
12. **截圖**：主角站在站位時，主角會遮住家具（家具在主角南邊一格，主角被擋時前景會淡掉）。另拍一張站開 3 格的 `_view`。
13. **`node --check`**：照 layout80c 的數法（js/ tests/ tools/）是 345 檔＝343＋本輪 2 支新測試，0 錯。
14. **改了兩條不在「可改」清單上的斷言（請確認）**：清單只准改可走格基準、版本字串、gdtown 獸跡投影。
    - v2gdtown 點擊框 11→13：是加家具的直接結果，不是放寬。
    - v2layout80c (1c)：容許 e3_v2 只差可走格那一行。
    - 兩條都列在「改過的測試」。如果要用別的方式處理（例如可走格改讀 JSON），請指示。
15. **v2move2 已知失敗這次沒出現**：36/36。沒有修，照實寫。
16. **devart3b 幀時間整套 24/25、單跑 25/25**：layout80c 那輪寫的是「這次 25/25」，看起來時好時壞。假設：跟機器當下的負載有關，未證實。


</details>

https://claude.ai/code/session_01LdUmBGb56AExSwWgtMBTcg

---
_Generated by [Claude Code](https://claude.ai/code)_

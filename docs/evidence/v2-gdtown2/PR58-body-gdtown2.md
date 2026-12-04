依據（gdtown2）：town-v2-80x96.json v2.0.6、HANDOFF-engineer.md §0-gdtown、gdtown 與 layout80c 結束留言，以及製作人 2026-12-03 18:5x 的範圍決定；文末貼上原文。

> 說明字數上限：本說明只放本輪（gdtown2）。layout80c（含其中折疊的 gdtown）那一版存在 `docs/evidence/v2-layout80c/PR58-body-layout80c.md`；layout80b 版在 `docs/evidence/v2-layout80b/PR58-body-layout80b.md`。

## 本輪提交（起點 7b2c286，普通 push，同一分支）
| 提交 | 範圍 |
|---|---|
| bbce41b | (1) 版面同步 v2.0.6：資料、CI、`CFG.map.walkable` 6161→6159、兩支測試跟著改 |
| 53497a7 | (2) 稅卡灶台、藥爐 3D（JSON 零件、既有 PR.medstove） |
| 07109a1 | (3) 鎮內灶台（烹食面板）、藥爐（藥爐面板）經 `SHL_SITES.atSite('gd11')`；`tests/lib-gdtown.js` 加 acts2 |
| 32c4ef5 | (4) 營地 8 件的位置／點擊框高／投影改讀 JSON |
| 644f3e6 | (5) 鎮上已生火的火塘＝`H.camp`；鎮上 `W.fireLight`／uP1 一律 0 |
| b279ac7 | 新套件 `tests/e2e-v2gdtown2.js`、效能腳本 `tests/evidence-v2gdtown2-perf.js` |
| 9641ec3 | 兩條既有斷言跟著改（v2layout80c (1c)、v2gdtown 點擊框數，見改過的測試） |
| f7ddfc3、1f004d4 | 證據 `docs/evidence/v2-gdtown2/` |
| 9cb2c45 | 舊說明存檔 `docs/evidence/v2-layout80c/PR58-body-layout80c.md` |

## 範圍
| 項 | 狀態 |
|---|---|
| 1 版面 v2.0.6 | 做完：逐位元（ae8a9ec，`sha256sum -c` 前後都過）；CI TA8 新釘、TA6 改比對 `docs/handoff/layout80c/ref/town-v2-80x96.json`（v2.0.5 複本）、版本檢查 2.0.6；可走 6159、不可達 0、環線 184；paths.csv 48 列逐格重算相同 |
| 2 灶台、藥爐 | 做完：擋格、碰撞、三角形 68／124（差 0）、高 0.78／0.92、火口不投影、不加燈；主街 61 call（上限 76） |
| 3 鎮內烹食面板、藥爐 | 做完：11 個面板動作 × 種子 1–12 荒野＝鎮內；gdtown 19 動作仍 12/12 |
| 4 營地 8 件讀 JSON | 做完（獸跡在 gdtown 時就沒投影，見矛盾 3） |
| 5 營地光源靜態 | 做完：`H.camp`＝生了火的那一處；`uCampFlick` 沒做（原因見下） |
| 6 與 layout80c 衝突 | 沒有衝突：terraces／lamps／heightmap／guards／buildings 沒有差異；v2layout80c 整套時 (1c) 失敗 1 條（`stage3d_e3_v2.js` 可走格驗收值一行跟 1de5e6b 不同），斷言改成只容許那一行後單跑 43/43。**shadow 有差異（多了 casters 10 筆）**，見矛盾 1 |

### 1. 版面 v2.0.6
- v2.0.5→2.0.6 差異（`docs/evidence/v2-gdtown2/town-v2.0.5-to-2.0.6-diff.txt`）：
  - `version`、`generated`、`basis`（加 1 行）
  - 新增 `camp_3d`
  - 營地 8 件 `interactables` 補 footprint／height／cast_shadow／blocks_move／scale／mesh_size／tris_unlit
  - 新增 interactables `gd11:cookstove`、`gd11:medstove`
  - `props` 新增 10 筆：灶台、藥爐，**另有營地 8 件**（`gd12-fire` 等，kind `camp_*`）
  - `occupancy` 只變 2 格：(70,89)、(67,92) 由 `.` 變 `p`
  - `shadow.casters` 新增 10 筆
- `gd11:act_look`：仍在、位置 (72,84) 不變。既有 interactables 的 cell／world／名字全部不變。
- 程式讀 `props` 時只認得的 kind 才畫，營地 8 件的 `camp_*` 不會多畫一份。
- **可走格**：程式的 `CFG.map.walkable` 原本是寫死的常數 6161（`js/stage3d_e3_v2.js:26`），不是讀 JSON `self_check.walkable`。改成 6159（occupancy 實數，＝`town-v2-validate.json` walkable_cells）。JSON `self_check.walkable` 仍寫 6161，沒改 JSON。

### 2. 灶台、藥爐
- 灶台 `SD.PROPS.cookstove`（`js/stage3d_e3_camp.js`）：照 JSON parts。
  - 座身、後擋：磚（`rep('brick')`）
  - 鍋：firepit kettle 同款
  - 火口：emissive #ff6a20、不投影，放進 `W.fires`（跟藥爐縫火一樣）
- 藥爐：直接用既有 `PR.medstove`。
- 兩件都從 JSON `props` 的 kind／footprint 擺（`js/stage3d_e3_town.js`），面南＝零件原方向。跟其他擺件一起併批次。
- 擋路：遊戲走路只看 occupancy，那 2 格是 `p` 就擋住了，沒有另外加碰撞程式。

### 3. 鎮內烹食面板（灶台）、藥爐
- **野外的對應**：都不是 gd11 專屬，條件跟「營火」綁在一起（`js/craft.js stationsHere`）。
  - 烹食面板：有營火就能用（營火 2 格，烤、燻）；帶行腳鍋＋營火可煮。
  - 藥爐面板：要身上帶藥爐（行腳／青銅／古丹）＋營火。
  - 鎮內條件跟野外一樣，因為走的就是同一條程式：
    - 灶台：要稅卡已生火。
    - 藥爐：要身上帶藥爐＋稅卡已生火。
    - 藥引「水」：要身上帶水囊（gd11 沒有水源）。
  - **灶台、藥爐這兩件 3D 家具本身不提供器具**（見不確定 2）。
- **做法**：站 JSON 互動格 (70,88)／(68,92) 觸發 `SHL_SITES.atSite('gd11', …)`，分別呼叫 `openCraft('peng')`／`openFurnace()`。
  - 面板開著時 `back()` 不回鎮（`js/sites.js` +1 行，只認工作台面板），所以面板裡每個按鈕都在稅卡情境裡跑野外那條程式。關面板就回到街上。
  - 回鎮時把主角放回原本站的互動格：面板開著時畫的是稅卡情境，主角會被擺到稅卡站位 (72,84)。這個修正也套用到 gdtown 的小攤、通鋪面板。
- **野外動作清單**：

| 動作（面板按鈕） | 鎮內 | 原因／比對 |
|---|---|---|
| 灶：打開烹食面板（沒火） | 可用 | 比對「沒火」12/12（打開後「要先生起營火」） |
| 灶：放料、調味、工法（烤）、做 | 可用 | 12/12 |
| 灶：點食單自動填（＝圖樣，烹食沒有另外的圖樣鈕）、做 | 可用 | 12/12 |
| 灶：燻（調味鹽） | 可用 | 12/12 |
| 灶：行腳鍋煮 | 可用 | 12/12 |
| 灶：拿回、清空、嚐一口 | 可用 | 12/12 |
| 灶：收下（隔日取） | 不可用 | 醃只有客棧的灶有；野外也沒有 |
| 灶：請教 | 不可用 | 烹食 noTeach；野外也沒有 |
| 灶：學、修 | 不可用 | 要在店裡；野外也不行 |
| 藥爐：打開（身上沒藥爐） | 可用 | 12/12（「煉藥要藥爐。」） |
| 藥爐：行腳藥爐沒火 | 可用 | 12/12（「行腳藥爐要有燒著的營火才能用。」） |
| 藥爐：點圖譜填料、煉（金創藥水） | 可用 | 12/12 |
| 藥爐：自由配（放料、藥引、火候、煉） | 可用 | 12/12 |
| 藥爐：拿回、清空、嚐一口 | 可用 | 12/12 |
| 藥爐：請教、修 | 不可用 | 要在藥鋪；野外也不行 |
| 兩邊：連煉、再一爐、結果卡收下（`ui_bench.js`） | 可用 | UI 層重放同一組 add／lead／method／brew；**UI 層本身沒逐種子比對** |
| 藥爐條：摻水假藥（DEV-DARK-b） | 可用 | 野外藥爐條上有就有；**沒逐種子比對** |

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

### 4. 營地 8 件讀 JSON
- `js/stage3d_e3_town.js` 讀 v2.0.6 interactables：
  - 位置＝footprint 格心
  - `j3`：height、cast_shadow
- `js/ui_local3d_hit.js` 鎮上那段：
  - 點擊框高＝JSON height
  - JSON cast_shadow false 就把整件 mesh 的 castShadow 關掉
  - true 照荒野模型原本的分件設定（火苗、光池本來就不投）
- 量到（`gdtown2_out.json` camp8）：
  - 火塘 8 個投影 mesh，柴 2，翻找 3，獸跡 0
  - 點擊框高 1.56／1.04／1.105／0.39，跟 JSON 差 0（容差寫 0.05）
  - 位置差 0
- blocks_move false：occupancy 是 `.`，遊戲可走，跟 JSON 一致。走路照舊只看 occupancy，沒有另讀 blocks_move。
- mesh_size 只記錄不強制：火塘外框 7.28×2.13×7.28 含光池平面。
- INTER 縮放維持 1.3；火塘、柴不併批次。

### 5. 營地光源
- 鎮上 `onLayout` 原本每次把 `H.camp` 清成 null，鎮上那段沒設，`fireTick` 一直沒東西可動，查證屬實。
- 現在 `S.fire && S.fireAt === 那一處` 時把那一處的火塘設成 `H.camp`，沒火是 null。
- 鎮上 `W.fireLight.intensity` 一律 0；uP1 強度＝`fireLight.intensity×0.6`，所以也是 0。
- 量測：
  - 燈 48 盞
  - PointLight 50 個全 `visible=false`
  - 生火前後 3 秒 uLamp 烘圖次數 1→1（沒有重烘）
  - 火苗 scale 在動、煙顯示
- **`uCampFlick` 沒做**：
  - 要在共用的燈光取樣著色器裡多一個 uniform，再挑出 #ff7a30 的 texel。
  - 那段著色器不帶 3e 的畫面也在用，會多一個 program 變體，像素基準有風險。
  - 光跳動是可選項，不值得冒這個險。

## 驗收指標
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

## 效能（SwiftShader，白天 10:00，對 7b2c286；`docs/evidence/v2-gdtown2/perf.txt`）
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

差異原因：
- **灶台、藥爐**：
  - 陰影圖那一趟 +2 call（兩件新材質投影：磚、陶），全鎮各處三角形 +116～+180（陰影相機涵蓋全鎮）。
  - 鏡頭內看得到時再 +0～1 色 call（稅卡附近）。
- **獸跡不投影**：0。gdtown 起獸跡的爪印就是 `castShadow:false`（`prints()` 的 mesh），本來就不在那 7 影裡。
- **`H.camp`**：
  - 生了火時 +1 call（煙），只在有火、煙進鏡頭時。
  - 7b2c286 生火 +5（火苗、光池），HEAD +6。
- 陰影重畫一幀約 11.4 ms；uLamp 建場景 9.2 ms，本輪沒有重烘。
- 鐵鋪室內 FPS 單次 42.7→40.2，室內 call／貼圖／program 都同，分不出是雜訊。

## 測試（全部循序跑、一次一支；`docs/evidence/v2-gdtown2/tests.txt`）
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
- README、tests.txt、perf.txt／perf.json、baseline.txt
- town-v2.0.5-to-2.0.6-diff.txt、gdtown2_out.json（paths 48 列重算結果、camp8、light、tris）
- wild_vs_town.txt／.json
- 截圖：stove_{cookstove,medstove}_{day,night}(_view).png、town_{cookstove,medstove}_{1before,2open,3made,4closed}.png

## 缺資料／矛盾／不確定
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

---
## 原文
<details><summary>原文 1：HANDOFF-engineer.md §0-gdtown（TA 交接，v2.0.6；docs/handoff/gdtown2/HANDOFF-engineer.md 逐字）</summary>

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

</details>

<details><summary>原文 A：town-v2-80x96.json v2.0.6 的 camp_3d</summary>

```json
{
 "scale_existing": 1.3,
 "src": "js/ui_local3d_hit.js campObj；INTER.huiyao.gd11／gd12 scale 1.3",
 "shadow_rule": "高的件投影（火塘、柴、翻找、灶台、藥爐）；獸跡不投影（平面爪印，必要時腳底接觸陰影）。關掉全部營地影可省 7 call，不建議。",
 "batch": "翻找、獸跡已 bake；火塘、柴有動畫／InstancedMesh 不併。主街預算仍夠，可接受。",
 "lamp": "既有 CAMP_GD12／CAMP_GD11，不加新燈。灶台／藥爐火口用 emissive，吃既有 uLamp。",
 "draw_calls": {
  "main_street_before_shadow_decision": 59,
  "cap": 76,
  "after_keep_7_shadows": 59,
  "after_plus_cook_med_est": "61–63（影 +2，若進主街鏡頭再 +2～4 色）【推估】",
  "if_all_camp_shadows_off": 52
 }
}
```

</details>

<details><summary>原文 B：v2.0.6 interactables（營地 8 件、灶台、藥爐、看稅卡，逐筆）</summary>

```json
{"id": "gd12:fire", "name": "營地・火塘（棚戶）", "cell": [5, 9], "world": [-34.5, -38.5], "kind": "camp", "src": "ui_local3d_hit.js:333", "footprint": {"c0": 5, "r0": 9, "w": 1, "d": 1}, "height": 1.56, "cast_shadow": true, "blocks_move": false, "scale": 1.3, "mesh_size": [2.34, 1.56, 1.95], "tris_unlit": 562}
{"id": "gd12:wood", "name": "柴（棚戶）", "cell": [2, 9], "world": [-37.5, -38.5], "kind": "camp", "src": "ui.js:928", "footprint": {"c0": 2, "r0": 9, "w": 1, "d": 1}, "height": 1.04, "cast_shadow": true, "blocks_move": false, "scale": 1.3, "mesh_size": [2.21, 1.04, 1.365], "tris_unlit": 248}
{"id": "gd12:look", "name": "翻找（探查，棚戶）", "cell": [9, 9], "world": [-30.5, -38.5], "kind": "camp", "src": "ui.js:927", "footprint": {"c0": 9, "r0": 9, "w": 1, "d": 1}, "height": 1.105, "cast_shadow": true, "blocks_move": false, "scale": 1.3, "mesh_size": [2.145, 1.105, 1.495], "tris_unlit": 97}
{"id": "gd12:track0", "name": "獸跡（棚戶）", "cell": [12, 10], "world": [-27.5, -37.5], "kind": "camp", "src": "ui.js:926", "footprint": {"c0": 12, "r0": 10, "w": 1, "d": 1}, "height": 0.39, "cast_shadow": false, "blocks_move": false, "scale": 1.3, "mesh_size": [2.6, 0.39, 1.43], "tris_unlit": 10}
{"id": "gd11:fire", "name": "營地・火塘（稅卡）", "cell": [68, 90], "world": [28.5, 42.5], "kind": "camp", "src": "ui_local3d_hit.js:333", "footprint": {"c0": 68, "r0": 90, "w": 1, "d": 1}, "height": 1.56, "cast_shadow": true, "blocks_move": false, "scale": 1.3, "mesh_size": [2.34, 1.56, 1.95], "tris_unlit": 562}
{"id": "gd11:wood", "name": "柴（稅卡）", "cell": [66, 90], "world": [26.5, 42.5], "kind": "camp", "src": "ui.js:928", "footprint": {"c0": 66, "r0": 90, "w": 1, "d": 1}, "height": 1.04, "cast_shadow": true, "blocks_move": false, "scale": 1.3, "mesh_size": [2.21, 1.04, 1.365], "tris_unlit": 248}
{"id": "gd11:look", "name": "翻找（探查，稅卡）", "cell": [71, 91], "world": [31.5, 43.5], "kind": "camp", "src": "ui.js:927", "footprint": {"c0": 71, "r0": 91, "w": 1, "d": 1}, "height": 1.105, "cast_shadow": true, "blocks_move": false, "scale": 1.3, "mesh_size": [2.145, 1.105, 1.495], "tris_unlit": 97}
{"id": "gd11:track0", "name": "獸跡（稅卡）", "cell": [76, 90], "world": [36.5, 42.5], "kind": "camp", "src": "ui.js:926", "footprint": {"c0": 76, "r0": 90, "w": 1, "d": 1}, "height": 0.39, "cast_shadow": false, "blocks_move": false, "scale": 1.3, "mesh_size": [2.6, 0.39, 1.43], "tris_unlit": 10}
{"id": "gd11:cookstove", "name": "灶台（稅卡，烹食）", "cell": [70, 88], "world": [30.5, 40.5], "kind": "camp", "src": "製作人 2026-12-03：gd11／gd12 進鎮後補烹食灶台", "footprint": {"c0": 70, "r0": 89, "w": 1, "d": 1}, "height": 0.78, "cast_shadow": true, "blocks_move": true, "approach": [70, 88], "facing": "S", "part": "cookstove", "tris": 68, "scale": 1.0, "lamp": "CAMP_GD11", "prop": "gd11_cookstove"}
{"id": "gd11:medstove", "name": "藥爐（稅卡）", "cell": [68, 92], "world": [28.5, 44.5], "kind": "camp", "src": "製作人 2026-12-03：gd11／gd12 進鎮後補藥爐", "footprint": {"c0": 67, "r0": 92, "w": 1, "d": 1}, "height": 0.92, "cast_shadow": true, "blocks_move": true, "approach": [68, 92], "facing": "S", "part": "medstove（PR.medstove）", "tris": 124, "scale": 1.0, "lamp": "CAMP_GD11", "prop": "gd11_medstove"}
{"id": "gd11:act_look", "name": "看稅卡（GD-11 acts look）", "cell": [72, 84], "world": [32.5, 36.5], "kind": "act", "src": "sites_data.js:60"}
```

</details>

<details><summary>原文 C：v2.0.6 props 的 gd11_cookstove、gd11_medstove</summary>

```json
{
 "id": "gd11_cookstove",
 "name": "灶台（稅卡，烹食）",
 "kind": "cookstove",
 "footprint": {
  "c0": 70,
  "r0": 89,
  "w": 1,
  "d": 1
 },
 "world_min": [
  30,
  41
 ],
 "world_max": [
  31,
  42
 ],
 "level": 0,
 "base_y": 0.0,
 "height": 0.78,
 "blocks_move": true,
 "castShadow": true,
 "facing": "S",
 "approach": [
  70,
  88
 ],
 "role": "camp_craft",
 "tris": 68,
 "scale": 1.0,
 "lamp": "沿用 CAMP_GD11（r=3）；物件中心距燈 2.24，互動格距燈 2.83。不加新燈、不加 PointLight。",
 "note": "製作人補點。1×1 擋走；互動格在北側 (70,88)，可站。未移動既有 8 件或稅卡／官道。官道 r85–87 不動，r88 整排可走。",
 "parts": [
  {
   "geo": "Box",
   "size": [
    0.85,
    0.5,
    0.7
   ],
   "mat": "brick",
   "y": 0.25,
   "note": "座身；沿用 forge／kiln 的 rep(brick)"
  },
  {
   "geo": "Box",
   "size": [
    0.85,
    0.28,
    0.18
   ],
   "mat": "brick",
   "y": 0.64,
   "z": -0.26,
   "note": "後擋"
  },
  {
   "geo": "Cylinder",
   "args": [
    0.24,
    0.18,
    0.28,
    8
   ],
   "mat": "iron",
   "y": 0.64,
   "note": "鍋；同 firepit kettle"
  },
  {
   "geo": "Box",
   "size": [
    0.28,
    0.16,
    0.04
   ],
   "mat": "emissive #ff6a20",
   "y": 0.22,
   "z": 0.36,
   "castShadow": false,
   "note": "火口；同 medstove／forge 縫火，不加點光"
  }
 ]
}
{
 "id": "gd11_medstove",
 "name": "藥爐（稅卡）",
 "kind": "medstove",
 "footprint": {
  "c0": 67,
  "r0": 92,
  "w": 1,
  "d": 1
 },
 "world_min": [
  27,
  44
 ],
 "world_max": [
  28,
  45
 ],
 "level": 0,
 "base_y": 0.0,
 "height": 0.92,
 "blocks_move": true,
 "castShadow": true,
 "facing": "S",
 "approach": [
  68,
  92
 ],
 "role": "camp_craft",
 "tris": 124,
 "scale": 1.0,
 "lamp": "沿用 CAMP_GD11；物件中心距燈 2.24，互動格距燈 2.00。不加新燈、不加 PointLight。",
 "note": "製作人補點。1×1 擋走；互動格在東側 (68,92)，可站。風格與破曉營傷兵帳藥爐同一件。",
 "parts": "沿用既有 PR.medstove（stage3d_camp.js）：黏土圓筒座 Cylinder(0.42,0.5,0.6,8)＋鐵鍋 Cylinder(0.3,0.22,0.32,8)＋縫火 Box(0.24,0.16,0.04, emissive, 不投影)＋藥罐 Cylinder(0.1,0.12,0.26,6)×2。高 0.92。"
}
```

</details>

<details><summary>原文 D：v2.0.6 basis 最後一條與 self_check 摘要</summary>

```
"PR #58 gdtown（HEAD 1de5e6b）：8 件營地 3D 的 footprint／height／cast_shadow 寫入；稅卡新灶台 (70,89)＋藥爐 (67,92)。8 件不擋路。"
{"gate_start": [39, 73], "spawn": [72, 86], "walkable": 6161, "unreachable_count": 0}
```

</details>

<details><summary>原文 E：gdtown 結束留言（issuecomment-7373818797，逐字）</summary>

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

</details>

<details><summary>原文 F：layout80c 結束留言（issuecomment-7375894731，逐字）</summary>

Grok 請求：shanhailu-v2-layout80c 結束

**結果**：大致完成（1a／1c／1d／1e／2 完成；1b 欄杆完成、坡邊缺資料沒畫；3 的 A1 完成、A7 本機重現不了所以沒改程式）。
**最新 HEAD**：`7b2c28652a80644a3476fd57b18721fd3c459f61`（feat/v2-move-2026-12-02），**已推送**；PR 維持 draft；PR 說明已更新（56,003 字，未超過上限，gdtown 版折疊保留在說明內）。

## 範圍
| 項 | 狀態 |
|---|---|
| 1a 版面 v2.0.5 | 完成：逐位元；對 v2.0.4 只差 version／generated／basis／terraces[T2].edge_treatment；可走 6161、環線 184、paths.csv 46 列逐列重算相同；CI 改釘 17c1023 |
| 1b T2_edge | 欄杆完成（S 7 柱、E_n／E_s；頭尾柱心＝JSON from_world／to_world；1 mesh／1 call／158 三角形；不佔格、無點擊框）。**坡邊沒畫：JSON 沒給座標（缺資料）** |
| 1c 室內 v2.2.1 | 完成：拿掉 N 架 shortcut 後備，8 個貨位全讀 JSON pick_cells（遊戲 Sh.pick 逐件＝JSON） |
| 1d params 1.2.5 | 完成：逐位元；遊戲讀的鍵沒變 |
| 1e plank_dark | 完成：三個台面頂 mat；TA 原版在 ref/，CI json-only-diff 檢查只差這三處 |
| 2 貼片不打光 | 完成，驗收全過 |
| 3 AD 修正 | A1：名字一致、輪替正確，不用改。A7 T2 劍胚：本機每個角度都看得到，重現不了，沒改碼（見不確定 2） |

## 測試（循序、一次一支；`docs/evidence/v2-layout80c/tests.txt`）
e2e 461/461、dev01b 81/81、dev02 109/109、dev03 38/38、dev04 92/92、dev05 103/103、stage0cam 17/17、stage1b1 35/35、stage1b2 29/29、stage1b2b 33/33、v2pre 10/10、v2pre-rules 9/9、v2pre2 32/32、v2hints 52/52、v2move 70/70、v2move3 26/26、v2redoA1 31/31、v2redoA2 23/23、v2layout80 44/44、**v2layout80b 38/38（修後單跑；整套跑時第 20 條後當掉，是範圍 2 改 ShaderMaterial 後斷言讀 `material.map` 造成，已改讀法）**、**v2layout80c 43/43（新）**、v2gdtown 47/47、devart3b 25/25、devart3e 28/28、devart3l 42/42、devchild 33/33、devguideb 37/37、devguidec 30/30、devhand 42/42、devnpc 48/48、devnpcb2 38/38、devseason2 43/43、devui2c 62/62、devui2f 22/22、devdyn 59/59、devevt 21/21。`bash tools/ci/stage1-data.sh` 通過；`node --check` 343 檔 0 錯；沒有 lint／build。
**已知既有失敗（另列，沒修）**：v2move2 35/36（R1 x<8）；**fpsprobe 整套跑 10/15**（面板 4 秒內沒量到幀）——HEAD 單跑 2 次 15/15，**1de5e6b 單跑 2 次都 10/15、同 5 條**，不是本輪造成（假設：跟機器負載有關）。

## 驗收指標（範圍 2）
| 項 | 量到 | 門檻 | 過 |
|---|---|---|---|
| 白天 A7 金屬對台面 | 3.202／3.202／3.202、3.869／3.217／3.731 | ≥3.0 | 過 |
| 白天 A4 金屬／帳本對台面 | 3.766／3.674 | ≥3.0 | 過 |
| 白天 A1／A2 金屬對掛板 | 4.156／4.568 | ≥3.0 | 過 |
| 白天 A5 字對牌底 | 4.109 | ≥3.0 | 過 |
| 黃昏 19:30 營業 A5 | 3.220 | ≥3.0 | 過 |
| 色數 | A2 8→14、A1 6→14、A5 5→5、A7 2–8 | ≤定稿＋8 | 過 |
| ΔE76 p90 | 0.430–0.905 | ≤2.0 | 過 |
| 每 texel 一色 | 全部 1 色 | 1 | 過 |
| texel 比例（水平／垂直分量） | 1.000／1.001 | ±10% | 過 |
| 光源／call／貼圖（鐵鋪室內） | 2＝2／77＝77／76＝76 | +0 | 過 |
| shader program | 貼片 +1；另 +1 是欄杆陰影深度變體（見效能） | 貼片 +1 | 過（貼片本身） |

## patch 套用
decor-unlit-v1.11.diff `patch -p1` 全部成功、0 失敗：shop.js hunk 1 偏移 −1、hunk 2 偏移 +15（前面有 1b／1c 改動），sun.js 無偏移；內容沒改。

## pick_cells（JSON 對舊做法）
N1-a／b／c：舊 1 格（6,1／7,1／6,1）→ JSON (6,1)(7,1)(8,1)；N2-a／b：舊 (9,1) → JSON (9,1)(10,1)。JSON ⊇ 舊四向相鄰；N 五件＝「架格四向相鄰可走格」規則逐格相同。C1、W1-a、W2 跟 1de5e6b 相同（舊程式本來就讀 JSON）。(11,1) 木箱站不上去。門→櫃檯 7 步、路寬 ≥2。`pick_cells_compare.txt`

## 像素基準
不帶 3e（&art=3&fx=0）五個時刻 dawn／day／dusk／night／rain：**全部 0 px**。

## 效能（對 1de5e6b，SwiftShader 10:00）
主街 59 call／15,575 三角形（兩邊相同），FPS 平均 52.1／49.4／56.1 → 53.8／55.1／58.1；北坡、稅卡、採集區、兩處營地 call／三角形全同；T2 台基南緣 56→57 call、15,662→15,820（欄杆 +1 call、+158）；鐵鋪室內 77／16,843 兩邊相同，textures 76＝76，programs 52→54（貼片 ShaderMaterial +1、欄杆 castShadow 的陰影深度變體 +1；關掉欄杆陰影驗證過：鎮上 50、室內 53），FPS 單次 48.6→44.4。

## 改過的測試
- e2e-v2layout80b.js:140 C-6：N 的期望站位改成 v2.2.1 架前格（v2.2.1）
- e2e-v2layout80b.js:174–177 (3) 材質：改讀 shader discard／uniforms.map（v1.11 ShaderMaterial；判斷不變）
- e2e-v2gdtown.js:134 (3)：N 站位＝JSON 且在 walk.cells（v2.2.1）；:151 csv 表頭文字
- e2e-v2layout80.js:209、e2e-v2move.js:50：室內版本 '2.2.0'→'2.2.1'
- e2e-v2move3.js:28–34：params 改釘 17c1023 1.2.5，加一條「遊戲讀的鍵＝v1.2」（25→26）

## 截圖（docs/evidence/v2-layout80c/）
smith_day、smith_night、smith_closed（各＋_nodecor）、smith_north_day、smith_north_night（＋_nodecor）、A1_day0_smith_a1_tools_1、A1_day1_smith_a1_tools_2、a6_{C1,N1-a,N1-b,N1-c,N2-a,N2-b,W1-a,W2}_x4、a7_tables_day、a7_T1_day_x4、a7_T2_day_x4、t2_edge_{day,night}（＋_json、_diff、_x4、_diff_x4）

## 缺資料／矛盾／不確定
1. **T2 坡邊（W、N，wb_terrace）缺資料**：v2.0.5 沒有座標，沒畫。
2. **A7 T2 劍胚**本機看得到（拿掉這片畫面變 375 px；1de5e6b 也看得到）；AD 說的「沒出現」重現不了。假設（未證實）：當時有對話泡或地名牌蓋住。請給截圖的時刻／站位。
3. **「A2 2.68× 對 2.07×」**沒附量法，我量的外框、邊長、面積都對不上；斜視證明改用水平／垂直分量（1.000／1.001），斜邊 1.118×＝√1.25。
4. **C1 pick_cells**：照 v2.2.1 規則會多 (11,4)，JSON 沒列；照 JSON。
5. **E_n／E_s 柱數** JSON 沒寫，取兩端 2 柱。
6. **欄杆可讀性**：wb_fence 暗木色貼在暗紅廟牆和石台基前，一般截圖幾乎看不出來（看 t2_edge_*_diff）；要不要換色或加粗請 AD 決定，本輪沒動。
7. **欄杆陰影**多 1 個 shader program，預算只寫貼片；照 &lay=44 的 T2_edge 一樣 castShadow。
8. **plank_dark** 改的是共用的 counter_v1，&lay=44 櫃檯台面也一起變。
9. **鐵鋪室內 FPS** 單次 48.6→44.4，分不出雜訊或變慢。
10. **fpsprobe** 在 1de5e6b 也會 10/15，原因沒查清（假設：負載）。

</details>

原文 G：製作人 2026-12-03 18:5x 的範圍決定——本輪只拿到派工單轉述的範圍（第 1–6 項與「本輪明確不做」），沒有拿到逐字原文，所以沒貼（列在不確定 9）。

https://claude.ai/code/session_01LdUmBJtxBHyrRixTKtKinQ

---
_Generated by [Claude Code](https://claude.ai/code)_

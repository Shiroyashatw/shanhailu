依據（stoveC）：mumi 2026-12-03 20:43 選 C（製作人轉達）、gdtown2 與 tafix 結束留言；文末貼上原文。

> 說明字數上限：本說明只放本輪（stoveC）。tafix 那一版存在 `docs/evidence/v2-tafix/PR58-body-tafix.md`（更早的各版見其中連結）。

## 本輪範圍
鎮上 gd11 的灶台 `gd11_cookstove`、藥爐 `gd11_medstove` 改成「站上站位就能用」：不用先生火、不用帶藥爐和水囊。食材、藥材照原規則扣；柴、水不另扣；不新增也不改任何數值。野外邏輯沒有改動。美術、面板「離開・地圖」、稅卡情境（T1）、3D、版面 JSON、陰影、燈都沒碰。

## 提交（起點 f06b75e，普通 push，同一分支）
| sha | 內容 |
|---|---|
| ede6847 | 合成引擎：fac 時當作有火、有基本器具、有水（第一版讀 `facts().fac`） |
| 603248f | 入口：`SHL_SITES.atSite(id, fn, fac)`；只有灶台 `fac:'peng'`、藥爐 `fac:'yao'` 帶它 |
| 0826874 | 測試：lib-gdtown 鎮內灶台／藥爐入口帶 fac；e2e-v2gdtown2 (3) 改成跟 C 一致 |
| 42c7aac、ef957ca | 新套件 `tests/e2e-v2stoveC.js` |
| a144a24、0da2e00 | 證據 `docs/evidence/v2-stoveC/` |
| 2e33787 | 把 tafix 版 PR 說明存檔 |
| 76b01f9 | fac 改在 `craft.js` 讀 `siteHome`（`facHere`）；`game.js` 回到 f06b75e（`e2e-v2layout80c (1c)` 規定 game.js 不能動） |

程式最終只改 3 個檔：`js/craft.js`（+8/−4）、`js/sites.js`（+3/−2）、`js/stage3d_e3_camp.js`（+4/−3）。

## 1. 野外的前置條件在哪裡檢查（讀碼，行號是 f06b75e 的）
| 條件 | 位置 | 說明 |
|---|---|---|
| 器具清單、要不要火 | `js/craft.js:315 stationsHere()` 的 `f.scene==='wild'` 分支 | `item` 器具要身上有（`H.count(s.item)>0`）；營火器具（`fire:true`）一律列出；`needFire／fire` 器具要 `f.fire` 才 `ok`，否則 `why`＝「要先生起營火」等 |
| 有沒有火 | `js/game.js:2458 facts()` | `fire: !!S.fire` |
| 打不打得開 | `js/game.js:2482 openFurnace()`（`furnaceOpenable`＝`stoveInfo().ok \|\| broken`）、`js/game.js:2548 openCraft()`（`stationsHere(sk).length`） | 藥爐：身上沒藥爐顯示「煉藥要藥爐」；有藥爐沒火顯示「行腳藥爐要有燒著的營火才能用」。灶：野外一定有「營火」這件器具，所以面板打得開，但做的時候會擋 |
| 做 | `js/craft.js:507 brew()` | 要 `st.ok`；用 `leadInfo()` 檢查藥引 |
| 藥引水 | `js/craft.js:350 leadInfo()` → `js/game.js:2457 freeLead` → `js/game.js:2462 hasWater()` | 野外看地點有沒有 `water`，或身上有沒有水囊。水囊不會用完、不扣 |
| 營火距離 | 沒有 | 只看火是不是生在這個地點（`atSite` 的 `S.fireAt`） |
| 柴 | `lightFire／addWood` | 只有生火、添柴會扣柴；煮、煉不扣柴 |

鎮內的走法：點 3D 框 → `stage3d_e3_camp.js go()` 走到 JSON 互動格 → `act()` → `SHL_SITES.atSite('gd11', fn)`。這一步暫時設 `scene='wild'`、`loc='gd11'`，並記下 `siteHome`。接著呼叫 `openCraft('peng')`／`openFurnace()`。面板開著時 `back()` 不會拉回鎮上，面板裡的放料、做，走的都是上面同一條野外檢查。

## 2. 做法與理由
- `sites.js atSite(id, fn, fac)`：把 `fac` 記在 `siteHome.fac`。面板開著時它一直在；回鎮時 `siteHome=null`，它就跟著消失。
- `stage3d_e3_camp.js`：只有灶台、藥爐兩件帶 `fac`。生火、添柴、露宿、烤肉乾糧、小攤、通鋪、看稅卡、gd12 都不帶，維持現況。
- `craft.js facHere(sk)`：判斷 `H.S().siteHome.fac === sk`。
  - `stationsHere` 野外分支：`facHere` 成立時，「要火」視為有火。如果這裡一件器具都沒有（只有藥會碰到），就當作帶著表上最後一件隨身器具，也就是行腳藥爐（凡品、3 格、cap 6、變異 0.05，數值照表）。身上有更好的藥爐，就照舊用那件。
  - `leadInfo`：`facHere` 成立時，水（free 藥引）視為有。
- 野外 `siteHome` 一定是空的，所以 `fire = f.fire`、`base = null`，`leadInfo` 只多一個恆為 false 的條件。野外結果逐字相同，見驗收 1。

**為什麼選這條**：所有檢查都集中在合成引擎的 `stationsHere／leadInfo`。`openCraft／openFurnace／fill／add／brew／taste／info` 全部經過這兩處，在源頭放寬一處就全部一致。
**沒選的做法**：
- (a) 直接設 `S.fire=true`，或往行囊塞藥爐、水囊：會真的改到狀態（營火光、煙、露宿、寒意、存檔、負重），等於發明新數值。
- (b) 新增一種「設施器具」：要另訂格數、變異、費用，C 說不訂新數值。
- (c) 只放寬 `openFurnace`：面板打得開，`brew` 還是會擋。
- (d) 在 `game.js facts()` 加欄位：第一版這樣做，但 `e2e-v2layout80c (1c)` 規定 game.js 跟 1de5e6b 一行不差，所以改成在 craft.js 讀。

## 3. 鎮內實際扣了什麼、沒扣什麼
- **有扣**：食材、藥材，以及有實物的藥引（調味鹽、蜂蜜），照原規則扣。行囊增減跟「野外條件齊全的同一動作、同一種子」**完全相同**（11 動作 × 12 種子，見 `town_use.txt`）。時間、疲累照工法原值計算。
  - 例：烤需要 2 塊肉，扣肉 2、得乾糧 1。燻扣肉 3、鹽 1。金創藥水扣止血草 2、得藥 1。
- **沒扣**：柴、濕柴、水囊、藥爐、行腳鍋。`S.fire` 一直是 false，`fireUntil` 不變。煮、煉本來就不扣柴，水囊本來就不會用完，所以「原本在有設施時就不扣」，這點維持。
- **跟野外同一動作不同、在預期內的地方**：
  - 鎮內做的時候沒有營火，過時間時算露天、不算營火旁，寒意照露天累積。
  - 不會出現「營火熄了」這行日誌。
  - 藥爐的藥引預設成「水」，因為鎮內視為有水。

## 驗收
### 1. 野外不變（`e2e-v2stoveC` (1)；`wild_vs_old.txt`）
- tafix（1f004d4→f06b75e）沒動 `craft*.js`、`game.js`、`sites.js`、`stage3d_e3_camp.js`（git diff 為空）。
- 灶台／藥爐 **11 動作**（跟 gdtown2 表上的名字逐一相同）× 種子 1–12 = 132 次，都跑荒野那條。HEAD 對 **f06b75e** 與 **1f004d4**，比對日誌、`S.rng` 取值序列、**整份結束狀態**，**0 次不同**。
  - 狀態比對只拿掉 `meta.createdAt`：它是開局的牆鐘時間，同一版跑兩次也會不同。
  - 舊版是用 `git archive` 抽到暫存資料夾，配 HEAD 的 lib-gdtown 跑。
- 另外，gdtown 其他 19 個營地動作 × 12 × 荒野／鎮內共 456 次，對 f06b75e **0 次不同**。
- `wrnd`：合成擲骰用的雜湊，在 `game.js` 閉包裡，從外面掛不上。它的結果全部落在狀態裡（`crafts.*`、行囊、`stats.crafts`），整份狀態相同就涵蓋了。

### 2. 鎮內能用（`e2e-v2stoveC` (2)；`town_use.txt`、截圖）
- Node：11 個鎮內動作 × 種子 1–12，從家具入口進（atSite 帶 fac）。起始：第 1 日 18:00 晴、沒生火、沒藥爐、沒水囊，另給柴 ×3。每一次都驗：
  - 面板打開（`cook`／`furnace`）、情境是 wild／gd11、器具（營火／行腳藥爐）能用、日誌有「製成…」等。
  - 行囊增減跟野外條件齊全時相同。
  - 柴、水囊、藥爐、行腳鍋不扣；沒生火。
  - 關面板後回到灰窯街上。
- 對照：在荒野同樣沒火、沒藥爐，照舊做不了（「要先生起營火。」「煉藥要藥爐。」）。
- 實機：seed 7、drifter、10:00 晴、1280×720。起始沒火、沒藥爐、沒水囊，給肉 2、止血草 2、柴 3。從 3 格外點框，走到 (70,88)／(68,92)，面板打開並做出成品：
  - 灶台：肉 2→1，得烤肉乾糧。
  - 藥爐：止血草 2→0，得金創藥水。
  - 兩者柴都是 3→3、水囊 0、藥爐 0、沒生火，關面板後回到鎮上。
- 截圖：`docs/evidence/v2-stoveC/town_cookstove_panel.png`、`town_medstove_panel.png`（面板開著、已填料；截圖前關掉高亮、對話泡、地名牌）。

### 3. 像素基準、draw call
- 不帶 3e（`&art=3&fx=0`）灰窯鎮五個時刻（dawn／day／dusk／night／rain）對基準 tree 3c2ea2b：**0／0／0／0／0 px**。
- 主街站定、白天 10:00：**61 call**（f06b75e 61，上限 76）、15,755 三角形（不變）。

## 測試（循序、一次一支；HEAD 76b01f9；中途容器重啟，從 v2layout80b 起照順序續跑）
| suite | 結果 |
|---|---|
| e2e | 461/461 |
| dev01b | 81/81 |
| dev02 | 109/109 |
| dev03 | 38/38 |
| dev04 | 92/92 |
| dev05 | 103/103 |
| fpsprobe | 15/15 |
| stage0cam | 17/17 |
| stage1b1 | 35/35 |
| stage1b2 | 29/29 |
| stage1b2b | 33/33 |
| v2pre | 10/10 |
| v2pre-rules | 9/9 |
| v2pre2 | 32/32 |
| v2hints | 52/52 |
| v2move | 70/70 |
| v2move2 | **36/36**（已知的 R1 x<8 這次沒出現） |
| v2move3 | 26/26 |
| v2redoA1 | 31/31 |
| v2redoA2 | 23/23 |
| v2layout80 | **44/44**（已知的 (E) 這次沒出現） |
| v2layout80b | 38/38 |
| v2layout80c | 43/43 |
| v2gdtown | 47/47 |
| v2gdtown2 | 61/61 |
| v2tafix | 25/26（見下） |
| **v2stoveC（新）** | 23/23 |
| devart3b | 24/25（已知） |
| devart3e | 28/28 |
| devart3l | 42/42 |
| devchild | 33/33 |
| devguideb | 37/37 |
| devguidec | 30/30 |
| devhand | 42/42 |
| devnpc | 48/48 |
| devnpcb2 | 38/38 |
| devseason2 | 43/43 |
| devui2c | 62/62 |
| devui2f | 22/22 |
| devdyn | 59/59 |
| devevt | 21/21 |
| `bash tools/ci/stage1-data.sh` | 通過 |
| `node --check`（js／tests／tools） | 348 檔 0 錯（tafix 347＋本輪 1 支） |
| lint／build | 沒有 |

**已知、不穩定的失敗（另列，沒修）**：
- devart3b「20 人時區內走動」幀時間：24/25（最長 133ms），跟 tafix 相同。
- v2move2 R1、v2layout80 (E)：這次整套都過，數字照實寫。
- **v2tafix (3b)**：80×96 鐵鋪 HEAD 自己拍兩次差 2790 px（人物區 bbox [751,26,958,275]，碰到櫃檯框）。HEAD 對 1f004d4 每次都是 0 px。
  - 同一個 HEAD 單跑 3 次：25/26、25/26、**26/26**。
  - 用 f06b75e 的 js 跑 1 次：26/26。
  - 本輪只改合成器具判斷，不碰鐵鋪畫面，判定是 tafix 說過的同一個不穩定（295bb8c）。**根因未證實。**
- 第一次整套（a144a24）另有 3 項不是程式問題，已處理：
  - v2layout80c (1c)：當時改了 game.js，已改回（76b01f9）。
  - v2move3、v2tafix：雲端沒有 TA 分支 37e6c3e，fetch 後正常。
  - v2pre-rules：我跑錯檔名。

## 改過的測試（逐行）
- `tests/lib-gdtown.js:43` runOne 鎮內：`SX.atSite(act.site, fn)` → `SX.atSite(act.site, fn, act.fac)`。原因：鎮內要走跟家具框同一個入口（帶 fac）。
- `tests/lib-gdtown.js:87,92–105` acts2：
  - 每項加上 `fac`（cookstove→`peng`、medstove→`yao`）。
  - 4 項標 `c: true`：沒火的灶、沒藥爐、藥爐沒火、藥爐「拿回／清空／嚐」。最後一項是因為鎮內藥引預設成水。
  - 「medstove 打開（身上沒藥爐）」加 `after: close`。荒野沒開成，所以這行是空動作（已證實荒野結果對 f06b75e／1f004d4 相同）；鎮內開了，要關掉才會回鎮。
  - 動作、步驟、起始都沒改。
- `tests/e2e-v2gdtown2.js:74–78`：舊斷言是「11 項都是：種子 1–12 荒野＝鎮內」。新斷言：
  - `c: true` 的 4 項改成「stoveC 後鎮內跟野外不同（鎮內能用）、鎮內入口成功、關面板回灰窯街上」。
  - 另 7 項照舊要求荒野＝鎮內。
  - 原因：C 規定「站上就能用」，鎮內本來就要跟野外不同。野外那一側沒有放寬，逐項跟舊版比對在 v2stoveC (1)。
- `tests/e2e-v2gdtown2.js:82–84`：舊斷言「全部 360 次只有排除欄位有差」，新斷言「C 不影響的 312 次（扣掉 4 項 × 12）只有排除欄位有差」。原因同上。
- 野外相關斷言一律沒有放寬。

## 證據
`docs/evidence/v2-stoveC/`：
- README.md（前置條件位置、做法、扣項）
- tests.txt、perf.txt、baseline.txt
- wild_vs_old.txt（野外對 f06b75e／1f004d4）
- town_use.txt（鎮內扣項前後對照，含種子與起始狀態）
- v2stoveC_out.txt、stoveC_out.json
- 截圖：town_cookstove_panel.png、town_medstove_panel.png

## 缺資料／矛盾／不確定（沒自行決定）
1. **鎮內藥爐炸爐時壞的是誰**：身上沒藥爐時，鎮內藥爐借用行腳藥爐那一列。炸爐記號會記在 `item:stove`，也就是玩家「行腳藥爐」那把鑰匙。結果是 gd11 藥爐顯示要修，玩家之後買的行腳藥爐也算壞的（要到藥鋪修，費用 repairPack）。這是重用既有器具、不訂新數值的直接結果。要不要讓設施有自己的壞／修，請製作人決定。
2. **鎮內烹煮不算營火旁**：做菜、煉藥過時間時寒意照露天累積，野外有火時算營火旁。C 只要求不扣柴水，這裡照實寫。
3. **面板圖案**：面板畫面一律畫火（灶・營火、藥爐下方有火），跟有沒有生火無關。這是既有 UI，本輪不碰美術。面板標題鎮內顯示「灶・營火」「藥爐・行腳藥爐」。
4. **關面板後主角格**：在 v2stoveC 的實機流程（點框→填料→做→關）裡，關面板後主角停在稅卡站位 (72,84)，沒有放回互動格。f06b75e 的程式跑同一流程（有火）也一樣，所以不是本輪造成的。e2e-v2gdtown2 (3) 自己的流程照舊斷言「放回互動格」並通過。差在哪裡沒查清，沒修，v2stoveC 只印 INFO。
5. **v2tafix (3b) 不穩定**：見上，根因未證實。
6. 分支：照派工單推到 `feat/v2-move-2026-12-02`，沒開新分支。PR 維持 draft。

---

# 原文

======= 原文 1：mumi 20:43 選 C（製作人轉達；派工者轉述，與上面範圍段落相同）=======
鎮上 gd11 的灶台 gd11_cookstove 與藥爐 gd11_medstove 改成「站上站位就能用」：
- 灶台不用先在營地生火。
- 藥爐不用身上帶藥爐與水囊。
- 食材、藥材照原規則扣；柴與水的消耗不重算（不新增、不改任何數值）。
- 只影響鎮內這兩件家具的入口（gdtown/gdtown2 的 SHL_SITES.atSite 鎮內路徑）；野外邏輯完全不變。做法取最簡單、改動最少的，先查清楚野外烹食／藥爐的前置條件在哪裡檢查。

驗收：
1. 野外：同樣 11 個動作 × 種子 1–12，結果、log、RNG 序列與 1f004d4 完全一樣（對照 v2gdtown2 的表）。
2. 鎮內：沒生火、沒帶藥爐和水囊，灶台和藥爐都能用；測試斷言＋每個各一張實機截圖；並證明食材／藥材有扣、柴水不額外扣。
3. 不帶 3e 像素基準 0 px；主街 call ≤76（應為 61）。
4. 既有套件全跑（已知：v2move2 R1 x<8 35/36、devart3b 幀時間 24/25、v2layout80 (E) 整套偶發 43/44，列出即可不修）、stage1-data.sh、node --check。新套件 v2stoveC。證據 docs/evidence/v2-stoveC/。
不做：美術、面板「離開・地圖」與稅卡情境（放 T1）、任何數值。

======= 原文 2：gdtown2 結束留言中與灶台／藥爐前置條件有關的摘錄（HEAD 1f004d4）=======
（派工單貼了三份相同的「矛盾／不確定」段落；這裡貼最後、最完整的那份，前兩份是它的前 6／7 條）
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

======= 原文 3：tafix 結束留言 =======
全文就是本 PR 的留言 issuecomment-7379592749（「Grok 請求：shanhailu-v2-tafix 結束」，HEAD f06b75e），逐字未改；為免重複不在此重貼。


---
_Generated by [Claude Code](https://claude.ai/code)_

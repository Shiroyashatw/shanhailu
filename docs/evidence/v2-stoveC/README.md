# stoveC 證據（PR #58；mumi 2026-12-03 20:43 選 C，製作人轉達）

鎮上 gd11 的灶台 `gd11_cookstove`、藥爐 `gd11_medstove` 改成「站上站位就能用」。起點 HEAD f06b75e（tafix 結束）。

## 1. 野外的前置條件在哪裡檢查（讀碼結果）

| 條件 | 檔、行（f06b75e） | 說明 |
|---|---|---|
| 器具清單 | `js/craft.js:315–332 stationsHere()` | 野外（`f.scene==='wild'`）：表上 `item` 器具要身上有（`H.count(s.item)>0`），`fire` 器具（營火）一律列出；`needFire／fire` 的器具要 `f.fire` 才 `ok`，不然 `why`＝「要先生起營火」等 |
| 有沒有火 | `js/game.js:2458 facts()` | `fire: !!S.fire`（營火有沒有燒著） |
| 打不打得開 | `js/game.js:2482 openFurnace()`（`furnaceOpenable()`＝`stoveInfo().ok \|\| broken`）、`js/game.js:2548 openCraft()`（`CR.stationsHere(sk).length`） | 藥爐：身上沒藥爐＝「煉藥要藥爐」；有藥爐沒火＝「行腳藥爐要有燒著的營火才能用」。灶：野外永遠有「營火」這件器具，面板開得了，但做的時候 `brew()` 看 `st.ok`（沒火做不了） |
| 做 | `js/craft.js:507 brew()` | `st.ok` 才做；`leadInfo()` 檢查藥引 |
| 藥引水 | `js/craft.js:350 leadInfo()` → `js/game.js:2457 freeLead` → `js/game.js:2462 hasWater()` | 野外：地點有 `water` 或身上有水囊（水囊不會用完，不扣） |
| 營火距離 | 無 | 營火只認「火在不在這個地點」：`js/sites.js atSite` 的 `S.fireAt` |
| 柴 | `js/game.js lightFire／addWood` | 只有生火、添柴扣柴；煉／煮不扣柴（火的剩餘時間 `fireUntil` 自己流逝） |

鎮內路徑：鎮上點 3D 框 → `js/stage3d_e3_camp.js go()` 走到 JSON 互動格 → `act()` → `SHL_SITES.atSite('gd11', fn)`（`js/sites.js`）：暫時把 `S.scene='wild'`、`S.loc='gd11'`、記 `S.siteHome`，跑 `openCraft('peng')`／`openFurnace()`；面板開著時 `back()` 不拉回，面板裡的放料、做都走上面那條野外檢查；關面板才回鎮。

## 2. 做法（改了哪幾行）

- `js/sites.js atSite(id, fn, fac)`：多一個參數，記在 `siteHome.fac`（面板開著時一直在；回鎮 `siteHome=null` 就沒了）。
- `js/stage3d_e3_camp.js`：只有灶台 `fac:'peng'`、藥爐 `fac:'yao'` 兩件帶它。其他營地件、小攤、通鋪、看稅卡不帶。
- `js/game.js` 沒改（第一版曾在 `facts()` 加 `fac`，但 `e2e-v2layout80c (1c)` 釘住 game.js 一行不准動，改成在 `js/craft.js` 用既有的 `H.S()` 讀 `siteHome.fac`）。
- `js/craft.js facHere(sk)`（新一行）：`H.S().siteHome.fac === sk`。
- `js/craft.js stationsHere()` 野外分支：`facHere(sk)` 時，「要火」當作有火；這裡一件器具都沒有（只會是藥爐）時，當作帶著表上最後一件隨身器具（藥＝行腳藥爐，凡品・3 格・cap 6・變異 0.05，數值照表，不另訂）。身上帶了更好的藥爐就照舊用那件。
- `js/craft.js leadInfo()`：`facHere(sk)` 時水（`free` 藥引）當作有。
- 野外 `siteHome` 永遠是空的（`facHere` 為 false）：`fire = f.fire || false`、`base = null`、`leadInfo` 多一個 false 的 or —— 野外結果逐字相同（見 3）。

為什麼選這條：檢查都集中在合成引擎的 `stationsHere／leadInfo`，`openCraft／openFurnace／brew／fill／add／taste` 全部經過這兩處，在源頭放寬一處就全部一致，不用在每個動作上改；野外分支的檢查、消耗、產出、訊息都沒動。
沒選的：(a) 改 `S.fire=true`／塞一個藥爐、水囊進行囊——會真的動到狀態（營火的光、煙、露宿、寒意、存檔、行囊重量），等於發明新的數值；(b) 新增一種「設施」器具（像客棧的灶）——要訂格數、變異、費用等新數值，C 說不訂；(c) 只在 `openFurnace` 放寬——打得開但 `brew` 還是會擋。

## 3. 鎮內實際扣了什麼、沒扣什麼

- 扣：食材、藥材、有東西的藥引（調味鹽、蜂蜜）照原規則扣，跟野外條件齊全時同一動作同一種子的行囊增減**完全一樣**（`town_use.txt` 每一列的兩欄）。時間、疲累照工法的原值過。
- 不扣：柴（煉／煮本來就不扣柴；鎮內沒生火，所以也沒有火在燒）、水囊（本來就不會用完；鎮內也不需要帶）、藥爐、行腳鍋。`S.fire` 一直是 false、`fireUntil` 不變。
- 跟野外同一動作不同的地方（預期）：野外那條有生火才做得了；鎮內做的時候沒有營火，所以過時間時算「露天」不算「營火旁」（寒意照露天累積），也沒有「營火熄了」那行日誌。藥爐的藥引預設會是「水」（鎮內當作有水）。

## 4. 檔案

- `wild_vs_old.txt`：荒野 11 動作 × 種子 1–12，HEAD 對 f06b75e、1f004d4（日誌、S.rng 取值序列、整份結束狀態；只拿掉 `meta.createdAt` 牆鐘）；另 gdtown 19 動作荒野／鎮內對 f06b75e。全部相同。
- `town_use.txt`：鎮內 11 動作 × 種子 1–12 的面板狀態、行囊增減（鎮內／野外）、S.fire 前後、日誌。起始：第 1 日 18:00 晴、drifter 開局行囊（金創藥 2、乾糧 2），另給柴 ×3 與該列材料；沒生火、沒藥爐、沒水囊（最後一列另給行腳藥爐）。
- `town_cookstove_panel.png`、`town_medstove_panel.png`：實機（seed 7、drifter、10:00 晴、1280×720）點框走到站位、沒火沒攜帶，面板開著且已填料；截圖前關掉互動高亮、對話泡、地名牌。
- `baseline.txt`：不帶 3e 五個時刻 0 px。
- `perf.txt`：主街 draw call。
- `stoveC_out.json`：套件的原始輸出。
- `tests.txt`：全部套件循序結果。

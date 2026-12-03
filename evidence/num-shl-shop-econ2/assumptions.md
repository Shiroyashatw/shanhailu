# num-shl-shop-econ2：假設、harness 覆寫、與「改 js/ 之後」可能的差異

依據：本任務 prompt（num-shl-shop-econ2）；mumi 13:03 前已定（幕僚長轉述）：**Q6＝A、Q-ARB＝A、Q-STEAL＝C**；#60（num-shl-shop-econ，分支 `numbers/num-shl-shop-econ` HEAD `da3d59b`）。
遊戲程式：`origin/main` HEAD **`6b3a9a6`**（本任務開始時抓取；與 #60 當時相同，**main 沒有前進**，js/ 無差異）。

## 0. 共通

| # | 項目 | 做法 |
|---|---|---|
| B0.1 | 不改遊戲檔 | `js/`、`index.html`、`tools/` 一字未改。覆寫全在 `scripts/patch.js`：掛 Node 的 `Module._extensions['.js']`，只在載入 `js/game.js`、`js/black.js` 時把**記憶體裡的原始碼字串**替換後再編譯。每條替換都檢查「恰好命中 1 次」，否則丟例外（main 若改到那幾行，腳本會直接停，不會默默不套）。 |
| B0.2 | 開關 | 環境變數 `SHL_PATCH`：預設 `q6,stealC`；`none`＝main 原樣（用來重現 #60 的改前數字）。各輸出檔都記下當時的 patch 狀態（`arb_result_*.json`、`econ_result.json` 的 `patch` 欄、steal 檔名的規則名）。 |
| B0.3 | 其他沿用 #60 | 載入清單、種子、掃描矩陣、偷貨的時間／挑選／篩選／盤查處理、經濟驅動與採集建模，全部照 #60（`evidence/shop-econ-assumptions.md` 的 A0–A3 各條）。腳本是 #60 `sim/shop-econ/*.js` 的複本，只改輸出路徑、加開關、多記第 1 天成本。 |

## 1. harness 覆寫內容

### 1.1 Q6（裝備 sellPrice 也套 resaleCap）

`patch.js` 對 `js/game.js` 做三處替換：

1. **restockShops**（main `game.js:519` 那行之後）：另記 `S.listedEq[店]`＝當天上架的裝備列（`row.it` 深拷貝、`price`、`rep`）。**不放進 `S.listed`**（理由見 2.2）。
2. **sellPrice 裝備路徑**（main `game.js:1452`）：原本直接 `return Math.max(1, floor(eqValue×0.6×bonus×m×route))`；改成先算 `ve`，在店裡（`inShop`）再 `ve＝min(ve, resaleCap(it))`，最後 `Math.max(1, ve)`——與非裝備路徑的順序相同。
3. **resaleCap**（main `game.js:1470`）：拿掉 `it.k === 'eq'` 的 `return null`；裝備另走一支：候選列＝目前貨架上的裝備列 ＋ `S.listedEq[S.townTab]`；**身分比對＝`row.it.eq.base === it.eq.base`（同一種具體品名），且架上那件的品級倍率 ≥ 賣的這件**（照非裝備「架上品級 ≥ 賣的品級才受限」同一條）；cap＝`floor(buyPrice(row) × 0.8)`，取最小。
- 跨店不套：`resaleCap` 只看 `S.townTab`（目前這家店）的貨架與 listed，跟非裝備相同。
- 抽驗：b＝1.0／1.4（常人、無通緝、聲望 0／10）共 116 組用遊戲內 `selectShop→buy→sell` 實跑，與公式值 0 組不一致——裝備買下後那一列會被 `rows.splice` 移除，實跑仍被 cap 住，表示 `listedEq` 這條有作用。

### 1.2 Q-STEAL C（未被發現不扣善惡）

`patch.js` 對 `js/black.js` 做兩處替換：把 main `black.js:345` 的 `L.act('steal', { jur: 'none', bld })` 從 det 判定**之前**移到 `if (det) {` 區塊的第一行（參數不變）。
- 沒動：`stealP`、`pDetect`、`STEAL_OK_MULT`、`P_DETECT.lo`、`openCheck`、`TM.emit('black.steal')`、`stealAfter`、`npcb.js` 的告發流程。crime-formula 沒有寫進模擬。
- 其餘定版規則照 #60 `new`：不限每店每日次數（每次下手前刪 `X().stole[店]`）、`maxPrice` 100、被發現（含偷失敗）該店收架到當日 00:00（模擬守規則）、加派事件照記但 `D.DARK.WATCH＝0`。

## 2. harness 覆寫 vs 工程師依同樣規則改 js/ 之後：可能的差異

### 2.1 裝備身分怎麼對上貨架列
- 本次用 `eq.base`（例 `bag_trade`）＋品級比對。庫存裝備 `k` 都是 `'eq'`，所以不能照非裝備用 `k`；若工程師改用 `itemName()`（具體品名字串）比對，**落款（`SHL_FAME.sign`）或詞綴改名**的裝備可能對不上 → 不被 cap。若改用「同一件」（uid）比對，玩家自己帶來的同款裝備就不受限（比本次寬）；本次的 base 比對會讓**玩家自備、未上架過的同款裝備**也在這家店被 cap 到 0.8×架價（與非裝備「同 k 就受限」一致，但對裝備是否合理請設計端確認，見 issue）。
- 品級：本次以 `eq.rarity` 的 `RARITY.mult` 比；未鑑定（`unid`）裝備沒有特別處理（灰窯貨架沒有未鑑定貨；撿骨師賭貨若在別鎮會有差）。
- 本次不比詞綴、耐久、落款；同 base 同品級但身價不同（落款倍率）的，cap 只看架上那列的買價。

### 2.2 listed／當日賣光
- main 的 `S.listed` 只記非裝備（`filter(r => r.it.k !== 'eq')`）。本次另開 `S.listedEq`，**沒有改 `S.listed`**，因為 `route_forge.js:222、250` 會把 `S.listed` 併進貨架列再讀 `r.it.k`；若工程師直接把裝備塞進 `S.listed`，這兩處會多看到 `k==='eq'` 的列（目前用 `T.mats[r.it.k]` 篩，可能無害，但要測）。
- 裝備列 stock 恆 1，買下後整列被 `splice`；沒有 listed 就能「買最後一件立刻原價賣回」。本次實跑抽驗已確認 listedEq 有擋住。
- 本次 listedEq 存在存檔狀態 `S` 裡；舊存檔沒有這個欄位時 cap 只看現貨架（當日賣光的那件不受限，直到下次補貨）。工程師版要決定讀檔時是否補。
- 季節貨、`DYN.afterRestock` 少上架、行會加貨：listedEq 與 S.listed 同一時點記，所以與非裝備行為一致。

### 2.3 `L.act('steal')` 的呼叫時機與副作用
- main：每次下手都在 **det 判定之前** 呼叫 `act('steal', { jur: 'none' })`。這次覆寫改成只有 det 才呼叫，並放在 det 判定**之後**。
- `act('steal')` 的全部副作用（`js/law.js:76–117`）——在 C 之下，**未被發現時以下全部一併拿掉**，被發現時照舊：
  1. 善惡 ΔK＝−2（`DEEDS.steal` evil base 2；店內在場 seen＝1，`UNSEEN` 0.5 不會用到）；`dayReset`；`karma.log` 一筆＋遊戲日誌一行「扒竊」。
  2. `crime('steal')`：因為 `jur:'none'`，**一進去就 return dw 0**——現行本來就不經這裡加通緝（通緝走 openCheck），C 不影響。
  3. `TM.emit('law.deed', {id:'steal', seen:true, bld})` 的聽眾：
     - `favor.js`：地方好感 **−5／次**（`favor_data.js:19`）。main 每偷一次灰窯好感 −5，C 之後只有被發現才扣 → 好感掉得慢 → `LAW.priceMult` 的好感加價、`informerMult`（灰窯眼線）、恩人掩護 `cover` 都跟著變。**這會間接影響偵測與買價**：`cover`（`favor_data.js:31` 只有 grace ×0.5，偷貨情境到不了）對 pDetect 影響有限；但好感掉到冷淡／仇視時，有通緝進鎮會被地方告發（`favor.js:175–` `entered`，冷淡 10%／仇視 30%，不加 W），灰窯眼線倍率 `INFORMER_MULT` 冷淡 ×1.5。註：#60 的偷貨腳本每次進店前把 `S.event` 清成 null（本次沿用），進鎮時若跳出這種地方告發盤查，會被清掉而不計成本——這點兩組（new／newC）一樣，但 newC 好感掉得慢，觸發本來就少。工程師若只是「把善惡那一行拿掉、law.deed 照發」，好感照扣，結果會跟本次不同。
     - `evil.js`：誓約 `oath.do.steal` 計數、`deedRefs` 世界計數、`POWER_DEED`／`LEAK_DEED`（若 steal 有設）、`scan()`。C 之後未被發現的偷竊**不再算進黑道誓約／勢力**。這是否為設計本意需確認。
     - `fame.js`、`evil_hs.js`、`evil_qq.js` 對 `steal` 沒有分支（只看別的 id），不受影響。
- RNG：`act('steal')` 在店內不擲骰（`rollPresent` p＝1 直接回真；crime 早退），但聽眾可能擲世界骰（`K.wrnd`）。把 act 移到 det 之後，**`K.rnd()` 的 det 骰序列不變**；世界骰的序列會因少發很多 law.deed 而不同。工程師如果把 act 放在 det 區塊的別的位置（例如 openCheck 之後），同種子結果會再不同，但期望值應一致。

### 2.4 告發路徑會不會重複或不扣
- 告發（`npcb.js:314–322`）：仇家在你**有通緝**時、你走進他店，叫來一次盤查（罪名空、ΔW 0）。它不呼叫 `act('steal')`，所以 C 之後**告發本身不扣善惡**（與 main 相同），本次也沒有在告發時多扣。
- 被發現當下：`act('steal')`（−2）＋ `openCheck`（盤查，賄賂或認罪加 W）。之後若同一位店主再告發，只有盤查、沒有第二次 −2 → **不重複**。
- 「沒被發現但之後被告發」：不可能發生——店主記仇的前提就是 `det`（`npcb.js:166`），所以 C 不會產生「偷了沒扣、告發也沒扣」的漏洞；也不會產生「被發現扣一次、告發再扣一次」的重複。
- 若工程師另外在告發時補扣善惡（prompt 明說不要），結果會比本次低。

### 2.5 Q-STEAL C 與 #60 診斷組 newPin 的差別
- **C（本次主跑 newC）**：只有「未被發現」的偷竊不扣善惡；被發現的照扣 −2，**通緝 W 照加**（盤查認罪／賄賂失敗）、**好感照扣**、**仇家記仇與告發照舊**。高手、神偷一天被發現約 1 次，善惡仍會往下掉（只是掉得慢），通緝仍會累積。
- **newPin（#60 診斷組）**：每天早上把善惡**與**王法通緝都歸 0（等於「善惡、通緝兩種後果都不存在」，連被發現的那部分也抹掉），且好感照 main 每次 −5。
- 因此 newC 的日淨預期介於 #60 `new`（全部照扣）與 `newPin`（全部抹掉）之間；**對不上 32.2／22.8 是預期內**。

## 3. 各項的建模選擇

| # | 項目 | 做法 |
|---|---|---|
| B1 | 同店／跨店套利 | 與 #60 完全同一支掃描（80 情境 × 灰窯 5 棟有貨架的店 × 每列，第 1 天正午、種子 1129、確定性）。改前用 `SHL_PATCH=none` 重跑（不是引用），改後用預設 patch。 |
| B2 | 跨店分類 | 「裝備」＝`k==='eq'`；其餘（生鐵、河魚、解毒丸、金創藥水、止血草、鐵鏟）列「非裝備」。注意鐵鏟是 `k` 非 eq 的工具，不是材料；prompt 說「材料差價當甜頭」，本次照實列出、不收。 |
| B3 | 跑商一趟 | 過關格＝`arb_scenarios` 裡 b＝1.0、聲望 0、常人、無通緝的 `tripQfree`（違禁品限 `Q_FREE`＝16 件）。327（`tripMax` 全表最高）、242（`tripQfree` 全表最高）只報。不算行囊、重量、路程、稅卡抽查（同 #60 A1.8）。 |
| B4 | 偷貨 tou 對照 | tou 0→p 0.30＝新手；tou 25→p 0.45（介於新手 0.30 與熟手 0.48，**對不上任何一檔**）；tou 80→p 0.78＝高手；tou 92→p 0.85＝神偷（只為對帳）。「中等」在 repo 裡找不到 p 值（SHOP-PRICES-draft.md 不在 repo），**無法對上**，列入 issue。 |
| B5 | 偷貨主值 | 主表用「最貴優先 exp × 門檻篩選 thr」（與 #60 主表相同）；其他 3 種組合在 `steal_summary.csv`。日偵測成本＝實付賄賂＋王法 W 增量（1 W＝1 兩，同 #60 A3.9）。第 1 天日淨＝第 1 天收贓值 − 第 1 天（賄賂＋W 增量）。兇名比例＝30 天末 `karma.tier==='xiong'` 的種子數 ÷ 200。 |
| B6 | 偷貨重現組 | 另以 `SHL_PATCH=none` 重跑 #60 `new`（同種子），確認腳本複本與 #60 數字一致，再與 newC 比。 |
| B7 | 30 日經濟 | `tools/audit_agent.js` 四策略 × `tools/audit_lib.js seeds(200)` × 61 天；採集 +12／日（止血草 3×2、粗鐵 5（鐵鋪）、樹皮 1），與 #60 A2.4 相同。驅動不偷、不賣裝備（`sellAll` 只賣藥草與雜貨），所以 Q6／Q-STEAL C 理論上不影響本項；照跑以確認。不用 28.2±20% 判定。 |

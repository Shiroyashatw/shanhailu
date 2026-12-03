# num-shl-steal-decay：假設、harness 覆寫、與「改 js/ 之後」可能的差異

依據：本任務 prompt（num-shl-steal-decay）；mumi 13:40 的四個決定（幕僚長轉述）：Q6／Q6b、Q-ARB2 A、Q-STEAL C 細節、Q-STEAL2 B。前情 #62（econ2，分支 `numbers/num-shl-shop-econ2` @ `82cecad`）、#61（`numbers/num-shl-econ-anchor` @ `e3f5ca6`）、#60。
遊戲程式：`origin/main` HEAD **`6b3a9a6`**（本任務開始時 `git fetch` 取得；與 #60、#61、#62 相同，main 沒有前進）。
分支：`numbers/num-shl-steal-decay`，從 `numbers/num-shl-shop-econ2` @ `82cecad` 開。只新增 `evidence/num-shl-steal-decay/`；`js/`、`tools/`、`index.html` 一字未改。

## 0. 共通

| # | 項目 | 做法 |
|---|---|---|
| A0.1 | 不改遊戲檔 | 沿用 econ2 的 `scripts/patch.js` 方式：掛 Node 的 `Module._extensions['.js']`，載入 `js/game.js`、`js/black.js`、`js/law.js` 時在記憶體裡替換原始碼字串再編譯。每條替換都必須恰好命中 1 次，否則丟例外。 |
| A0.2 | 開關 | `SHL_PATCH`（預設 `q6,stealC2`；`none`＝main 原樣；`stealC`＝econ2 版，只作對照）；`SHL_DECAY`＝消退 k（不設＝main 公式）。每個輸出檔記下 patch 與 k。 |
| A0.3 | 種子 | 偷貨：`lib.js seeds(200, 6505)`（同 econ2／#60）；經濟：`tools/audit_lib.js seeds(200)`（同 #60／#61／econ2）；套利：遊戲種子 1129、第 1 天正午（確定性）。 |

## 1. Q6／Q6b：裝備賣回套 resaleCap（與 econ2 相同的三處替換）

- `restockShops` 另記 `S.listedEq[店]`；`sellPrice` 裝備路徑在店裡取 `min(原值, resaleCap)`；`resaleCap` 裝備分支：同 `eq.base` 且架上那件品級倍率 ≥ 賣的這件 → `floor(buyPrice(row) × 0.8)`。
- **Q6b（玩家自帶的同款同品級也受限）**：比對只看 base 與品級，不看是不是同一件（uid），所以自帶的同款同品級裝備在有上架（或今天上架過）那款的店裡同樣被 cap。這正是 econ2 的做法，本次沒改。
- 改 js/ 時可能的差異：見 econ2 `assumptions.md` §2.1–2.2（itemName 比對、listedEq 存檔、route_forge 讀 S.listed）。

## 2. Q-STEAL C 細節：怎麼拆、命中哪幾行

main `js/black.js` 的 `steal()`：

```
345    L.act('steal', { jur: 'none', bld: bid || undefined });        ← 善惡 + law.deed，det 骰之前
346    const det = !ok || K.rnd() < L.pDetect(...) * (drugged ? ... : 1);
347    if (det) {
348      if (drugged) { L.act('drug_spiked' ...
```

`L.act('steal')`（`js/law.js:76–117`）做的事：
1. `dayReset`、善惡 ΔK＝−2（`law_data.js:123` steal evil base 2；店內 `rollPresent` p＝1 不擲骰）、`karma.log` 與日誌一行「扒竊」。
2. `crime('steal', {jur:'none'})`：一進去就 return dw 0（通緝本來就不在這裡加，走 openCheck）。
3. `TM.emit('law.deed', {id:'steal', seen:true, dk:-2, loc, bld})`，聽眾：
   - `favor.js:102–`：`if (!e.seen) return`；seen 時地方好感 −5（`favor_data.js` DEED.steal）。
   - `evil.js:331–337`：**不看 seen**。誓約 `oath.do[id]` 計數、`deedRefs()[id]` 世界計數（`S.evil.deeds`）、`POWER_DEED`、`LEAK_DEED`、`scan()`。
   - `npcb3.js:209–214`：`e.seen && cls==='evil'` 才記職位的 `pl.evil`；`npcb.js:182`、`fame.js:145`、`evil_hs.js:67`、`evil_qq.js:370`、`evil_jy.js:130`：對 steal 沒有分支。`guide.js:100`、`guide_now.js:218`：門路計數（不看 seen；偷貨模擬不載 guide*）。

**拆法（`patch.js` 的 `stealC2`，兩處替換）**：
- 刪掉 345 行的 `L.act('steal', …)`。
- 在 347 行 `if (det) {` 之前插入兩行：
  - `if (det) L.act('steal', { jur: 'none', bld });` ← 被發現（含偷失敗）＝照現行碼整支呼叫（善惡 −2、好感 −5、誓約／世界計數、盤查照舊）。
  - `else TM.emit('law.deed', { id: 'steal', seen: false, dk: 0, loc: s.loc, bld, road: null, victim: null });` ← 沒被發現：**不呼叫 act**（善惡、karma.log 不動），只發 law.deed 且 `seen:false` → `favor.js` 自己的 `!e.seen` 早退（好感不扣），`evil.js` 照算誓約與世界計數，`npcb3.js` 不記惡事。
- 告發（`npcb.js:314–322`）與被發現後的 openCheck 一字未動。
- det 骰仍在 act 之前擲（與 econ2 相同）；act 在店內不擲 `K.rnd`，所以 det 骰序列與 main 相同。
- **實測驗證**（`scripts/verify_c2.js`，20 種子 × 第 1 天、tou 92）：

| patch | 未被發現：次數／ΔK／Δ好感／law.deed | 被發現：次數／ΔK／Δ好感／law.deed |
|---|---|---|
| main（`q6`） | 260／全部 −2／229 次 −5（31 次 0＝好感已到底）／seen ×260 | 124／−2／−5（11 次 0）／seen ×124 |
| econ2 `stealC` | 297／0／0／**沒有事件** | 141／−2／−5／seen ×141 |
| 本次 `stealC2` | 297／0／0／**seen:false ×297** | 141／−2／−5／seen ×141 |

**重要發現（矛盾清單第 1 條）**：main `6b3a9a6` 的資料裡，`evil_data.js` 沒有任何誓約的 `do` 含 `steal`、沒有任何門路 `contact.any[].deed === 'steal'`、`POWER_DEED`／`LEAK_DEED` 也沒有 steal。所以「誓約／世界計數照算」在現行資料下**沒有任何數字上的效果**：`stealC2` 與 econ2 的 `stealC` 在 200 種子的偷貨模擬裡，差別只在多發了 seen:false 的事件（`S.evil.deeds.steal` 不會增加，因為 `deedRefs` 沒有 steal）。拆法已就位，等資料加上 steal 的誓約或門路才會有作用。

改 js/ 時可能的差異：
- 若工程師在 act 裡加旗標（例如 `ctx.unseenNoK`）而不是另發事件，`seen` 欄位的值可能是 true（店內在場）→ favor 照扣，與本次不同；請照「好感只看 seen」或另加旗標排除 favor。
- 若用 `seen:false` 發事件（同本次），`guide.js` 門路計數、未來任何「只看 id 不看 seen」的聽眾都會算到未被發現的偷竊。

## 3. Q-STEAL2 B：通緝消退

### 3.1 現行碼（`js/law.js`、`js/law_data.js`）
- **累積**：`addW(jur, cid, ctx)`（`law.js:281–300`）把 `chargeDW` 加到 `S.wanted[jur].w`，非重罪上限 `W_MAX_LIGHT` 79，重罪 `W_MAX` 100。偷竊 steal 王法 +6；盤查賄賂失敗多一筆 obstruct；告發（仇家）開盤查但罪名空、ΔW 0。
- **分檔**：`W_TIERS [1, 20, 50, 80]`＝嫌疑 1／通緝 2／重犯 3／死罪 4（第 4 檔要 felony）。`stepTier`（`law.js:302–318`）：升檔首次立即、之後每升一檔間隔 ≥ 720 分鐘；**降檔立即**。檔 ≥3：所有店（天星、藥鋪、鐵鋪）拒進（`refuse`，`law.js:185`）；檔 2：客棧拒住；檔 ≥1：仇家告發。
- **已有消退**：`daily(wd)`（`law.js:343–352`，每個 wday 的 `time.phase → dawn`，即 04:00）對王法、軍規各扣 `decayOf(jur, inside)`＝`DECAY.a − DECAY.k × Gmax`＝`2.5 − 0.5 × Gmax`，**人在該管轄內時減半**。王法的 Gmax＝灰窯、渡陰兩鎮 `Geff` 的最大值（開局灰窯 1、渡陰 2 → Gmax 2 → 離開 1.5／日、留在灰窯 0.75／日）；軍規 Gmax 固定 1 → 2／日。W ≤ 19 時清 felony；W 歸 0 時清案底。
- 偷貨模擬的玩家每晚在灰窯（王法管轄內），所以 main 下實際消退約 **0.75／日**（Geff 隨日結變動時會跟著變）。

### 3.2 掃描參數的選法
- 採「**每個 wday 的 dawn 日結扣 k**」：把 `decayOf` 換成常數 k（不分管轄內外、不看 Gmax），掛在現有的 `daily()` 上（04:00，不是 prompt 舉例的 00:00）。理由：碼裡本來就有這個日結與這個函式，只換一個數最自然；時間點差 4 小時對 30 日累計沒有影響。
- 也考慮過比例式（W × (1−r)）：現行是固定量、降檔立即，固定量比較對得上「重犯檔要幾天才能回來」的直覺，所以選固定量。
- k＝0 等於**拿掉**現行消退（比 main 嚴）；main 公式另列一列（`decay=main`）作對照。
- 同一個 k 也套到軍規（`decayOf('jun')`），D 表的殺守衛會碰到軍規擴散。

## 4. 老實基準（A 表）

| # | 項目 | 做法 |
|---|---|---|
| A4.1 | 驅動 | `scripts/agent.js`＝`tools/audit_agent.js` 複本，策略層只改：`HERB_SELL` 加 `ye_cai`（回春藥鋪收 herb 類，b＝1.0 賣 1 兩）；`require` 改指 `tools/audit_lib.js`。三策略 `town`（住鎮）／`wild`（露宿）／`naive`（不規劃）原封不動。沒有改成「吃」野菜（生吃 5% 生病，`sick_data.js:115`），只賣。 |
| A4.2 | 敏感度 | `AGENT_SELL_ALL=1` 再加 CRAFT2 其他草（mint、mush_stone、red_zhi、ginger）；`AGENT_NO_YECAI=1`＝tools 原樣（對帳 econ2／#60）。 |
| A4.3 | 採集 | 策略本來就會採（town：岔口→青霧藥林；wild：岔口→藥林→枯谷等；naive：隨機一處），只用 main 現有的點與 spawn（含 `craft_cook.js:40` 的野菜 `cs_yecai`）。**main 沒有灰窯採集區的點**：灰窯是 town、`D.WILDS` 沒有 huiyao，data.js「荒野採集區」只有野外節點；mumi 11:42 交接的 8 個灰窯新點（econ2 用 +12／日建模）main 未實作。照 prompt「若 main 尚未實作就照現有 spawn」，**本次沒有加 +12 建模**。 |
| A4.4 | 背包 | 照 main：粗布小包 10 格（`G.bagCap()` 實測 10）。`gatherHere` 遇到放不下的點就收工的行為沒改（#61 指出的盲點之一；賣野菜後堵袋大幅減少）。 |
| A4.5 | 統計 | 跑 31 天取第 30 天結束銀兩（`silverByDay[30]`）。日收＝前 30 日 income（賣貨＋委託）÷30；日支＝前 30 日 spend（客棧、湯、乾餅、火折子、柴）÷30；日淨＝(第 30 天結束銀兩 − 60)÷30。三者各自取中位（只算 30 日內沒死的種子），所以「日收中位 − 日支中位」不一定等於「日淨中位」，且日淨還包含扒手、行路損失等不在 income／spend 的項。 |
| A4.6 | 1.5× 的比較基準 | 「老實基準」＝住鎮日淨中位。偷貨的「日淨」沿用 econ2 口徑（收贓值 − 賄賂 − W 增量，**不扣生活費**），老實的日淨**已扣生活費**——兩者口徑不同，照 prompt 直接比，並在 results 註明。 |

## 5. 偷貨（B 表）

- 腳本＝econ2 `steal.js` 複本，規則 `newC2`＝econ2 `new`（不限次、maxPrice 100、被發現該店收架到當日、WATCH 0）＋ `stealC2`。只跑主組合「最貴優先 exp × 門檻 thr」（econ2 主表口徑）；tou 0／25／80／92；200 種子 × 30 天。
- 多記：30 天末王法 W 與檔位、30 天內最高檔、每日早上的檔位天數、檔 ≥3 的天數、被拒進次數（`refused`，計次：每次想進店被拒算一次）。
- 偵測成本＝實付賄賂＋王法 W **增量**（1 W＝1 兩，econ2 口徑）。消退不會讓這個成本變少（W 加上去的那一刻就記帳）；消退的效果是讓檔位掉回來、店家不拒進、告發停止，因而**毛收**變多。另列只算現金的日淨（收贓 − 賄賂）。
- 熟練對照與 econ2 相同：tou 0＝新手 p 0.30、tou 25＝p 0.45（對不上任何一檔）、tou 80＝高手 0.78、tou 92＝神偷 0.85。

## 6. C、D 表

- C：`arb.js`＝econ2 複本，未改邏輯；用 `SHL_PATCH=q6,stealC2`＋選定 k 重跑（第 1 天正午、通緝情境直接設 W＝20，消退不會作用到，所以與 k 無關）。
- D：`sideeff.js`。第 1 天正午在灰窯犯案後把人放在野外節點躲 120 天（每天補滿飽食、生命、寒意），記每天的 W、檔位、felony、軍規 W。情境：殺光一班守衛（3 次 `act('kill_innocent', {victim:['guard'], detected:true})`＝law.js `killed()` 的守衛分支，每次 kill_officer +40、重罪、擴散軍規 ×0.5）、殺 1 名守衛、偷竊認罪 +6、走私 +12；躲在 `chakou`（管轄外）與 `yizhan`（王法管轄內）。單一種子、確定性；沒有模擬賞金獵人、城門盤查、牢獄（只看 W 曲線）。

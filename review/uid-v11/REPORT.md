問題總數 26：❌ 10、⚠ 13、未驗 3

# UI-D v1.1 獨立審查（shanhailu-uid-review）

- 審查基準：`344b2f2167d8e6e9b777e5f2438e91ae7b08b636`（feat/v2-move-2026-12-02 的 tip，開工時確認一致）
- 環境：雲端 headless Chromium（Playwright），1280×720，deviceScaleFactor 1；網址 `?seed=1205&origin=drifter&fx=0`（泡泡畫面加 `bub=1`，斜視角加 `iso=1&walk=1`；打鐵動畫量測不加 `fx=0`）。
- 每張截圖前都先移除成就橫幅 `[data-testid=feel-banner]`（「一生走過的路…」）。
- 量測腳本：`review/uid-v11/measure.js`（各段可單獨跑）、`measure-forge2.js`、`measure-shelf2.js`、`measure-chip.js`；原始輸出 `review/uid-v11/out/`。
- 證據連結前綴 R＝`https://raw.githubusercontent.com/Shiroyashatw/shanhailu/review/uid-v11-344b2f2/review/uid-v11/`
- 只審查，沒有改任何遊戲程式或規格文件；採用審查請求「採用哪一句」：第 43 行以後半句為準、第 44 行照原文驗 >125%。

## 一、問題清單（全部，一次列出）

### ❌（規格不符，實測確認）

**❌1** checklist 第 6 行「互動層同畫面中文 ≤ 40 字（常駐 HUD、日誌不算）」
- 畫面＋元件：打鐵與其他工作台整頁（`.bench`）
- 實測 vs 規格：鍛爐第 1／2／3 步可見中文 145／109／103 字；藥爐 89、符案 62、灶 71、皮架 96（皆第 1 步）vs ≤ 40。（只算步驟列 `.bn-steps` 是 6／9／9 字，開發自測只量了這一列。）環類畫面都過：第一層 15、對話第二層 23、閒聊 ③ 29、打聽 ③ 35、下手層 22–23、環＋確認條 39、貨架小窗 14、城況展開 18、無掌櫃小面板 15–17。
- 截圖：`shots/f01-forge-step1.png`、`f02-forge-step2.png`、`f05-forge-step3-filled.png`、`f1-yao-step1.png`、`f1-fu-step1.png`、`f1-peng-step1.png`、`f1-pi-step1.png`；數據 `out/forge.json`

**❌2** checklist 第 7 行「所有字 ≥ 16px」
- 畫面＋元件與實測（vs 16px）：
  - 打鐵整頁：標頭說明「良品・4 格・變異低…」12px、「‹ 收起」12px＋「Esc」10px、投料格「投」12px、「0/8 件・每次 3 兩」11px、圖樣卡名 11px／「凡樣」「料 ≥2 件」10px、「行囊的材料（點或拖）」11px、淬火鈕「水／油／雪水／獸血」12px＋存量「有／0」10px、「淬火」「工法」標題 11px、工法鈕「粗鍛／細鍛／百鍛」12px、第 3 步「清空」「落款：打匠印」「引／成」12px、「已知礦性：—」11px、下方說明兩行 12px、缺料格的「1/3」10px。藥爐／符案／灶／皮架同樣 10–12px。
  - 貨架小窗（斜視角屋裡）：「貨架 8 件」12px、格子數量 10px、「下手」12px／「挑一樣」10px、「跟掌櫃買」12px／「買賣」10px。
  - 渡陰關後巷門標「後巷」12px。
  - 行囊表頭「行囊 2/25」11px、「重量 10/86」12px（屬常駐 HUD，若 HUD 免驗則降為 ⚠）。
- 截圖：`shots/f02-forge-step2.png`、`f04-forge-miss.png`、`e01-shelf-look-hover.png`、`s03-duyin-alley-door.png`、`p02b-overweight-110-zoom.png`；數據 `out/forge.json`、`out/shelf.json`、`out/steal.json`、`out/pack.json`

**❌3** checklist 第 7 行「2 字鈕槽 ≥ 60px」＋RULES B1「點擊區 ≥ 32×28」
- 畫面＋元件：打鐵第 2 步淬火、工法小鈕；工作台標頭／底列小鈕；貨架切換鈕
- 實測 vs 規格：淬火「雪水」「獸血」鈕 44×26（2 字鈕槽 ≥ 60、高 ≥ 28），「水」「油」44×26（高 < 28）；工法「粗鍛／細鍛／百鍛」56×22（< 60、< 28）；「‹ 收起」70×22、「下一步」70×24、「返回」60×24、「清空」40×22、「落款：打匠印」88×22、「請教礦性」「自由打」116×18（高 < 28）；貨架「看／下手」切換鈕、「跟掌櫃買」268×26（高 < 28）。環上的鈕都過：64×60。
- 截圖：`shots/f02-forge-step2.png`、`f03-forge-step3.png`、`e01-shelf-look-hover.png`；數據 `out/forge.json`、`out/shelf.json`

**❌4** checklist 第 10 行「負重三檔名不出現在畫面上」
- 畫面＋元件：右欄狀態列「重」牌的 hover（`js/ui.js:342`，`['', '重', band.id === 'heavy' || band.id === 'over', '超載']`）
- 實測 vs 規格：負重 ≥ 76% 時出「重」牌，hover（原生 title）＝「超載」＝程式的負重檔名；規格：不上畫面。
- 截圖：`shots/p05-load-chip-hover.png`（原生 title 無法入鏡；屬性值見 `out/chip.txt`：`{"title":"超載"} loadBand over`）、`p02-overweight-110.png` 右欄「重」牌

**❌5** checklist 第 11 行「每一層右鍵／Esc 都能退一層」
- 畫面＋元件：確認條（偷、攻擊／殺、搶劫、下藥；街上、掌櫃、夜裡上門都一樣）
- 實測 vs 規格：在確認條上按右鍵 → 確認條仍在（9 個情境都是 `true`）；Esc 可以退回下手層。規格：右鍵也要退一層。（環、③ 泡泡、偷的格子層、打鐵三步的右鍵都會退。）
- 截圖：`shots/s02-steal-confirm.png`、`h03-street-day-confirm-atk.png`、`n-hy_board-23-confirm-atk.png`；數據 `out/steal.json`、`out/hand.json`、`out/night.json`

**❌6** checklist 第 28 行「主畫面是鉆與錘」＋RULES I1「場景佔舞台 ≥ 55% 寬」
- 畫面＋元件：鍛爐 `[data-testid=bench-stage]`
- 實測 vs 規格：場景 362×242，佔工作台 784 寬的 46.2%、佔中欄 796 的 45.5% vs ≥ 55%。其他四個工作台同為 46.2%。
- 截圖：`shots/f05-forge-step3-filled.png`；數據 `out/forge.json`

**❌7** checklist 第 32 行「一下 600 ms」（RULES I4）
- 畫面＋元件：鍛爐打造演出（`js/bench_data.js` duan.segs＝feed 0.4／heat 0.6／hammer 1.0／quench 0.5／out 0.5 秒，`js/ui_bench.js:292` 整體壓到 2.5 s）
- 實測 vs 規格：第 1 次整段 2504 ms，其中錘打段＝1.0/3.0×2.5 s ≈ 833 ms，要演 3 下 × 600 ms＝1800 ms 放不進去；程式沒有「每一下 600 ms（舉 180／落 80／停 60／火花 180／扁 160）」的分段。
- 截圖／影片：`video/forge-3x-fxon.webm`（三次打造，fx 開）、`shots/g01-forge-result-card.png`；數據 `out/forgeanim.json`

**❌8** checklist 第 37 行「有變動出圓點＋▲▼，看過才消失」
- 畫面＋元件：城況圖示 `[data-testid=city-toggle] .car`
- 實測 vs 規格：箭頭字元是「↑」「↓」（`TX.city.arrow`），不是 ▲▼；圓點有、點開看過就消失 ✓。（變動以把 `G.cityView` 回傳的 trend 改成 up 模擬，只改畫面讀的值。）
- 截圖：`shots/c01-city-changed.png`、`c02-city-alarm-autoopen.png`；數據 `out/city.json`

**❌9** checklist 第 44 行「>125% 走不動」（照原文驗）
- 畫面＋元件：負重判斷 `js/game.js:301-307` `loadBand()`、趕路 `js/game.js:1376-1394` `travel()`
- 實測 vs 規格：負重 105/80＝131.3%，`loadBand` 回 `over ×0.4`、腳程「蹣跚 ×0.40」；從灰窯鎮選易站、`G.travel()` → 實際走到易站（`now: "yizhan"`，花 5 小時）。程式只有 >100% 一檔（×0.4），全 js/（不含 vendor）沒有任何 125% 的負重判斷（`out/grep-125.txt`）。規格：>125% 走不動。
- 截圖：`shots/p02-overweight-110.png`（超重畫面）；數據 `out/pack.json`、`out/grep-125.txt`

**❌10** SPEC §2「沒有掌櫃的建築：圖示＋≤ 2 字」／RULES H2、B1、B4（審查請求：是否仍是舊式大字鈕）
- 畫面＋元件：窯神廟、鎮衙小面板 `[data-testid=bp-small] .bpsm`
- 實測 vs 規格：項目數 6（窯神廟：說話／祭祀／買賣／符案／地方／動靜；鎮衙：說話／委託／行會／地方／動靜／官府）≤ 6 ✓；但每顆是 72×72、上方一個 24px 襯線大字（話、香、秤、案、鄉、⚑、榜、◇、⚖），沒有 AD 圖示（`svg`／`.px` 皆無）＝仍是舊式大字鈕；hover 走原生 title，不在 B12 槽。
- 截圖：`shots/k-hy_shrine.png`、`k-hy_board.png`；數據 `out/nokeeper.json`

### ⚠（有疑點或部分不符）

**⚠11** checklist 第 43 行（以後半句為準）「hover＝物名＋類別名『背囊』＋『行囊負重上限 +{n}』，不寫格數」
- 畫面＋元件：裝備欄背囊格 hover `#tip`
- 實測：四件都是「物名 / 背囊 / 行囊負重上限 +6／+12／+18／+28 / 估價 6／28／57／108 兩」；格數沒寫 ✓，但多第 4 行「估價」，規格沒有這行。hover 延遲 0.6–1.0 ms（5 次）、框寬 232px。
- 截圖：`shots/p01-pack-hover-bag_fine.png`；數據 `out/pack.json`

**⚠12** checklist 第 44 行「hover『背不動了，超重 {n}』」／第 8 行 100 ms
- 實測：110% 時表頭「重量 90/80」粗體 700、紅 rgb(200,70,58)、條 100% ✓；提示是原生 `title="背不動了，超重 10"`，自訂提示框 `#tip` 沒有字。原生 title 延遲由瀏覽器決定（不保證 100 ms），也無法入鏡。
- 截圖：`shots/p02-overweight-110.png`、`p02b-overweight-110-zoom.png`

**⚠13** checklist 第 11 行（貨架）
- 實測：下手模式點一格 → 貨架小窗關掉、只剩確認條；確認條按一次 Esc → 確認條關、貨架小窗不回來（退了兩層）。
- 截圖：`shots/e03-shelf-confirm.png`、`e05-shelf-after-confirm-esc.png`；數據 `out/shelf2.txt`

**⚠14** checklist 第 32 行「一次 ≤ 2.5 s；第二次 ×2 速」
- 實測（fx 開、模式「完整」）：第 1 次 2504 ms、第 2 次 1302 ms、第 3 次 802 ms；第 1 次比 2.5 s 多 4 ms（requestAnimationFrame 收尾誤差），第 2、3 次符合。
- 影片：`video/forge-3x-fxon.webm`；數據 `out/forgeanim.json`

**⚠15** checklist 第 38 行「告急時雙框＋！，並自動展開一次；出事那行『{item} {status} ！』」
- 實測（以 `G.cityView` 回傳 `rescueToday: true、oIdx: 0` 模擬）：自動展開 ✓、圖示「！」＋ double 3px ✓、「治安 尚可 ！」✓、點別處收起後仍雙框 ✓；但三行數值都是粗體（`.ctile .cv` 一律 700），RULES F3「出事那一行加粗」沒有區分。
- 截圖：`shots/c02-city-alarm-autoopen.png`

**⚠16** d6-c／SPEC §1「動手前一定有確認條」的畫面
- 實測：確認條（320×113，位置 490,267）蓋住環（294,189,362×217），蓋掉第一層「服務／查看／下手」與第二層「攻擊／搶劫」；確認條說明在殺／攻擊／搶劫／下藥也一律是「被發現會盤查」（STRINGS 只為偷定了 U7b）。
- 截圖：`shots/h03-street-day-confirm-atk.png`、`n-hy_board-23-confirm-atk.png`、`n-hy_apoth-23-confirm-rob.png`

**⚠17** 夜裡 20:00–21:59（G.isNight 已是夜、npcb2 夜裡上門 22:00 才開）— 只報實測，不判對錯
- 實測（鎮衙里正、藥鋪掌櫃 21:00）：第二層顯示「下藥｜殺｜搶劫｜偷｜返回」＋「夜」；殺、搶劫灰（hover「殺：不能對他下手」），偷灰（「隔著櫃台，摸不到」）；「下藥」是亮的，但它是蒙汗藥開關（hover「下藥：關」），點了沒有確認條、日誌沒有新行、畫面沒變化。23:00：npcb2 三個選項都在，下藥／殺／搶劫都亮，各自出確認條，Esc 回到下手層，右鍵不退（見 ❌5）。G.isNight：19:59 false、20:00 true、04:59 true、05:00 false。
- 截圖：`shots/n-hy_board-21-hand.png`、`n-hy_board-23-hand.png`、`n-hy_apoth-21-hand.png`、`n-hy_apoth-23-hand.png`、`n-hy_board-23-confirm-drug.png`、`n-hy_board-23-confirm-atk.png`、`n-hy_board-23-confirm-rob.png`、`n-hy_apoth-23-confirm-*.png`

**⚠18** checklist 第 52 行「貨架預設『看』；切『下手』才能挑」— 形式與 d6-c 不同
- 實測：功能都對（預設看、看模式點格子沒反應、切下手才能挑、關掉重開回到看、「跟掌櫃買」在）；但切換是一顆 268×26 的鈕，字寫的是「按下去會切到的模式」（看模式時鈕上寫「下手 挑一樣」，下手模式時寫「看」），d6-c 畫的是「看｜下手」兩顆並排、選中的雙框。
- 截圖：`shots/e01-shelf-look-hover.png`、`e02-shelf-act-hover.png`、`e04-shelf-reopen.png`

**⚠19** checklist 第 9 行「任何地方都看不到 % 成功率或發現率」
- 實測：環、第二層、確認條、貨架（看與下手兩種 hover）、城況、背囊 hover 都沒有 %、成功率、發現率 ✓。打鐵淬火／工法 hover 有「打壞的機率減半」「升級機率加倍」（有「機率」二字、沒有數字）。UI-D 範圍外：右欄熟練度 hover 有「25% 多得一株毒藤」「50% 多剝一張皮」「夜警機率 −40%」「委託報酬 +15%」（不是成功率／發現率，只列出）。
- 數據：各段 `掃字` 欄（`out/*.json`）

**⚠20** checklist 第 8 行「hover 在 B12 槽（280px）」
- 實測：環上每顆鈕 hover 都在 B12 槽，寬 280、格式「{verb} {name}（{role}）」、延遲 0–0.2 ms（交易、下手各 5 次）✓；停用原因「攻擊：不能對他下手」✓。不在 B12 槽的：交情塊細節、無掌櫃小面板、超重、「重」牌都用原生 title；偷的格子 hover「錢袋（癟的）」走物品提示框。
- 截圖：`shots/r01-ring-keeper-hover.png`、`h01-keeper-day-hover-atk.png`、`s01-steal-grid-hover.png`

**⚠21** checklist 第 44 行「超重只變慢」— 斜視角街上不受影響
- 實測：負重 131% 按住 D 0.8 秒走 4.01 格；空手按住 A 0.8 秒走 3.93 格（`js/ui_localiso.js` 不讀 `speedMult／loadBand`）。只有地圖趕路變慢（×0.40）。
- 數據：`out/pack.json`

**⚠22** checklist 第 17 行「打聽…同時寫一行日誌」
- 實測：客棧打聽一次，日誌多 2 行（規格寫一行）；泡泡「最近可有什麼消息？」＋「腐骨沼」「獵戶們在傳，腐骨沼有東西把狼」（14 字）▼ ✓。
- 截圖：`shots/r04-ring-ask.png`

**⚠23** 兩個不穩測試
- 實測：dev03 3/3 通過；v2redoA1 第 1 次 30/31（FAIL「4：逐幀最小速度 ≥ 平均的 50%」minV 2.15 vs avg 4.55）、第 2、3 次 31/31。原始輸出見下方。

### 未驗

**未驗24** checklist 第 32 行「減少動態時不震不扁」：未模擬 prefers-reduced-motion；程式 `js/ui_bench.js:18` 在減少動態時 `FX=false`（直接出結果卡），沒有實測。

**未驗25** checklist 第 7 行「切 EN 不溢出」：遊戲沒有語言切換（`html lang=zh-Hant`，畫面沒有 EN 選項）。只做了模擬：把環上鈕字換成 STRINGS 的 EN（Talk／Trade／Look／Act／Chat／Ask／Tip／Back／Dose／Attack／Rob／Steal），最寬 Attack 43px，鈕 64px，都不溢出（`shots/l01-en-sim-hand.png`）。工作台、貨架、確認條的 EN 未驗。

**未驗26** checklist 第 38 行告急的實際觸發：沒有找到能在測試裡自然觸發 `rescueToday` 的路徑，只用改 `G.cityView` 回傳值模擬（見 ⚠15）。

## 二、checklist 逐行（✓／✗＋截圖；✗ 對應上面的編號）

| 行 | 條目 | 結果 | 截圖 |
|---|---|---|---|
| 6 | 互動層中文 ≤ 40 | 環類 ✓（15–39）；工作台 ✗❌1 | r01、r02、r03、r04、h03、f01–f05 |
| 7 | 字 ≥16；2 字鈕 ≥60；EN | 環 ✓（64×60、16px）；工作台、貨架、後巷 ✗❌2❌3；EN 未驗25 | f02、e01、s03、l01 |
| 8 | hover B12 280、格式、100 ms | 環 ✓（280px、0–0.2 ms）；他處 ⚠20 | r01、h01 |
| 9 | 沒有 % | UI-D 層 ✓；⚠19 | e02、s01 |
| 10 | 不寫「背包」；負重檔名不上畫面 | 背包 0 處 ✓；「超載」✗❌4 | p05 |
| 11 | 右鍵／Esc 退一層 | 環 ✓、③ ✓、打鐵 ✓；確認條右鍵 ✗❌5；貨架 ⚠13 | s02、e05 |
| 14 | 點人＝環；掌櫃不跳小窗 | ✓（街上路人、掌櫃進門即環） | r01、h02 |
| 15 | 交情塊左上 | ✓ 頭像＋名字＋5 格（環內 9,9） | r01 |
| 16 | 閒聊｜打聽｜打點｜返回 | ✓ | r02 |
| 17 | 打聽泡泡＋一行日誌 | 泡泡 ✓；日誌 +2 行 ⚠22 | r04 |
| 18 | 環或 ③ 開著全暫停 | ✓「已暫停」、①② 層 hidden、計時 7.163→7.163（700 ms） | b03 |
| 21 | 一行 ≤14、≤2 行；路人 ≤12 | ✓ 路人 7–10 字、對談 5–8 字、③ 14/14 字 | b01、r03 |
| 22 | ≤3 個；疊 26px 最多 2 層 | ✓ 3 個（一實、一淡 0.45、一路人）；疊放見 tests/uid-v11-run1 | b01 |
| 23 | 7–10 格「…」；>10 不畫 | ✓（tests/uid-v11-run1：3 格全文、8 格 24×24「…」、12 格不畫） | — |
| 24 | ！＞？＞…；泡泡時藏記號 | ✓（tests/uid-ring-run1、uid-v11-run1） | — |
| 25 | 畫面外指標 ≤3、hover | ✓ 40×40「！」、hover「老礦工・35 步」 | k01 |
| 28 | 鉆與錘；三點＋問句 | 三點＋問句 ✓；場景 46.2% ✗❌6 | f05 |
| 29 | 預設上次；缺料停放料步標格 | ✓ 停在 ●●○、標「1/3」（字 10px 見❌2） | f04、f05 |
| 30 | 淬火 4、工法 3 在第 2 步 | 位置 ✓；尺寸 ✗❌3 | f02 |
| 31 | 點錘／鉆／空白開打；連打×n；跳過 | ✓ 第 3 步鉆上 data-a=crBrew、空白鍵、「連打×3」、Esc／空白／點幕跳過 | f05、影片 |
| 32 | 600 ms；≤2.5 s；×2；減少動態 | 600 ms ✗❌7；2504／1302／802 ms ⚠14；減少動態未驗24 | 影片、g01 |
| 33 | 其他工作台同一套 | 三步 ✓（煉／畫／做什麼？）；同樣的字級字數問題 | f1-* |
| 36 | 城況列拿掉；44×40 | ✓ 44×40、在地名旁、無 .citybox | c01 |
| 37 | 圓點＋▲▼ | 圓點 ✓；箭頭 ↑↓ ✗❌8 | c01 |
| 38 | 告急雙框＋！＋自動展開 | ✓（模擬）；加粗 ⚠15；自然觸發未驗26 | c02 |
| 41 | 25 格、舊存檔 | ✓ 25 格、0 鎖；舊檔見 tests/uid-pack-run1 | p01 |
| 42 | 表頭 | ✓「行囊 2/25」「重量 10/86」＋條 | p01 |
| 43 | 背囊 hover（後半句） | 主要內容 ✓；多「估價」⚠11 | p01 |
| 44 | 超重 | 粗、條滿 ✓；hover ⚠12；>125% ✗❌9；街上 ⚠21 | p02、p02b |
| 45 | 地圖底列腳程 | ✓「輕快 ×1.00」160×26、16px；切點 1.00／0.67／0.50 ✓ | p04 |
| 48 | 下手最右雙框；5 項 | ✓ double 3px、隔線、5 項 | h02 |
| 49 | 夜裡五格；夜標記 | ✓ 下藥｜殺｜搶劫｜偷｜返回、「夜」72×28 16px | h04 |
| 50 | 搶劫 60×56 不溢出 | ✓ 64×60，字 32/32 不溢出，日夜同字 | h02、h04 |
| 51 | 先挑一格再確認 | ✓「偷 錢袋？／被發現會盤查／偷／算了」，焦點在「算了」 | s01、s02 |
| 52 | 貨架看／下手 | 功能 ✓；形式 ⚠18 | e01、e02、e04 |
| 53 | 右上兩顆不見；後巷門 | ✓ 兩顆都不在；後巷是 `.bld.door` 72×40（字 12px 見❌2） | s03 |

## 三、原 16 張截圖逐張檢查（docs/evidence/ui-d/）

| 原檔 | 問題 | 重拍 |
|---|---|---|
| uid-bubbles | 可用（bub=1，3 個泡泡） | b01、b02 |
| uid-city-open | 可用；沒有變動與告急畫面 | c01、c02 |
| uid-forge-miss | 有成就橫幅；缺料格「1/3」10px | f04 |
| uid-forge-step2 | 有 2 個橫幅；畫面是「用不了：要洪爐會匠徒」，不是第 2 步 | f02 |
| uid-map-pace | 左側殘留背囊 hover（用程式切畫面才會留；真的點「離開・地圖」後 `#tip` 消失） | p03、p04 |
| uid-nokeeper | 有 2 個橫幅 | k-hy_shrine、k-hy_board |
| uid-offscreen-ptr | 可用 | k01 |
| uid-pack-hover | 多一行「估價」（是實際行為，見 ⚠11） | p01 |
| uid-pack-overweight | 其實是空背囊格 hover，沒有超重 | p02、p02b、p05 |
| uid-ring-ask | 有橫幅 | r04 |
| uid-ring-chat | 有橫幅 | r03 |
| uid-ring-hand | 有橫幅；掌櫃四格全灰，沒有啟用態與停用原因 | h01、h02 |
| uid-ring-hand-night | 有橫幅；全灰 | h04、n-* |
| uid-ring-keeper | 可用 | r01 |
| uid-ring-paused | 可用 | b03 |
| uid-steal-confirm | 有橫幅；確認條蓋住環 | s02 |

## 四、特別驗項目的實測

- **夜裡殺／搶劫／下藥走 npcb2**：見 ⚠17（20–22 點與 22 點後各拍）、❌5（確認條右鍵）。有確認條；Esc 返回下手層 ✓。
- **手部第二層啟用態**：街上路人（崔鎬頭・礦工，帶 1 份蒙汗藥）白天四格全亮（h02，hover「搶劫 崔鎬頭・礦工」），21:00 全亮＋「夜」（h04）；掌櫃白天停用原因 hover：藥「沒有蒙汗藥」、攻擊／搶劫「不能對他下手」、偷「隔著櫃台，摸不到」（h01）。
- **背囊 hover**：⚠11；超重 ⚠12（p02、p02b）；hover 切畫面：真的點「離開・地圖」後提示框消失（p03），原截圖的殘留是程式切畫面造成的。
- **一般瀏覽器泡泡預設開**：`navigator.webdriver=false`、不加 bub=1，7 秒內冒出 2 個泡泡（talk「鐵價又漲了」、idle「書院的燈還亮著」）✓（b04）；對照：webdriver=true、不加 bub=1，6 秒 0 個。
- **% 字串**：⚠19。
- **「背包」、單獨「搶」「劫」鈕**：全部畫面 0 處 ✓。
- **打鐵字數與字級**：❌1、❌2、❌3；三步各一張 f01／f02／f03（f05＝放好料的第 3 步「連打×3」）；其他工作台 f1-yao／fu／peng／pi，同一套三步、同樣的字級字數問題。
- **告急自動展開、貨架看／下手、③ 泡泡開著**：c02、e01–e05、b03（①② 層 hidden、計時不動）。
- **無掌櫃建築**：❌10。
- **dev03、v2redoA1 各 3 次**：見下方原始輸出。

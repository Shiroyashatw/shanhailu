# 第 26 批第二段：共通約定

十件同時做（WB–WK）。規格是 `docs/specs/SPEC-V2-SKILL.md`（0.2），骨架是 `v2/js/skill.js`（檔頭寫了全部介面，先讀完）與五個 `skill_*.js`（第一段登記的 74 條，id 表在規格附錄 A）。這份文件講十件之間怎麼不互相踩。

## 1. 誰做什麼

| 工項 | 做什麼 | 新檔（自己的） | 物件編號 |
| --- | --- | --- | --- |
| WB 熟練頁 | 總覽小卡、單項的頁、圖示、說明卡、提醒、說明頁「本事」 | `panel_skill.js`、`art_skill.js` | — |
| WC 書與請教 | 書的物品與讀書、抄本修好、書攤與上架、「請教」的輪盤與小卡、頭上記號、三套舊教法併進來 | `skill_book.js`、`skill_teach.js` | 1420–1439 |
| WD 奇遇 | 59 條隱藏本事**怎麼碰到**：計數點、悟處、事件掛點；模糊的話；見聞錄 | `skill_luck.js`、`art_luck.js` | 1440–1479 |
| WE 武藝甲 | 刀劍、長兵、斧錘、弓弩、拳腳 | `skx_we.js` | 1480–1489 |
| WF 武藝乙 | 盾防、閃躲、輕甲、重甲 | `skx_wf.js` | 1490–1499 |
| WG 山野甲 | 採藥、挖礦、追蹤、剝皮 | `skx_wg.js` | 1500–1509 |
| WH 山野乙 | 野營、探幽、釣魚、農事 | `skx_wh.js` | 1510–1519 |
| WI 百工 | 煉藥、烹食、鑑物、打造、製符、製皮 | `skx_wi.js` | 1520–1529 |
| WJ 行走 | 腳力、負重、議價、探聞、說服、偷竊 | `skx_wj.js` | 1530–1539 |
| WK 術 | 祝法、咒法 | `skx_wk.js` | 1540–1549 |

測試檔各自一支：`v2/tests/<新檔名>.js`（例 `tests/skx_we.js`）。

## 2. 本事的那七件（WE–WK）

- 要做的＝規格 7.1–7.5 裡自己那幾項熟練**沒標「舊」「補」的每一條**，加上 7.6 自己那幾項的全部。含隱藏本事的**效果**（`_h1`、`_h2`）；它們怎麼碰到不歸你（WD 做），你只要照規格登記 `luck: { kind, n, hint }`，測試裡直接 `learnSk(id, 'luck')` 驗效果。
- **登記與效果都寫在自己的 `skx_<工項>.js`**，`<script>` 放在 `v2/index.html` 的 `child.js` 前面（`child.js` 必須是最後一支玩法腳本）。不要往五個 `skill_*.js` 裡加新條目——十個人同時改會撞。要改既有條目（例如學法從悟改成師）才動 `skill_*.js`，而且只動那幾行。
- id：隱藏的 `<熟練>_h1`（規格 0.1 那條，累積型）、`<熟練>_h2`（0.2 那條）；其餘 `<熟練>_<拼音>`（例 `dao_liao` 撩刀）。登記前 `grep` 確認沒人用過。
- 效果用「包一層」接：在自己的檔裡把要改的函式包起來（這個專案到處都是這個寫法，例如 `regrow.js`、`season3.js`）。別的檔能不動就不動；非動不可時只加一行呼叫自己檔裡的函式。`combat.js` 尤其如此（WE、WF 與另外幾件都會碰）。
- 主動本事：
  - 戰鬥中用的一律 `skDef({ kind:'act', use:'fight', run(ctx), can(), cd, fat, hv, … })`，打人走 `ctx.hit(e, 倍率, opts)`，不要往舊的 `TECHS` 塞。數字守 `docs/specs/SPEC-ATB.md` §9.2（期望傷害÷後搖 ≤ 普攻的 1.25 倍）；規格寫的倍率、冷卻是目標，照這條規矩微調並回報。
  - 戰鬥外用的 `use:'field'`：`run` 裡自己跑條（`actRing`）、花時間。
  - 「境」類 `use:'ctx'`：不上技能列，在交易、對話、被堵的畫面多一個選項；沒學會就不出現。
- 學法：
  - **書**：登記時寫 `way:'book'`，另帶 `bk: { n:'刀譜殘本', price:120, at:['shutan','guishi'], drop:'古墓寶箱' }`。書的物品、上架、讀書全由 WC 依這個欄位自動生（物品 id 是 `bk_<本事id>`），你不用做物品。`at` 用下面的鋪子代號；`drop` 是一句給玩家看的話，真的要掉落就自己在掉落處加（給物品 id `bk_<本事id>`，用 `ITEMS[...]` 存在才給）。
  - **師**：`way:'teach'`，`teach: [{ who, fee, why() }]`。`who` 寫現有 NPC 的 id（自己 `grep` 找：`DEF`、`npcs.js`、各 `map_*.js`、`guild*.js`、`fac.js`、`mil*.js`）。找不到合適的人：能簡單加就自己加一個（執行時加進地圖，別重排 `map_*.js` 的版面，用自己的物件編號）；不好加就寫 `who: 'role:<拼音>'` 並帶 `whoN:'老藥農'`、`at:'灰窯鎮藥鋪外'`，回報時列出來，收尾時統一補人。`why()` 回 `''`＝條件夠，否則回差什麼（「要好感 3」「要山獵盟階級 2」）。請教的畫面與流程由 WC 做，會讀這個欄位。
  - 書與師二擇一的：`way:'teach'` 加 `bk`，兩邊都登記。
- 圖示：`ic` 從下面的圖樣表挑一個最像的（`'sk_slash'`）。圖由 WB 畫。
- 每條本事都要有一句給玩家看的 `d`（效果講清楚，帶數字），主動的 `d` 另寫怎麼用。
- 也請用 `skHow(熟練, '做什麼會長')` 把自己那幾項熟練「怎麼練」補齊（第一段已登記一部分，別重複）。
- 測試：每條本事至少驗一次效果（學會前後有差）；主動的驗能用、冷卻、不能用時的理由。

### 鋪子代號（`bk.at`）

`shutan` 鎮西書攤（WC 新設）、`zahuo` 各鎮雜貨鋪、`yaopu` 藥鋪、`tiepu` 鐵鋪、`pipu` 皮匠鋪、`kezhan` 客棧、`tianxing` 天星分號、`guishi` 鬼市、`heishi` 岔口黑攤、`junxu` 白虎軍軍需官、`faqiu` 發丘門、`bailie` 拜裂教巫祝、`fest` 節慶攤（開秤、鍛劍大會、圍獵那幾天）。

### 圖樣表（`ic: 'sk_<名>'`）

`slash` 斬、`stab` 刺、`smash` 砸、`shot` 射、`fist` 拳、`kick` 腿、`shield` 盾、`dodge` 閃、`armor_l` 輕甲、`armor_h` 重甲、`guard` 守、`burst` 蓄力、`multi` 連擊、`sweep` 橫掃、`stun` 失衡、`bleed` 流血、`pierce` 破甲、`mark` 盯住、`eye` 看、`ear` 聽、`nose` 聞、`herb` 藥草、`mushroom` 菇、`ore` 礦、`pick` 鎬、`paw` 獸、`track` 腳印、`knife` 小刀、`hide` 皮、`meat` 肉、`fire` 火、`tent` 棚、`star` 星、`lamp` 燈、`map` 圖、`fish` 魚、`hook` 鉤、`sprout` 芽、`water` 水、`flask` 藥瓶、`pill` 丹、`poison` 毒、`pot` 鍋、`gem` 寶、`hammer` 錘、`anvil` 砧、`brush` 筆、`talisman` 符、`needle` 針、`boot` 靴、`wind` 風、`pack` 擔、`coin` 錢、`scale` 秤、`scroll` 卷、`mouth` 嘴、`hand` 手、`key` 鎖、`mask` 面罩、`pray` 祝、`curse` 咒、`blood` 血、`heart` 心、`wall` 牆、`snow` 雪、`moon` 夜。

沒有合適的就用最接近的；WB 對沒見過的 `ic` 會退回該項熟練的預設圖。

## 3. WB、WC、WD

- 都是**讀登記表**的：畫面、書、請教、奇遇都照 `SKT` 當下有什麼就處理什麼。你的複本裡只有第一段的 74 條，合併後會變成約 290 條，所以**不要寫死 id 清單、不要在腳本載入當下掃表**（別人的 `skx_*.js` 比你晚載入）；要掃就在開局／讀檔（`skFix` 之後）或用到的時候掃。
- 測試裡需要還不存在的本事時，自己在測試裡補登記一條假的（`if (!SKT.x) skDef({...})`）。
- WC：`bk` 欄位（見上）→ 生出物品 `bk_<本事id>`（類別 `book`）、照 `at` 上架、設 `D.book`；`SK_BOOK_HOOK`、`SK_TEACH_HOOK` 接上去處的字；`who` 是 `role:` 開頭的先當成「還沒有這個人」（`skLack` 寫 `whoN`・`at`，不出請教）。
- WD：觸發一律 `skLuck('<熟練>_h1' 或 '_h2')`，照規格 5.4、7.1–7.6 每一條的來源去接；`skLuck` 遇到還沒登記的 id 要安靜地記數不丟錯（合併後才有定義）。悟處的物件、畫、見聞錄、時節限定歸你。模糊的話自己備一份（id → 幾句），進傳聞／圍爐／閒話／說書，聽到就 `skHeard(id)`。
- WB：圖樣表每一個都要畫（技能列與頁上共用）；`facBanner` 的 `'luck'` 類還沒有樣式，奇遇領悟的橫幅顏色歸你。第一段在角色面板熟練清單上加的「放上／拿下技能列」按鈕，由你的新頁取代。

## 4. 大家都要守的

- 複本：`mkdir -p /home/user/wt && cd /home/user/wt && git clone -q --no-checkout /home/user/shanhailu <工項> && cd <工項> && git sparse-checkout set v2 js css .claude docs/plan docs/specs && git checkout -q -b work`。在 `work` 分支提交。**不要 push、不要開 PR、不要碰 `/home/user/shanhailu`。**
- **不要改 repo 根目錄的 `js/`、`audio/`**（舊版資料檔，v2 唯讀載入）；要改資料就在 v2 的檔裡執行時改。
- v2 是一堆 `<script>` 共用全域：同名的頂層 `const`／`function` 會直接語法錯誤。新名字先 `grep`；建議全部帶自己工項的前綴（`we…`、`wf…`）。
- 存檔鍵 `shanhailu2.save.v2` 不變；新欄位要讓舊檔讀得進來（缺了就補預設）。
- 另有一件「狀態列與測試穩定」同時在改 `v2/index.html` 的 CSS、`panels.js`、`panel_bar.js` 的定位與一些測試；別重排這些檔。
- 桌機玩家，畫面 1280×800 為準。不出彈窗教學；提示用日誌、橫幅、說明卡。
- 說明頁只有 WB 加（「開始」類一頁「本事」）。別人動到說明文字的話，`v2/tests/hint.js` 會檢查每一頁不能捲、分類列不能換行。
- 測試：Playwright 已裝好（`require('playwright')`，`chromium.launch()` 不用參數，不要執行 `playwright install`），`file://` 開 `v2/index.html`，1280×800，開頭 `window.ACT_FAST = true` 或 `window.NO_TUT = 1`。**一次只跑一支**。至少跑：自己的新測試、`skill`、`smoke`、`panels`、`hud`、`hint`、`combat`，以及你動到的系統原本的測試。已知偶發不穩（單獨重跑一次再判斷）：`guild`、`talkui`、`mil2`、`keys`（換位那一步本來就不過）、`farm` 開荒那一步、`anim`。
- 測試注意：`hasSk` 會補記（熟練到了的「悟」類一問就記進 `P.sk`），測試要「忘掉」得自己刪 `P.sk[id]`；直接改熟練等級不會讓招式上技能列，要 `learnSk`。
- 每個改過的 js 跑 `node --check`。
- commit 訊息與程式裡不要寫模型名字。
- 內容守則：不涉及未成年人；不寫色情內容。

## 5. 回報（繁體中文）

新檔與改了哪些檔；每條本事的 id、名字、實際效果與數字（跟規格不一樣的標出來）；書（`bk`）與師（`who`，含 `role:` 的）清單；掛在別的檔的那幾行在哪；測試結果；沒做完或做不到的；你覺得還弱的地方。

# api_4C：多種坐騎與捕捉（給 4D、4E 接）

檔：`v2/js/tame.js`（規則）、`v2/js/art_tame.js`（畫）。載入在 `child.js` 之前；`mount.js`、`art_mount.js` 有幾行接線（見最後一段）。
每一個介面在 `v2/tests/tame.js` 裡都用過一次（第 7 段「給 4E 的介面」）。

## 存檔
- `S.mount`：現在這一匹（欄位照 mount.js，不變），多一個 `k`＝種類代號；**沒有 `k`＝馬**（舊存檔）。
- `S.zq`（缺了 `zqS()` 會補）：
  - `herd: [{ k, n 名字, at 寄在哪一站（'hy'|'yz'|'dy'|'zx'）, d 寄進去那天 day() }]`——沒騎的坐騎，現在這一匹不在裡面；現在這一匹＋寄著的最多 `ZQ.max`（6）。
  - `cd: { 對象: S.t }`——這個時刻以前不再出現（嚇跑、馴失敗、成了都會記）。
  - `seen: { 對象: 1 }` 見過（驛站卡不再是剪影）；`got: { 對象: 抓到幾隻 }`。
- 野外的那一隻是 `S.ents` 裡的野獸實體（`k: 'mon'`、`mon: 'zq_<對象>'`、`zq: <對象>`），換圖時收掉、不進 `S.maps`。

## 查
| 函式 | 回傳 |
|---|---|
| `zqCur()` | 現在這一匹的種類代號；沒有坐騎回 `null`（舊存檔的馬回 `'horse'`） |
| `zqAll()` | `[{ k, n, cur: 1 }, { k, n, at }…]`：現在這一匹在最前，後面是寄著的 |
| `zqStat(名)` | 現在這一匹那一項數字；這一種沒寫的就是 `MOUNT[名]`（馬）。名：`time` 一步分鐘倍率、`spd` 腳程倍率、`cap` 馱多少、`fall` 摔馬機率（生手那檔，0＝不摔）、`whistle`、`anim`、`gap`、`wm` 換圖路程倍率、`wade` 涉淺水、`cold` 寒意不長、`scare` 小獸不靠近。mount.js 的 `mtStat` 就是它 |
| `zqName(k)` | 種類的名字（「驢」） |
| `ZQ_KIND[k]` | 種類的表：`{ n, r 稀有 -1 買的/0 常見/1 少見/2 稀有/3 絕品, tr 特性一句, ic 特性圖示, pf 驛站價是馬的幾成, 以及上面那些數字 }` |
| `ZQ_CATCH[id]` | 捕捉對象的登記（見下） |
| `zqHere()` | 這張圖上現在那一隻野外的（沒有回 undefined） |

## 加一種坐騎：`zqKindAdd(k, def)`
```js
zqKindAdd('lu', { n: '鹿', r: 1, tr: '林子裡不慢', ic: 'fast', time: 0.45, spd: 1.5 });
```
- `def` 欄位照 `ZQ_KIND`；沒寫的數字照馬。畫：`art_tame.js` 的 `ZQ_LOOK[k] = { b: [暗…亮四色], mane, blaze, x: ['ear'|'ear2'|'horn'|'one'|'hump'|'shag'|'stripe'|'white'|'tail'] }`，下次重畫（換季、開局）自動長出騎著、拴著、野外、頭像四種圖；沒給 `ZQ_LOOK` 就畫成馬。

## 加一種捕捉對象（不一定是坐騎）：`zqCatchAdd(c)`
```js
zqCatchAdd({ id: 'diao', n: '貂', maps: ['danhu', 'hanyuan'], ph: ['dusk', 'night'], wx: ['snow'], moon: 0,
  bait: 'fish_s', rare: 1, rounds: 4, spr: 'yema', card: 0, foe: { hp: 12 },
  done(id, e, name) { pwAdopt('diao', name); } });   // 成了之後叫誰：4E 接 4B 的寵物
```
- `maps` 出沒的圖；`ph` 時段（`SHL_TIME.phaseOf`：`dawn`/`day`/`dusk`/`night`）；`wx` 天氣（`null`＝不挑；值照 `wxHere()`）；`moon: 1` 只在每季 14–16 日。
- `bait` 愛吃的餌（物品代號）；`rare` 0–3 決定冷卻（`ZQ.cd` 1/2/4/8 天）、馴幾回合（`ZQ.rounds` 3/4/5/6，`rounds` 可蓋掉）、反應時間（`ZQ.win`），稀有以上一半的回合預告只閃前半段。
- `spr`：野外、小遊戲裡畫哪一種坐騎的身子（`ZQ_WSPR` 的鍵）；不是馬形的，**不給 `spr`、自己包 `drawEnt`**（`e.zq === id` 的那一隻），或在 `FOE_SPR['zq_' + id]` 給一般野獸的樣子（沒有 `ZQ_WSPR` 時照野獸畫）。
- `card: 1` 才列進驛站「野外的坐騎」那一頁（寵物不要列）。`foe` 蓋掉預設的 FOE 數字（預設 lv 4、hp 30、prey、不出手）。
- `done(id, e, 名字)`：成了、玩家按「就叫…」之後叫；沒給而且 `id` 在 `ZQ_KIND` 裡＝成為現在這一匹（`zqGain`，原本那一匹自己回最近的驛站寄著）。名字清單 `ZQ_NAMES[id]`（沒給用馬的名字）。
- 坐騎名冊滿了（6 匹）只擋 `ZQ_KIND` 裡有的對象；寵物自己擋。

四步都是同一套，不用另寫：出沒（每小時 `zqHour`，一張圖一隻、荒地、冷卻、條件過了收掉）、察覺（`beast.js notices`，看見人就跑；附近有牠的餌時人在 `ZQ.bold` 格外不理；吃餌時只察覺貼身的）、餌（背包、技能列用那個物品＝放在面前一格；這張圖上沒有愛吃它的對象就照原本吃掉）、套索（`zq_lasso`，三格內）、馴服小遊戲、打過的馴不了、訊息與提示列。

## 「現在這一匹肯不肯踩這一格」：`ZQ_STEP`
```js
ZQ_STEP.push((x, y, k) => (elFireAt(x, y) && k !== 'xx' ? '馬怕火，不肯踩' : ''));   // 回原因＝不肯；'' 肯
```
- 接在 mount.js 的 `rideBlock` 後面：騎著往那格走會停下、泡泡說原因（字裡的「馬」自動換成這一種的名字）；下馬找位置也不會放在那格。要「硬騎會摔」的話，4E 包 `tryMove` 自己擲，摔用 mount.js 的 `mountFall()`。
- `zqStepWhy(x, y)`：問現在這一匹（不騎也能問）。

## 其他會用到的
- `zqGain(k, 名字, e)`：直接給玩家一匹（e 是那隻野外的，或 `{ x, y }`）。
- `zqScare(e, 原因)`：讓野外那一隻跑掉並記冷卻（原因 `''`＝不說話）。
- `zqRaceWhy()`：現在這一匹能不能下跑馬場（只收馬、野馬），回擋掉的原因。
- `zqMenuOpts(e, 站)`：驛丞小選單多的兩格；`zqStable(e, 站)`、`zqWild(e, 站)` 兩個面板。
- 小遊戲：`MGK.zq_tame`（minigame.js 的框架）。測試：`window.ZQ_HIT`（1 必中、0 必不中）、`window.ZQ_SEQ = ['好','差',…]` 或 `window.MG_TEST` 直接給每回合的結果。
- 圖：`zqHeadURL(k, 剪影)`（側身頭像）、`zqIcoURL(名)`（12×12：`day night dusk clear snow any shake charge halt grip follow soothe pack wade awe ask ok no lasso`）。

## 動了別人的檔
- `mount.js`：`MOUNT.time/spd/cap/anim/gap` 換成 `mtStat()`；摔馬、口哨改用 `mtFall()`、`mtWhistle()`（馬的數字算法不變）；`rideBlock` 的沼水多一個「`wade` 的淺水騎得過」；拴著的馬 `OVAR` 多 `zqKi(k) * 8`（哪一種的圖）；`mountMenu` 多一行接 `zqMenuOpts`。
- `art_mount.js`：`mtSide/mtUp/mtDown` 多一個調色盤參數（預設 `MT_C`，鞍可不畫、可加樣子）；`MT_SPRK[種類]`；騎著照種類畫。
- `worldmap.js` 一行：騎著換圖的倍率改問 `mtStat('wm')`（騶吾）。
- `boxi_race.js`、`cup_xishan.js` 各一行：`zqRaceWhy()`。

# 9A 博戲的底：給第二波的介面

檔案：`v2/js/boxi.js`（規則、共用面板、骰寶、拉霸），`v2/js/art_boxi.js`（畫、小圖），`v2/js/boxi_race.js`（賽馬與鎮西跑馬場）。
新的玩法、場子寫在自己的檔裡，`<script>` 排在 `boxi_race.js` 之後、`child.js` 之前。物件代號用自己的區段。

## 一、名詞

- **玩法**（game）：一種賭法的規則、賠率、畫面。用 `boxiGame(id, def)` 登記。
- **場子**（site）：哪張圖、撞哪幾格開哪些玩法、幾點開、押多少、一天淨贏上限。用 `boxiSite(id, def)` 登記。同一種玩法可以擺很多場子，各算各的（今天淨贏、累積獎）。
- 一局的流程（`boxiPlay`）：檢查能不能玩 → 扣注 → `def.play()` 給結果 → 付錢 → 寫一句訊息 → 世界時間走 `def.mins` 分 → 記錄（`boxiRec`）→ 存檔。結果在按下去那一刻就定了，面板上的畫只是演出來。

## 二、函式

| 函式 | 做什麼 |
|---|---|
| `boxiGame(id, def)` | 登記一種玩法，回 `def` |
| `boxiSite(id, def)` | 登記一個場子，回 `def`（會包那張圖的 build 擺東西、登記場子的人） |
| `boxiOpen(sid, gid, v)` | 開共用面板（`v`：撞到的那格的 OVAR，畫面要分哪一台時用） |
| `boxiPlay(sid, gid, pick, bet)` | 開一局，回 `{ ret, txt, out }`；不能玩回 `null`（原因寫在訊息列） |
| `boxiWhy(sid, gid, bet)` | 能不能玩：空字串＝可以，不然是一句給人看的話（不在場子、還沒開、人不在、莊家收攤、銀兩不夠） |
| `boxiRec(sid, gid, bet, ret, say?)` | 記一局的帳（不是走 `boxiPlay` 的玩法自己結算時叫，例如賽馬）；`say(text)` 可選，大贏那句訊息改交給它寫（要等動畫演完才出現時用） |
| `boxiUse(x, y)`、`boxiHint(k, x, y)` | 撞上去、提示列；場子的物件 `Object.assign(ODEF[o], { use: boxiUse, hint: boxiHint })` 就接好了（`O.BX_SBT`、`O.SLOTM` 已經接了） |
| `boxiIllegal(x, y)` | 這一格開賭算不算「聚賭」：在城裡、離有牌照的場子 6 格以外＝算。這一項不判罪，給做街頭賭局的人用 |
| `bxSt(sid)` | 場子今天的狀態 `{ d, net, n, big, pot… }`（換日自動歸零 net、n；pot 不歸零） |
| `bxFix()` | 測試塞的結果：`window.BOXI_FIX = [結果, …]`，一局拿一個；沒塞回 `null`。玩法的 `play` 擲骰前先看它 |
| `bxSbIcon(id)`、`bxChipURL(n)`、`bxTokURL(字)`、`bxURL(key, w, h, fn)` | 面板小圖（dataURL，快取）。自己畫一個：`bxURL('mine_x', 32, 32, g => { … })` |
| `bxDie(g, x, y, 點數, 倍數)` | 畫一顆骰（12×12 乘倍數） |
| `bxHorse(毛色四階, 鬃, 鞍布, 步)` | 側身的馬（朝左，24×21）。放鴉賽、飛車賽要別的跑者自己畫 |
| `casAnimOn()`、`cvHTML(w, h)`、`ctext(g, 字, x, y, o)` | 共用面板用的（panel_casino.js）：ACT_FAST 下不演動畫、畫布、畫字 |

## 三、玩法 `def`

```js
boxiGame('fantan', {
  n: '番攤',            // 名字（面板標題、記錄、提示列「玩番攤」）
  verb: '玩',           // 提示列的動詞（拉霸是「拉」）
  luck: 1,              // 1 純運氣（長期一定虧，回收 85–95%）、0 靠手藝（可以小賺，靠場子的 cap 擋）
  mins: 10,             // 一局幾分鐘（世界時間）
  bet: [1, 20],         // 預設的最小、最大注（場子可以蓋過）
  ms: 2000,             // 一局演多久（毫秒）；演完才能再押
  cv: [880, 280],       // 面板上那塊畫布的大小
  rule: ['…', '…', '…'],// 三行以內。第一次玩寫在面板上，之後收進標題旁的「？」
  picks: ({ s }) => [{ id: 'f1', n: '押一', ic: bxTokURL('一'), tip: '1 賠 2.8', odds: 2.8 }, …],   // 押什麼；沒有這一欄＝只押錢
  play({ s, st, pick, bet }) {      // s 場子、st 場子今天的狀態（可以放自己的東西，例如累積獎）
    const n = bxFix() || 1 + Math.floor(rnd() * 4);
    const ret = +pick.slice(1) === n ? bet * 3.8 : 0;   // 拿回幾兩（含本）；可以有小數
    return { ret, out: { n }, txt: `剩 ${n} 個，你押${pick.slice(1)}` };   // txt：訊息列與面板那一句（後面會接「拿回 N 兩」或「輸了 N 兩」）
  },
  draw(g, W, H, now, A) { … }      // A：{ res 這一局的回傳（還沒玩是 null）, t0 開始的 performance.now(), done 演完了, pick, bet, sid, gid, v }
});
```

畫的規矩：`A.res` 是 null 時畫「押好就開」的靜止畫面；`now - A.t0` 從 0 演到 `ms`；`A.done` 為真時把結果畫出來。ACT_FAST 下 `A.done` 一開始就是真的。

## 四、場子 `def`

```js
boxiSite('zn_fantan', {
  n: '鎮南夜市・番攤檔', map: 'zhennan',
  at: [[40, 52]],                      // 撞這幾格開這個場子（寬的物件寫本體那格）
  games: ['fantan'],                   // 撞上去開第一種
  hours: [19, 26],                     // 開的時辰；收可以 >24（26＝隔天兩點）；沒給＝整天
  bet: [1, 30],                        // 蓋過玩法的注
  cap: 150,                            // 你在這裡一天淨贏到這麼多，莊家收攤（0＝不限）
  big: 60,                             // 一把淨贏這麼多，傳出一則傳聞（一個場子一天一則；0＝不傳）
  lic: true,                           // 有牌照（boxiIllegal 看這個；預設有）
  put: [[40, 52, O.MY_TABLE], [41, 52, O.WIDE]],   // 蓋圖後擺上去（灰窯原 'wild' 兩條路都包了）
  npc: { id: 'zn_ftman', n: '撥錢的阿七', role: '夜市・番攤檔', look: {…}, pos: [40, 51], fx: 0, lines: ['「…」'] },   // 營業時辰站在那裡，收攤就走；人不在不能玩
  why: (gid) => '',                    // 另外的「不能玩」理由（例如鬼市要開市）
  slotPay: { wenyao: 12 },             // 拉霸才看：蓋過這一台的賠率
  own: { slot: (bet, pick) => ({ ret, out, txt }) }   // 這個場子自己扣錢、走時間、寫訊息（鬼市骰坊的搖錢匣用；一般不用）
});
Object.assign(ODEF[O.MY_TABLE], { use: boxiUse, hint: boxiHint });
```

## 五、最短的例子

**加一個場子擺現成的拉霸**（不用寫新玩法）：

```js
boxiSite('zn_slot', { n: '鎮南夜市賭坊', map: 'zhennan', at: [[38, 50]], games: ['slot'], hours: [19, 26], cap: 0, big: 80, put: [[38, 50, O.SLOTM, 1]] });
```

（`O.SLOTM` 的 OVAR 0–2 是三種櫃色；累積獎自動各算各的。）

**加一個骰寶場子**：`games: ['sicbo']`、`put` 擺 `O.BX_SBT`＋右邊 `O.WIDE`。

**加一種玩法**：照第三節寫 `boxiGame`，再照第四節寫一個場子。記錄、角色面板那一行、收攤、銀兩不夠、大贏傳聞、說明頁都不用另外寫（說明頁要多寫一列就包 `helpPages`，往「博戲」那頁加）。

## 六、借賽馬那一套（放鴉賽、飛車賽）

賽馬不走共用面板：先押、到點才跑。可以照 `boxi_race.js` 抄一份，要用的零件：
- `rcRng(seed)`：種子亂數。`rcRun(H, mud, rng, urge)`：一場怎麼跑（H 是 `{ spd, sta, tmp, mud }` 陣列，回 `{ tr 每一格的位置, fin, order }`）。
- 賠率：同一套跑幾百回算勝率，派彩＝1＋(1／勝率－1)×0.85。
- 結算時叫 `boxiRec(場子, 玩法, 注, 拿回)`；記錄就有了。
- 測試：`window.BOXI_FIX = [[名次表]]` 塞下一場的名次；`window.BOXI_RIDE = 'smart'|'mash'|'idle'` 讓自己下場不用真的按。

## 七、存檔

`S.boxi { st: {玩法: { n 局數, w 贏的局數, net 淨輸贏 }}, site: {場子: { d, net, n, big, pot, potD }}, seen: {玩法: 1}, race: { last, form, bets, rode } }`；缺了自動補（`bxS()`、`rcS()`）。玩法自己的東西放在 `bxSt(sid)` 裡（會存檔）。

## 八、現成的

| 玩法 | id | 場子 |
|---|---|---|
| 骰寶 | `sicbo` | `hy_inn_sb` 灰窯鎮老窯客棧（17–24 點） |
| 搖錢匣（拉霸） | `slot` | `gm_dice` 鬼市骰坊三台（casino.js 自己結算）、`zx_race_slot` 鎮西跑馬場一台 |
| 賽馬 | `race` | `zx_race` 鎮西跑馬場（9–17 點，10、12、14、16 點開跑） |
| 跑馬下場 | `ride` | `zx_race`（靠手藝；一天一次） |

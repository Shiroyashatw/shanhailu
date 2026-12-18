# V2-0A 大賽的底：給別項的介面

檔案：`v2/js/cup.js`（底）、`v2/js/cup_base.js`（頭三場：酒王會、賭王會、驛傳大賽）、`v2/js/art_cup.js`（大賽榜、彩旗、三座獎盃，物件 7600–7604；7605–7649 留給後面的大賽）。
index.html 順序：`art_cup.js → cup.js → cup_base.js`，在最後一支玩法腳本之後、child.js 之前。新的大賽寫在自己的檔，**排在 cup_base.js 之後**，用到的玩法腳本要先載。

## 一屆怎麼走

開賽前 5 天立榜（訊息一句、傳聞一條）→ 報名（付報名費，不退）→ 比賽日插彩旗，對手和圍觀的人到場 → 每一輪 `rounds[i]` 的前後各一小時，撞榜或撞場子上場；人不在算棄權 → 唱名發獎 → 隔天收榜。
那張圖當天有大事件（`evtBusy`、`revtOfMap`、`D.off()`、`window.CUP_OFF`）就停辦一屆，退報名費和押注。

## 登記：cupDef(id, D)

共用欄位：

| 欄位 | 說明 |
|---|---|
| `n` `map` `where` | 名字、地圖、地點的說法 |
| `site` `game` | 用哪個場子（`BX.S`）、哪個玩法（`BX.G`） |
| `at: [季, 日]` | 一年一次的日子（季 0–3，日 1–30） |
| `fest` | 搭哪個節慶（有就不另外登記節曆；沒有就自動推進 `FEST_EXTRA`） |
| `fee` | 報名費（兩） |
| `fmt` | `'ko'` 淘汰賽（八人三輪）、`'race'` 競速賽（兩組預賽各取前二、四人決賽）、`'chip'` 籌碼賽（六人一桌、100 枚、12 手） |
| `rounds` | 每一輪開始的分鐘（一天內，0–1439）；ko、race 三個，chip 一個 |
| `stay` | 只給 chip：一桌最長坐多久（分鐘，預設 180；別跨過半夜） |
| `foes` | 對手 `{ n, s 強度 1–9, look, say, id?, site? }`；ko、race 要 7 個以上、chip 5 個以上；每一屆照年份種子抽 7（chip 抽 5）個加你，有東道主一定在表上 |
| `host` | foes 裡哪一個是東道主，你報名時讓出位子（-1 沒有） |
| `prize` | `{ gold: [冠, 亞, 季], cup: 獎盃家具 id, title: 稱號, rep: [勢力, 點], fav: [鎮, 點] }` |
| `calls` | 哪幾張圖的人用稱號叫你（預設 `[map]`） |
| `board` `flags` `wait` `crowd` | 榜的格子、彩旗 `[x, y, 顏色 0–3]`、對手等候的格子、圍觀的人 `[x, y, 稱呼, 台詞, look]` |
| `need(k)` | 擋人：回傳字串就不給（k = `'sign'` 報名、`'play'` 上場） |
| `meS()` | 你的強度（給押冠軍的勝率算法；沒給當 5） |
| `beat` | 勝了的動詞（「灌倒了」「跑贏了」） |
| `off()` | 回傳停辦理由字串就停辦這一屆 |
| `betMax` | 押冠軍上限（預設照場子的大注） |

foes 沒給 `id` 的，底會替他登記一個 `cup_<id>_f<序>` 的 DEF；有 `site` 的，比賽日那個場子會說「他去比賽了」（東道主除外）。

### 例一：淘汰賽（照抄改名字）

```js
cupDef('xx', {
  n: '某某會', map: 'wild', where: '某地', site: '某場子', game: '某玩法', at: [2, 10], fee: 5, fmt: 'ko',
  rounds: [600, 720, 840], beat: '贏了',
  foes: [{ n: '張三', s: 3, look: { head: 'cap', cloth: '#5a4a3a' }, say: '「來。」' } /* …共 7 個以上 */],
  prize: { gold: [50, 20, 10], cup: 'cup_xx', title: '某王', fav: ['huiyao', 2] },
  board: [10, 10], flags: [[9, 10, 0], [11, 10, 1]], wait: [[8, 12], [9, 12]], crowd: []
});
BX.G.某玩法.cupDuel = function (foe, done, ctx) { /* 開你的面板；打完叫 done(true 或 false) */ };
cupTrophyDef('cup_xx', 'cup_t_xx', { n: '某某獎盃', o: O.某物件, comfort: 3, t: '一句說明' });
```

### 例二：競速賽

```js
cupDef('yy', { …, fmt: 'race', rounds: [840, 900, 960], meS: () => 5 });
BX.G.某玩法.cupSim = (field, rng) => /* 對手之間：回傳名次（field 的序號陣列） */;
BX.G.某玩法.cupRun = function (field, done, ctx) { /* field 裡 {me:1} 是你；跑完叫 done(名次序號陣列) */ };
```

### 例三：籌碼賽（底自己開面板，玩法只要有 play）

```js
cupDef('zz', { …, fmt: 'chip', rounds: [1230], stay: 120,
  foes: [{ n: '某人', s: 5, style: 'steady' /* steady 穩押、wild 押冷門、follow 跟手氣旺的 */ }] });
BX.G.某玩法.cupFix = (out) => /* 從一手的結果取出「同桌開同一個」要固定的部分 */;
```

## 玩法要給的鉤子

| 鉤子 | 誰用 | 簽名 |
|---|---|---|
| `cupDuel(foe, done, ctx)` | ko | 你那一場；`done(bool)` |
| `cupRun(field, done, ctx)` | race | 你那一組；`done(order)` |
| `cupSim(field, rng)` | race（可選） | 對手那一組怎麼跑出名次；沒給照強度加運氣 |
| `cupFix(out)` | chip（可選） | 同桌開同一個結果 |

`ctx = { D, c, r 第幾輪, rn 輪名 }`。玩法面板請擋住 Esc（中途不能逃），用數字鍵、方向鍵、Enter 都能玩。

## 其他可以叫的

- `cupSign(id)`、`cupBet(id, 對手序號, 兩)`、`cupPlay(id)`、`cupBoard(id)` 開榜。
- `cupTitles()` → `[[D, 稱號]…]`；`cupCall()` 招呼時的稱號；`cupCallAdd(fn)` 加一個稱號來源（fn 回傳字串或空）。鍛劍大會的 `tnTitle`、北山的「角抵手」都已經走這裡（boxi_beishan.js 原本自己包 greetLine 的那一行拿掉了）。
- `cupTrophyDef(家具 id, 物品 id, d)`：家具（買不到）＋背包裡那件；沒宅子先揹著，買了宅子自動收進家裡。
- `G.draw` 新增可選 `A.unit`（骰寶面板的單位字，籌碼賽給「枚」）。

## 存檔

`S.cup = { cur: { 大賽 id: 這一屆的進度 }, hist: [{ id, y, place }]（上限 40，place 0＝棄權）, won: { 大賽 id: 冠軍次數 } }`；缺了自動補，收榜只留 hist。

## 測試鉤

- `cupGo(id, 'post' | 'day' | 輪次)` 把時間撥到立榜日上午、比賽日清晨或某一輪開始。
- `cupMine(id, 結果)` 直接塞你那一場。
- `window.CUP_WIN = (a, b, r) => 贏的那個`、`window.CUP_ORDER = [[…], …]` 指定對手之間的結果。
- `window.CUP_OFF = true` 停辦；`window.CUP_RUN = 'smart' | 'mash' | 'idle'` 驛傳自己跑。
- 測試：`cd v2/tests && node cup.js`。

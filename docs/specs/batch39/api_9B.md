# 9B 勢力差事與勢力事件：介面

檔案（都在 `v2/js/`，index.html 裡排在 child.js 前面）：

| 檔 | 內容 |
|---|---|
| `art_facq.js` | 物件 7050 差事牌 `O.FQ_BOARD`、7051 差事記號 `O.FQ_MARK`、7052 事件擺設 `O.FE_PROP`、7053 事件燈火 `O.FE_GLOW`（亮光） |
| `facq.js` | 差事的底：牌子、樣板、接／做／交、右欄、追蹤、勢力面板 |
| `face.js` | 事件的底：排程、擺設與臨時的人、頭上的鈕、痕跡（價錢、貨、哨兵） |
| `facq_base.js` | 第一批內容：破曉、天星、黑水各 5 件差事樣板，牌子，6 件事件 |

第二波加內容只動 `facq_base.js`（或另開一個檔，排在它後面），不用改 facq.js / face.js。

物件樣子：`FQ_MARK_V = { post, stall, door, hurt, tea, lamp, sacks, stake }`；`FE_PROP_V = { dummy, tent, wagon, crate, mat, cargo, rack, pot }`；`FE_GLOW_V = { fire, lamp }`。facq_base.js 裡 `feP('wagon')` 會回 `[O.FE_PROP, 樣子]`。

## 一、勢力

`fqFac(f, { n, ic, rep(), add(n, why) })`。FAC 裡有的勢力（dawn、star）不用登；黑水盟用 hsRep／hsRepAdd 登成 `'hs'`。
`fqRepOf(f)`、`fqRepAdd(f, n, why)`：讀、加這家的聲望。`fqName(f)`：名字。

## 二、差事樣板

```js
fqTpl('d_wood', { f: 'dawn', n: '砍柴', kind: 'give', w: 2, min: 0, days: 2, pay: 12, rep: 1,
  say: '「營裡柴不夠了，送五捆來。」',
  gen: (c) => ({ item: 'wood', need: 5, title: '送五捆柴' }) });
```

| 欄 | 意思 |
|---|---|
| `f` | 哪一家 |
| `n` | 牌上的名字 |
| `kind` | `at` 到某處做事、`kill` 打倒幾隻、`give` 交東西、`carry` 帶東西到另一塊牌子、`lead` 帶一個人回牌子 |
| `w` | 擲到的權重 |
| `min` | 聲望至少多少才能接 |
| `days` | 幾天內要交（逾期或放棄扣 1 點聲望） |
| `pay` / `rep` | 給多少銀兩、加多少聲望 |
| `gift` | 交差時另外給的東西 `[id, n]` |
| `foe` | 交差時扣別家的聲望，例 `{ hs: 2 }` |
| `say` / `note` / `doneLine` | 管事說的話、牌上的說明、做完那一句（≤72 字） |
| `act` / `hrs` / `prof` / `fat` | at 種類：撞記號時做什麼、要幾小時、加哪一門熟練、累多少 |
| `mk` | 記號的樣子（FQ_MARK_V） |
| `pick` / `pickText` | 撞記號時的選擇，例 `[['好好講', (q) => …], ['嚇唬他', (q) => …]]`；做完呼叫 `fqDone(q, 一句話)` |
| `dawnEnd` / `night` | 守到 05:00；只能入夜做 |

`gen(c)` 回傳這一件的變數 `t`，接下以後存在 `q.t`：

- `c.pick(陣列, j)`：照當天的種子挑一個，j 不同就擲另一顆；`c.r(j)` 是 0–1 的數。
- 常用欄位：`title`、`where`、`pay`（蓋過樣板的）、`need`、`item`（give／carry）、`to`（carry 的目的地牌子 id）、`dep`（押金）、`st`（帶的東西掛記號，例 `'hs'`）、`ambush`（換圖可能遇劫）、`foes`（kill 種類算哪幾種 FOE）、`go`（追蹤箭頭指哪：`{ m, x, y, n }`）。
- 依牌子在哪換地點：at 種類用 `fqAt(c, [[圖, x, y, 名], …], 記號)`，在哪張圖的牌子接，就用那張圖的那一處。其他欄位要跟著換的用 `loc: { 牌子的圖: { 要蓋的欄位 } }`（見 `d_den`）。
- 找另一塊牌子：`fqOther(f, 排除的 id, c.r(3))`（不挑 far 的牌子）。

## 三、差事牌

```js
fqBoard('dawn_zx', { f: 'dawn', m: 'zhenxi', who: 'zx_dawnsgt', n: '鎮西破曉營' });   // 掛在人身上：頭上多一顆「破曉軍團的差事」
fqBoard('dawn_hy', { f: 'dawn', m: 'wild', x: 86, y: 19, n: '灰窯衙門外' });          // 地上一塊牌子（O.FQ_BOARD）
```

`far: 1`：只能交差、不當送貨的目的地（新手走不到的地方）。

## 四、事件

```js
feDef('fe_market', { f: ['star'], n: '趕集', w: 1, days: 2,
  what: '天星在城外擺了一天集，價錢便宜一成。', rumor: '天星城外在擺集',
  at: { zhenxi: [76, 40] },
  props: [[-1, 0, ...feP('crate')], [1, 0, ...feP('mat')]],
  crew: [['smk', 0, 1, { n: '擺集的夥計', role: '趕集', lines: ['「便宜賣，便宜賣。」'] }]],
  start: (ev) => [{ k: 'price', shop: feShop('star', ev.m), mult: 0.9 }],
  acts: (ev, e) => e.def.startsWith('fe_smk') ? [{ label: '幫忙吆喝', extra: '1 小時・天星聲望 +1',
    fn: (ev) => { feBusy(ev, 60, '吆喝', () => { fqRepAdd('star', 1, '幫忙擺集'); ev.res = 'help'; }); return ''; } }] : [],
  end: (ev) => ({ line: `${feMapN(ev.m)}的集散了。`, fx: [] }) });
```

| 欄 | 意思 |
|---|---|
| `f` | 牽涉哪幾家（第一家當傳聞與天下圖的名字） |
| `at` | 能開在哪幾張圖、錨點 |
| `ok(d, m)` | 另外的條件 |
| `props` | `[[dx, dy, 物件, 樣子], …]` 或 `(ev) => […]`，可以有 null |
| `crew` | `[[代號, dx, dy, DEF 欄位], …]`，會做成 `fe_<代號>_<圖>`，記在 `FE_IDS`（evt_feud.js 也有 `fe_` 開頭的 DEF，別撞名） |
| `acts(ev, e)` | 這個人頭上的鈕 `[{ label, extra, dis, cls, fn(ev, e) → 一句話 }]`，最多 4 顆 |
| `use(ev, i, x, y)` / `hint(ev, i)` | 撞第 i 件擺設 |
| `start(ev)` | 事件期間的痕跡 |
| `end(ev)` | `{ line, fx }`；`ev.res` 是玩家怎麼插手的，沒插手是 null |

痕跡（fx，到期自己還原，讀檔照樣在）：

- `{ k: 'price', shop, mult, days }`：那家店的價錢乘幾成。
- `{ k: 'stock', shop, id, n, p, days }`：店裡多一樣貨。
- `{ k: 'guard', f, m, days }`：那張圖多一個這家的哨兵。

`feShop(f, m)`：這張圖上這家的店。`feBusy(ev, 分鐘, 名, fn)`：要花時間的事。

排程 `FE_CFG = { first: 7, gap: [4, 7], max: 2 }`：第 7 天起每隔 4–7 天開一件，同時最多 2 件，同一張圖最多 1 件；不跟大事、這一區的事、節慶搶同一張圖。

## 五、存檔

- `S.fq = { d, of, took, seen, n }`，接下的差事在 `S.quests`（`kind: 'fq'`）。
- `S.face = { day, next, seq, on, hist, fx }`。
- 舊檔沒有這兩個欄位，讀進來自己補。

## 六、測試鉤

| 鉤 | 用途 |
|---|---|
| `window.FQ_AMBUSH` | 押貨換圖遇劫的機率，預設 0.25 |
| `window.FE_OFF` | 關掉事件排程；`ACT_FAST` 底下預設不排，要排就設 `window.FE_RAND` |
| `window.FE_FORCE = { id, m }` | 下一個清晨直接開這一件 |
| `feStart(id, m)` | 馬上開一件 |
| 測試 | `v2/tests/facq.js`、`v2/tests/face.js`。新的樣板、事件會自動被這兩支走過一遍（每件做完並交差；每件事件在每張圖開一次並確認不擋路） |

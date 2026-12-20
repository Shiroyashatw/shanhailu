# 3A 委託榜的介面（給第二波 3B、3C）

程式在 `v2/js/qboard.js`（載在 `trip_fix.js` 之後、`child.js` 之前）。你的檔要載在它後面。規則還是 `quest.js` 的；這裡只講怎麼接。

## 十塊榜

`QB_BOARD[榜]`，榜的代號沿用上一批 `YX_B` 的鍵：

| 代號 | 鎮名 n | 圖 m | 大區 region | town（有人緣的鎮） | fac（沒人緣的鎮，交付加這家聲望） | cap 最多貼幾張 |
|---|---|---|---|---|---|---|
| yx_hy | 灰窯鎮 | wild | xs | huiyao | — | 6 |
| yx_dy | 渡陰關 | guandao | xs | duyin | — | 6 |
| yx_zx | 鎮西城 | zhenxi | xs | zhenxi | — | 6 |
| yx_zb | 鎮北城 | zhenbei | bs | zhenbei | — | 6 |
| yx_zd | 鎮東城 | zhendong | ds | zhendong | — | 6 |
| yx_zn | 鎮南城 | zhennan | ns | zhennan | — | 6 |
| yx_qq | 青丘鎮 | qingqiu | ns | null | huli | 5 |
| yx_kl | 破曉前線 | kunlun | kl | null | dawn | 5 |
| yx_hs | 黑水渡 | heishui | hn | null | hst | 5 |
| yx_qg | 奇肱國 | qigong | hw | null | qianji | 5 |

每筆還有 `x, y`（榜那一格）、`big`（是不是城）。一張圖最多一塊榜。

- `qbAt()`：人站的這張圖的榜代號，沒有＝`null`。
- `qbBoardOfQ(q)`：這張委託是哪塊榜發的（`q.bd`，沒有就照 `q.town` 找）。
- `qbTo(q)`：送貨送到哪塊榜（`q.to` 可以是榜代號，也可以是 quest.js 舊的鎮代號）。
- `boardPanel()`：開人所在那塊榜的面板。

## 五種類型

`QB_TYPE = { kill: '討伐', bounty: '懸賞', collect: '收購', deliver: '送貨', dun: '地城' }`。`qbTypeOf(q)` 歸類：
`q.qbType` 有寫就照它；地城委託（`q.yx`）、固定清理（古窯清理、祭窟巫祝）→ `dun`；`collect`、`deliver`、`bounty` 照 `q.kind`；其餘（kill、動態地點的 clear、pxkill、tide、鎮西的固定懸賞）→ `kill`。
類型圖示：`qbIco('kill'|'bounty'|'collect'|'deliver'|'dun'|'all')`，16×16 的 data URL。格子用的 12×12：`qbIco('pin'|'road'|'due'|'pay'|'dep'|'prog'|'heart'|'lock')`。

## 一個上限

- `qbHeld()`：手上算張數的委託（`active` 或 `done`、沒有 `giver`、不是勢力差事、不是獸潮、不是懸賞）。
- `qbMax(榜)`：有人緣的鎮 `questMax(town)`，其餘 3。
- `qbFullWhy(榜)`：滿了回「手上已滿 3／3」，沒滿回 `''`。`questTake(q)`（沒有 giver 的）與 `yxTake` 已經會擋；你自己另寫的「接」要先問它。

## 3B：往榜上貼委託 `qbGenAdd(fn)`

```js
qbGenAdd((bid, today) => bid === 'yx_zb' ? [ {委託}, … ] : []);
```

- 每塊榜每天清晨換一次：玩家當天第一次看那塊榜時叫你（`S.qb.d[榜]` 記哪天貼過），舊的「還沒接的」先撕掉，再照你回的貼上去。手上已接的不動。
- 這塊榜已經有的（quest.js 的、地城委託）先算，超過 `QB_BOARD[榜].cap` 的不貼：要多貼就排在前面。
- 回傳的委託物件就是 `quest.js` 的委託（kill／collect／deliver），貼上去時補 `id`（'qb…'）、`town: 'qb'`、`bd: 榜`、`status: 'open'`、`prog: 0`、`fixed: false`；沒人緣的鎮再補 `fm: 1`（酬勞不乘人緣倍率）。你要給的欄：

| 欄 | 必要 | 意思 |
|---|---|---|
| kind | 是 | 'kill'、'collect'、'deliver' |
| title | 是 | 名稱，8 字內（「獵殺」「收購」開頭兩個字畫面上會拿掉） |
| need | 是 | 幾隻／幾份／1 |
| reward | 是 | 酬勞（兩）；交付時照 quest.js `questReward` 乘議價、人緣倍率 |
| due | 是 | 第幾日前（`today + 天數`） |
| enemy | kill | 怪的代號（`FOE` 的本種；精英也算） |
| item | collect | 東西的代號 |
| to、deposit | deliver | 送到哪塊榜（榜代號）、押金 |
| why | 否 | 由來一句，24 字內 |
| where | 否 | 去哪（地名，7 字內最好；長的會截、全文在提示框） |
| hrs | 否 | 來回幾小時（有就多一格「來回 N 時」，行囊單照它算） |
| risk | 否 | 險度 0 穩、1 吃力、2 凶險；沒有就不畫色點 |
| ic | 否 | 對象圖示的網址；沒有照 quest.js `qIcon` |
| qbType | 否 | 要歸到別的類型才寫 |

- 進度、判定、交付全走 quest.js：kill 由 `KILL_HOOKS` 記數到 `status: 'done'`；collect 交付時收走東西；deliver 接下扣押金給包裹。
- 交付：`questReady(q)`（討伐、收購辦成了任何一塊榜都收；送貨要站在 `qbTo(q)` 那張圖上），`questClaim(q)`：給錢、加發榜那塊的人緣（`qbRepAdd`：有人緣的鎮加人緣，沒有的加 `QB_BOARD[榜].fac` 的聲望）。
- 逾期：接了沒辦成的，過期隔天清晨撕（`qbDaily`；送貨押金沒收、包裹收回）。
- 指路：送貨到榜代號已接好（`gdQuestGo`）；討伐、收購指哪裡請寫 `where` 並自己包 `gdQuestGo`（現成的只認灰窯原的 `QG.where`）。

## 3C：加一列 `qbRowAdd(fn)`

不用接、另有按鈕的列（懸賞）、置頂的列（自己的懸賞令）都用這個。`fn(bid)` 每次畫面更新都叫，回這塊榜要多畫的列：

```js
qbRowAdd((bid) => [{
  key: 'bt:abc',          // 這塊榜上唯一
  type: 'bounty',         // 五種之一：決定清單左邊的類型圖示與上面那排的數字
  ic: 頭像網址, name: '黑鬚韓',   // 8 字內
  risk: 2,                // 0–2 或 null
  due: '5 天', pay: '120 兩',      // 清單那一列的期限、酬勞（已經是字）
  why: '劫了三趟鹽車。',   // 由來一句（24 字內，可省）；whyTip：滑上去看的全文（可省）
  cells: [                // 內容卡那排格子，每格 12 字內；規矩寫在 tip
    { ic: 'pin', n: '最後出沒', t: '灰窯原・東北', tip: '走近了才看得到人。' },
    { risk: 2, n: '險度', t: '凶險', tip: '' },            // risk 有值就畫色塊，不畫 ic
    { ic: 'pay', n: '賞銀', t: '120 兩', rep: qbIco('heart'), tip: '…' }   // rep：數字後面的小圖示
  ],
  kb: { id: null, hours: 6 },   // 行囊單（id 是 TP_DUN 的地城，或 null）；可省
  btn: { label: '追蹤', act: 'main', tip: '不用接：誰打倒誰領。', dis: false, go() { … } },   // 主按鈕；可省（自己的懸賞令就不給）
  drop: null,             // 小的第二顆鈕，同 btn 的形狀；可省
  held: false, ready: false,    // 已接（左邊黃條）、可交（綠條＋右上角綠三角）
  pin: 1                  // 置頂：排最上面，換到哪個類型都看得到
}]);
```

- `btn.act` 用 `'main'`（`'take'`、`'claim'` 也接到同一顆）。按下去叫 `go()`；`dis: true` 時按鈕變暗，按下去在訊息列印 `tip`（所以 `tip` 要寫「為什麼不行」）。`go()` 回一個字串就把選取移到那個 key。
- 數字鍵：主按鈕是 1、第二顆是 2。
- 懸賞不佔手上的張數：只要不放進 `S.quests`、或 `qbTypeOf(q) === 'bounty'`，`qbHeld()` 就不算。
- 交信物：把列標 `ready: true`，`btn` 寫成「交付」、`go()` 裡收信物給錢；要判斷站在哪塊榜用傳進來的 `bid`。

## 測試

`v2/tests/qboard.js` 第八段用一筆假的委託（青丘的討伐）、一筆假的懸賞列、一筆置頂列各接了一次：照它寫你們的測試就接得上。

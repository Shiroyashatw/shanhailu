# V2-9C 勢力建築共用件：給第二波用的介面

檔：`v2/js/art_facdress.js`（圖）、`v2/js/facdress.js`（套用）。兩支都在 `index.html` 的 `child.js` 前面；第二波的檔排在它們後面就能直接叫。
（總設計寫的檔名是 `art_fac.js`，但那支早就是 V2-DC 的鴉巢圖，所以圖另開 `art_facdress.js`。）

## 有哪幾家

`FDS_ORDER`：`dawn` 破曉營、`star` 天星商號、`heishui` 黑水盟、`warlord` 白虎軍、`xuanwu` 玄武軍、`zhuque` 朱雀軍、`qinglong` 青龍軍、`yanzhu` 炎祝部、
`sheri` 射日宗、`qianji` 千機閣（兩個都屬天工盟，各一組）、`wanshen` 萬神教、`beihai` 北海冰部、`crow` 鴉衛、`huangu` 換骨樓、`yaobang` 窯幫、
`shikui` 屍傀門、`gumu` 蠱母堂、`qiongqi` 窮奇寨、`heshou` 合獸門、`yinwu` 飲霧宗。

`FDS_SET[家]`：`{ n 名稱, emb 徽記, cloth 旗面色, trim 鑲邊色, flag 旗形, lamp 燈形, light 夜裡光色 'r,g,b', glow }`。

## 每家有的件

| 件 | 物件 | 說明 |
|---|---|---|
| 旗 `flag` | `FDS_ID[家].flag`（16×32，擋路） | 兩格擺動；起風二級以上、大雨、暴雪換大擺那張（自動） |
| 燈 `lamp` | `FDS_ID[家].lamp`（16×32，擋路，光 3.4 格） | 夜裡的光是這家的顏色 |
| 標誌物 `mark` | `FDS_ID[家].mark`（擋路） | 兩種：`OVAR[格] = 0／1`；撞上去說這是什麼（`FDS_MARK[家][2]`） |
| 立牌 `post` | `FDS_ID[家].post`（16×32，擋路） | 兩根木樁頂著門額；沒有門楣可掛的地方用 |
| 門額 | 不是物件 | 畫在門那一格的門楣上（`FDS_PLQ_AT`，套用時登記） |
| 徽紋、色帶 | 不是物件 | 畫進地表：門外兩格為中心 3×3 的石框徽紋；朝南的屋子牆腳一條色帶 |

物件代號另有常數名 `O.FDS_<家>_<件>`，例如 `O.FDS_DAWN_FLAG`、`O.FDS_HEISHUI_LAMP`。代號 7100–7199（第 i 家 7100+5i 起四個）。

## 套一整組到一棟屋子：`facDressAdd(site)`

```js
// 載入時叫一次就好：那張圖之後每次蓋好都會自己擺上
facDressAdd({ fac: 'yanzhu', map: 'yanzhou', door: [32, 37], b: 'yzu_camp' });
```

- `fac` 哪一家、`map` 哪張圖、`door` 門那一格 `[x, y]`。
- `b` 屋子的 BLD 代號：給了就照門在哪面牆算朝向；朝南的屋子另外畫牆腳色帶。
- `face` 朝向 `'n'|'s'|'e'|'w'`：沒有屋子（帳篷缺口、營門、棧橋）時要給，`door` 就當成「門的位置」。
- `slots: { flag: [[往外幾格, 往旁邊幾格], …], mark, mark2, lamp, post }` 換掉某件預設要試的位置（往旁邊的正向：朝南的門往西、朝北往東、朝東往南、朝西往北）；門前太擠時用。
- `flags: 2` 擺兩面旗（營門用）。`skip: ['lamp', 'mark2', 'post', …]` 不要哪幾件。
- 門那格是 `O.DOOR` 就畫門額；不是就擺立牌。
- 擺的規矩：空格、不是水、不在屋裡、不是任何一扇門外那一格、門直直出去三格留著、不是鎮民的站位／床／作息點、
  前面（朝外）兩格要走得通、不擺在割點上、擺了也不多出新的割點（不把路擠成一格寬、不把走得到的地方隔開）。一格不行換下一格，都不行就跳過那件。
- 擺了什麼看 `FDS_DONE[圖]`：`[{ site, face, put: { flag:[x,y], mark, lamp, mark2, post }, plaque }]`。

## 單擺一件：`facDressPut(家, 件, x, y, v)`

```js
// 在自己那張圖的 build 裡（或包在 MAPS[id].build 後面）：總壇正門兩側各一面炎祝部的旗、廣場一個火盆
facDressPut('yanzhu', 'flag', 40, 20); facDressPut('yanzhu', 'flag', 44, 20);
facDressPut('yanzhu', 'mark', 42, 24, 0);   // v：0 火盆、1 黑石
facDressPut('yanzhu', 'lamp', 46, 22);      // 燈會自己加光（光色照這家）
```

不查空格、不查擋路：自己挑好格子（記得跑 `reach`）。

## 直接拿圖畫（大件地標、面板）

- `fdsPlaque(家)`：16×14 的門額畫布。`fdsEmb(家, n)`：n×n 的徽記。
- `OBJSPR[FDS_ID[家].flag].v[0|1][0|1]`：旗的四張圖。

## 加一家

在 `FDS_SET` 加一筆、`FDS_MARK` 加兩種標誌物的畫法（`[寬, 高, [[名, 說明], [名, 說明]], (g, v, 幀) => {}]`）。
`FDS_ORDER` 照 `FDS_SET` 的順序：**新的一家加在最後**，代號才不會挪（最多 20 家，已滿；再加要另分代號段）。

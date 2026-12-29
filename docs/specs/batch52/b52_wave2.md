# 第 52 批第二波：第一波合併後的現況（M2、M5、P3、O3 都先讀）

第一波八項都已合進主線。下面是合併後才有的事實，跟各項說明衝突時以這裡為準。

## 檔案與載入順序（`index.html` 尾端）

`… race_fest.js → art_pc.js → love.js → pcreate.js → love_who.js → love_play.js → art_wed.js → wed.js → fix52.js → wed_life.js → child.js → input.js`；`love_item.js`、`wed_item.js` 在前面（`tune50_eco.js` 之前）。新檔插在它要包的檔之後、`child.js` 之前。

## 情緣（M1 `love_play.js`，字首 `lyp`）

- 是不是對象一律問 `lyIs(def)`／`lypIs(def)`（兩個現在一樣：被他斷了來往的 `lypX` 已收進 `lyIs`）。
- `LY_WHO[def]` 除了 `b52_M_common.md` 寫的欄位，多兩個可省的：`map`（DEF 沒寫 `map`、又不在灰窯原的人必填）、`dp`（每處邀約的二選一）。`ev.lines` 照原樣顯示，他說的話要自己加「」；其他欄位自動補引號。
- 頭上那一顆 `lypMain(e)`、展開那一圈 `lypOpts(e, atk)`（對話泡泡的第 5 層 `sub === 5`）、`lypPlay(e, 句子, 選項, done)` 播一段、`lypEnd(e)` 歸零且不再是對象、`lypRest(e)` 撐不住回家歇著。
- 每天頭一次說話 +8（`lypMeet`）；到了心數、時段對就先播場景（`lypScene`，一天最多一段），所以**撞對象不一定直接開出選項**。測試要量別的東西時，先把 `lyRec(def).lypE = { 2: 1, 4: 1, 6: 1, 8: 1 }`、必要時 `LYP.TALK = LYP.FEST = 0`（`tests/wed.js`、`tests/wedlife.js` 就是這樣做）。
- 同心結只能買（客棧老闆提過之後 30 兩）。

## 喜事（M3 `wed.js`，字首 `hun`）

- `S.hun = { d 對象, day 喜事日, wd 成親日, st 0–4 }`；回話讀 `LY_WHO[def].wed` 的 `yes no vow feast`，沒寫用通用句。
- 客人只從當張圖找：腐骨沼只湊得到 2 位、黑水渡約 4 位、青丘 3–4 位（M5 第 1 條處理）。

## 婚後（M4 `wed_life.js`，字首 `jia`）

- `S.jia`；`jiaSite(def)`、`jiaAt(def, x, y)`、`jiaPart(def)`。「家裡的事」展開用第 6 層（`sub === 6`）。成親日看 `S.ly.since`。
- 正在播情緣場景（`HEAD.on.lyp_p0`）或接著場景回話時，婚後那一層不插手。

## 捏人（P1 `pcreate.js` 字首 `pc`；P2 `art_pc.js` 字首 `pcx`）

- 流程：族 → 男女 → 樣子 → 名字（`P.name`）。稱呼用 `pcCall('you' | 'title' | 'young' | 'hero')`。
- `P.look` 有 `face`／`acc`／`outfit` 任一個才走新畫法；衣款男 `duan shan jin`、女 `ru duan jin`；配飾 `'' scarf band earring mole scar`。
- `tests/pcart.js` 有自己的基準 `pcart_base.json`：鎮民與舊存檔主角逐像素不能變。**有意**重畫時才 `V2=…/v2 node pcart.js --save`。

## 其他

- 新道具有 `useItem` 但不是吃的、藥、符時，要寫 `verb` 或加進 `USE_VERB`（`panel_char.js`），不然背包沒有「用」的鈕（O4 找到 13 樣漏的，已補）。
- 狀態列放不下時的收法在 `fix52.js`（`infoFit`）：縮成圖示的段，提示框只放被縮掉的字。
- 已知沒處理、不要順手改：根目錄 `js/wild_data.js:205`（舊版檔）。

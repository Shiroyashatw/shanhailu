# Windows 字型：文字框重疊（1129）

Windows 11 + 全域 Playwright 1.65 Chromium，標題頁 1280×720。

| 檔案 | 內容 |
|---|---|
| `before-title.png`／`after-title.png` | 修正前／後的畫面 |
| `before-title-boxes.png`／`after-title-boxes.png` | 同一畫面加上每段文字的文字框：紅框是和別段文字的框重疊（重疊超過 2px），綠框是沒有重疊 |

- 原因：這台電腦裝了 `NotoSansTC-VF.ttf`，它的文字框高 1.45em（上 1.16＋下 0.288）。e2e 用 Range 量的就是這個框，13px 的字框高約 19px，比 14px 的行高多出 5px，和上下行的框疊在一起。Linux 雲端沒有叫「Noto Sans TC」的字，落到框高約 1.16em 的後備字，所以不會疊。
- 字的筆畫本身沒有疊到（見 `before-title-boxes.png` 右欄屬性列：紅框疊在一起，字沒有碰到）。
- 修正（`css/style.css` 開頭）：用 `@font-face` 的 `local()` 加 `ascent-override: 101.6%`、`descent-override: 14.4%`，把文字框收到 1.16em，上下差不變，所以字還畫在原位；只有行高不是整數 px 的地方，上下各自進位後會差到 1px。沒裝這套字的電腦找不到 `local()`，照舊用後面的字型。
- 修正前標題頁 16 個文字框重疊，修正後 0 個。

## e2e（十七套，`e2e-dev02`、`e2e-dev03` 各自單獨跑）

| 套 | 修正前（`15b1986`） | 修正後 |
|---|---|---|
| e2e.js | 423/462 | 462/462 |
| e2e-dev04 | 87/92 | 92/92 |
| e2e-devcamp | 106/115 | 115/115 |
| e2e-devcraft | 131/140 | 140/140 |
| e2e-devcraft2 | 121/130 | 130/130 |
| e2e-devheal | 78/94 | 94/94 |
| e2e-devlaw | 154/162 | 162/162 |
| e2e-devroute | 111/122 | 122/122 |
| e2e-devsick | 97/109 | 109/109 |
| e2e-devtime | 136/142 | 142/142 |
| e2e-devwx | 166/176 | 176/176 |
| e2e-worldmap | 92/95 | 95/95 |
| e2e-dev01b／dev02／dev03／dev05／devdyn | 全過 | 全過 |
| 合計 | 1887/2024（137 項失敗，全是「文字無重疊」） | 2024/2024 |

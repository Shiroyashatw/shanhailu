# 紙娃娃單部件試驗 demo（trial-1part）

依據：`research/paperdoll/trial-1part/assets/layer-spec.json` trial-1part-1 @ 190fac4529b6e3790af71d8d215d0b8863a93af4（唯讀，不改）。

靜態頁 `index.html` + `paperdoll.js`，canvas 2D，不引用遊戲程式碼。可切方向 S/W/E/N（按鈕或方向鍵）、穿／脫上衣、三種範例色（褐 `#8c6a46`、靈藍 `#5a8cd2`、朱 `#d03a2c`，執行時直接從 layer-spec 的 `tint_formula.sample_palette` 讀取）。40×56 格以 ×8 整數倍顯示：`imageSmoothingEnabled = false` 加 CSS `image-rendering: pixelated`。

## 檔案

| 檔案 | 用途 |
|---|---|
| `index.html` | 頁面與控制項 |
| `paperdoll.js` | 圖層資料、CPU 染色、合成、UI；`window.paperdoll` 是給測試用的掛鉤 |
| `assets.js` | **產生檔**：`tools/build_assets.py` 從 `../assets` 產生，內含 `body_4dir.png`、`top_gray_4dir.png` 的原始 RGBA（base64）以及整份 layer-spec.json |
| `tools/build_assets.py` | `python3 tools/build_assets.py`（需要 Pillow） |
| `tools/test.js` | `node tools/test.js [--githack <完整 sha>]`（headless Chromium，需要 playwright）；會寫 `evidence/` |
| `evidence/` | tests.txt、截圖、疊圖 |

素材之所以內嵌成 RGBA 陣列：raw.githack 會把 PNG 301 轉到 raw.githubusercontent.com，canvas 因此被 taint，`getImageData` 就不能用。內嵌後頁面完全不讀跨域 PNG，同時也跳過瀏覽器的 PNG 解碼和色彩管理。

## 圖層資料結構

```js
spec.layers_bottom_to_top  →  LAYERS = [
  { z: 0, name: "body", sheet: <body_4dir RGBA 160×56>,     tint: false, anchor: [20, 52] },
  { z: 1, name: "top …", sheet: <top_gray_4dir RGBA 160×56>, tint: true,  anchor: [20, 52] },
]
```

- **layers**：依 `z` 由小到大畫，z0 身體（不染色），z1 上衣（染色）。脫掉上衣就是跳過 `tint: true` 的那層。
- **z**：上層直接覆寫下層（top over body）。上衣像素 alpha 只有 0 或 255：255 就把 RGB 寫上去，0 就不動，不做任何 alpha 混合。前臂／手在上衣圖裡已經挖空，所以會露出身體。
- **tint**：`true` 的圖層照下面的公式染色。
- **anchor**：`foot_point.cell_anchor = [20, 52]`，四個方向共用。每格都放在同一個原點（格子左上角 = 舞台左上角），不會依方向重新置中，所以腳底四向都在第 52 列、頭頂都在第 5 列。
- **frame 索引**：`spec.directions = ["S","W","E","N"]`，S=0、W=1、E=2、N=3，對應 sheet 第幾欄。來源矩形是 `x = index × 40, y = 0, 40×56`。測試也確認了 `frames/{body,top}_{D}.png` 和 sheet 對應欄位逐像素相同。

## 染色公式（multiply，以 127 為原色）

上衣灰階 `g`（R=G=B）配上色盤 RGB `C`，每個色道分開算：

```
g != 13 :  out = min(255, round(C * g / 127))
g == 13 :  out = (13, 12, 10) = #0d0c0a   // 外框例外：不染色
```

灰階 55／90／168 分別是深影、陰影、亮部，127 就等於色盤原色。整個計算在 CPU 上逐像素做，沒有用 canvas blend mode 或 filter。

## 測試

`node tools/test.js` 會把 `research/paperdoll/trial-1part/` 架成本機同源 http 服務，參考值由測試程式自己從 `assets/frames/*.png` 和公式另外算一次（不呼叫 demo 的染色函式）。檢查 (a) 對位、(b) 染色、(c) ×8 截圖無中間色、(d) 與 `composite_preview_alpha.png`／`composite_preview.png` 逐像素比對。加 `--githack <sha>` 時會另外開啟 githack 預覽、點過中介頁，確認 canvas 沒被 taint，且輸出和本機一致。結果在 `evidence/tests.txt`。

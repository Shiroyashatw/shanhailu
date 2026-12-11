# 紙娃娃試驗 demo（trial-1part v2）

依據：`research/paperdoll/trial-1part/assets-v2/layer-spec.json` trial-1part-v2 @ ce2f4fe345ce3b43f59577debd0ff7a0f3a37884（唯讀，不改）。

靜態頁 `index.html` + `paperdoll.js`，canvas 2D，不引用遊戲程式碼。可切：

- 方向 S / W / E / N（按鈕或方向鍵）
- 臉 A / B（B 有腮紅）
- 髮型 A / B：前髮＋對應後髮一起換（A 的後髮是空層，正常）
- 髮色 4 種（layer-spec `sample_tints.hair`）：ink_black `#403836`、chestnut `#7a4e30`、frost_white `#c8c4bc`、spirit_blue `#5a8cd2`
- 上衣穿／脫，3 色（`sample_tints.top`）：brown `#8c6a46`、spirit_blue `#5a8cd2`、vermilion `#d03a2c`

40×56 格以 ×8 整數倍顯示：`imageSmoothingEnabled = false` 加 CSS `image-rendering: pixelated`。

v1（trial-1part-1，只有身體＋上衣）的素材仍在 `../assets/`，v1 證據移到 `evidence/v1/` 作對照；demo 與測試只跑 v2。

## 檔案

| 檔案 | 用途 |
|---|---|
| `index.html` | 頁面與控制項 |
| `paperdoll.js` | 圖層資料、CPU 染色、合成、UI；`window.paperdoll` 是給測試用的掛鉤 |
| `assets.js` | **產生檔**：`tools/build_assets.py` 從 `../assets-v2` 產生，內含 8 張 `*_4dir.png` 的原始 RGBA（base64）與整份 layer-spec.json |
| `tools/build_assets.py` | `python3 tools/build_assets.py`（需要 Pillow） |
| `tools/test.js` | `node tools/test.js [--githack <完整 sha>]`（headless Chromium，需要 playwright）；會寫 `evidence/` |
| `evidence/` | v2 的 tests.txt、截圖、疊圖；`evidence/v1/` 是 v1 舊證據 |

素材內嵌成 RGBA 陣列的原因：raw.githack 會把 PNG 301 轉到 raw.githubusercontent.com，canvas 因此被 taint，`getImageData` 就不能用。內嵌後頁面不讀任何跨域 PNG，也跳過瀏覽器的 PNG 解碼與色彩管理。

## 圖層資料結構

```js
LAYERS = {                       // 槽名 = layer-spec 的 layers 鍵
  body:       { tint: null,   sheet: v => "body",               anchor: [20, 52] },
  face:       { tint: null,   sheet: v => "face" + v.face,      anchor: [20, 52] },  // faceA / faceB
  hair_back:  { tint: "hair", sheet: v => `hair${v.hair}_back`,  anchor: [20, 52] }, // hairA_back（空）/ hairB_back
  hair_front: { tint: "hair", sheet: v => `hair${v.hair}_front`, anchor: [20, 52] }, // hairA_front / hairB_front
  top:        { tint: "top",  sheet: v => "top", optional: "wearTop", anchor: [20, 52] },
}
Z_ORDER = spec.z_order_bottom_to_top   // 每個方向的 layers 陣列（由下到上），程式裡不寫死
```

- **layers**：某方向要畫哪些槽、什麼順序，完全照 `Z_ORDER[dir]` 迭代。上衣脫掉就跳過 `top`。`composite()` 會回傳實際塗的 `order` 與每個像素屬於哪一層的 `owner`，測試拿來跟 layer-spec 比對。
- **z**：陣列索引就是 z（0 = 最底）。上層直接覆寫下層：來源 alpha 255 就寫 RGB，0 就不動，不做 alpha 混合（素材 alpha 只有 0／255）。
- **tint**：`null` 不染色（身體、臉，固定色）；`"hair"` 用髮色（前髮、後髮同一色）；`"top"` 用上衣色。
- **anchor**：`anchor.foot_point = [20, 52]`，四向共用同一原點：格子左上角＝舞台左上角，不依方向重新置中。腳底四向都在第 52 列，光頭頭頂第 5 列（頭髮可高出光頭，最高到第 1 列）。
- **frame 索引**：`spec.directions = ["S","W","E","N"]`，S=0、W=1、E=2、N=3，對應 sheet 第幾欄；來源矩形 `x = index × 40, y = 0, 40×56`。測試確認 `frames/{層}_{D}.png` 和 sheet 對應欄位逐像素相同。

## 各方向的疊圖順序（引用 layer-spec `z_order_bottom_to_top`）

| 方向 | 由下到上 |
|---|---|
| S | hair_back < body < top < face < hair_front |
| W | hair_back < body < top < face < hair_front |
| E | hair_back < body < top < face < hair_front |
| N | body < top < hair_front < hair_back（**不畫臉**；馬尾最靠近觀者，所以後髮在最上） |

- **N 不畫臉**：N 的 z-order 沒有 face；而且 faceA／faceB 的 N 幀本身就是空的。
- **W = mirror(E)**：以第 20 欄為軸，`x_W = 40 - x_E`（第 20 欄對到自己，E 的第 0 欄沒有對應）。素材本身已經是鏡像關係，demo 直接讀 W 那一欄，不在執行時翻轉；測試逐像素確認合成後 W 與鏡像的 E 差異為 0。

## 染色公式（multiply，127 為原色）

灰階 `g`（R=G=B，只有 13／55／90／127／168）配上色 RGB `C`，每個色道分開算：

```
g != 13 :  out = min(255, round(C * g / 127))
g == 13 :  out = (13, 12, 10) = #0d0c0a   // 外框例外：不染色
```

55 深影／線、90 陰影、127 原色、168 亮部。整個計算在 CPU 逐像素做，沒有用 canvas blend mode 或 filter。

## 測試

`node tools/test.js` 會把 `research/paperdoll/trial-1part/` 架成本機同源 http 服務。參考值由測試自己從 `assets-v2/frames/*.png`、檔案裡的 layer-spec.json（不是 demo 內嵌那份）和公式另外算一次，不呼叫 demo 的染色函式。涵蓋 2 臉 × 2 髮 × 4 髮色 × （脫＋3 上衣色）× 4 向 = 256 組：

- (a) 對位：合成與參考逐像素相同、最佳位移 (0,0)、各層單獨畫的不透明位置與來源一致、腳底第 52 列、上衣第一列填色／下擺列符合 `coverage_rules_for_checks`
- (b) 染色：前髮、後髮、上衣逐像素符合公式，外框 #0d0c0a；身體、臉與來源相同
- (c) N 沒有臉；各方向實際塗層順序＝layer-spec
- (d) W 與鏡像 E 差異為 0
- (e) ×1/2/3/4/8 截圖與合成逐像素相同、沒有中間色
- (f) 依 `combo_preview_legend.txt` 排成 4×8 格，與 `combo_preview_alpha.png`（RGBA）、`combo_preview.png`（底色 #3c4248）、`combo_preview@8x.png` 逐像素比對
- (g) 加 `--githack <sha>`：開啟該 sha 的 raw.githack 預覽、點過 “Open the page” 中介頁，確認 canvas 沒被 taint，256 組輸出與本機一致

`coverage_rules_for_checks.crown_rows_must_be_hair` 的判定方式 layer-spec 沒有寫明，測試沒有自行解讀，未納入。結果在 `evidence/tests.txt`。

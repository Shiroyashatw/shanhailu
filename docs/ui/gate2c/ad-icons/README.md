# AD 互動選單圖示（定稿摘要）

來源：AD 工作區 `/workspace/shanhailu-art/ui-icons-interact/final/`（本資料夾是原尺寸複本，不含 @4x；放大版與候選版留在 AD 工作區）。`manifest.json` 是檔名對照；`final_sheet.png` 是總表（左：×4 三態；右：×1 實際大小）。程序化繪製（Python＋Pillow），非 PixelLab 產出，日後若改用 PixelLab 大量產圖可能有風格差。

## 清單（14 個）

| 名稱 | 中文 | 層 | 系列 | 尺寸 | 狀態檔 |
|---|---|---|---|---|---|
| talk | 對話 | 1 | general | 32 | normal／hover／disabled |
| trade | 交易 | 1 | general | 32 | 同上 |
| look | 查看 | 1 | general | 32 | 同上 |
| hand | 下手 | 1 | danger | 32 | 同上 |
| steal | 偷 | 2 | danger | 32 | 同上 |
| rob | 搶 | 2 | danger | 32 | 同上 |
| attack | 攻擊 | 2 | danger | 32 | 同上 |
| back | 返回 | 0 | general | 24 | 同上 |
| close | 關閉 | 0 | general | 24 | 同上 |
| craft | 製作 | 1 | general | 32 | 同上 |
| service | 服務 | 1 | general | 32 | 同上 |
| enter | 進入 | 1 | general | 32 | 同上 |
| pick | 撬鎖 | 2 | danger | 32 | 同上 |
| drug | 蒙汗藥 | 2 | danger | 32 | normal／hover／disabled／**on**／**on_hover** |

檔名：`icon_<名稱>_<狀態>.png`（蒙汗藥開啟態：`icon_drug_on.png`、`icon_drug_on_hover.png`）。

## 使用規則（mumi／AD）
- **一般**：放深底。**按下**：用一般版放 **#2e2e2e** 底。
- **hover**：用墨色版放 **#f4f4f4** 底。
- **停用**：用 disabled 版（已內建低彩度與斜線）；**不加透明度**；底 #1c1c1c。
- 徽章（⚠、數量章等）疊在圖示上最多 **2px**。
- 透明邊 1 格、透明像素 RGB＝0；不要縮放成非整數倍。

## 已知風險（AD 檢查表）
- 下手×搶的剪影差 24px 只有 0.300（32／16px 為 0.316），門檻 0.3 剛好過：實機確認分得開（審查清單 C-18）。
- 圖示實機顏色：套版後截圖交 AD 看（審查清單 C-17）。

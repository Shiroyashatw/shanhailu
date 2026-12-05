# 第 1 段 B1：灰窯鎮 45° 正交外觀與效能（`?art=3e`）

截圖由 `node tests/e2e-stage1b1.js --shots` 產生（1280×720、headless Chromium、SwiftShader、`fx=0` 靜態一幀）；鏡位同 `docs/evidence/stage0/`。

| 檔案 | 內容 |
|---|---|
| `day_street.png` | 白天主街（主角 (0, −3.5)，10:00） |
| `night_lamps.png` | 夜景燈池（(4.0, −3.4)，22:00；燈光三級、不抖色） |
| `dense_houses.png` | 房子密集處（(−5.6, 3.0)，14:00；擋住主角的茅頂淡出、「出口」名牌淡掉） |
| `smith_inside_roof_faded.png` | 主角在石記鐵鋪 `hy_smith` 屋裡：屋頂與近側牆淡出、佔位室內（14:00） |
| `smith_inside_night.png` | 同上，夜裡（室內燈只照室內） |
| `door_closed.png`／`door_half.png`／`door_open.png` | 門的三態（關 0°／半開 50°／開 100°，強制） |
| `door_states_zoom.png` | 三態並排放大（每張 140×200 ×3） |
| `flat_rim_mist_post_off.png` | 平地補測：關後製、平塗地面＋一排柱子、只開輪廓光與貼地霧（17:30）；每一列左右一樣 |
| `flat_light_tiers_post_off.png` | 平地補測：關後製、已知的光池（中心 1.2、半徑 6）→ 1.0／0.5／0 三級 |
| `terrace_test.png` | 階地模組的測試位置（酒旗後方、上窯場小路西側；最終位置等佈局） |
| `measure.txt` | 三組各走 20 秒的 `?fps=1` 面板原文 |

量測：`node tests/e2e-stage1b1.js --measure`（headless、SwiftShader、無顯卡；真顯卡未量到）。

# v2-move4 證據（PR #58 第四輪；TA 02:59、light-shadow-spec v1.7、stage1-params v1.2）
- tests.txt：全部套件件數與 exit code。
- ci_change.txt：tools/ci/stage1-data.sh 的變更與輸出。
- v10b_vfx.txt／v10b.json：V10b 與亮格／暗格的 S、T、vFx.x；pre-P12 衣服比與臉 RGB（照報，不判）。
- v10b_dusk_canvas.png、v10b_dusk_x4.png、v10b_day_canvas.png、v10b_day_x4.png、v10b_dusk_brightcell_x4.png：讀回的畫布與主角附近放大 4 倍。
- v09_v11.txt／.json：V09／V11 原站與替代站的格索引、世界座標、occupancy、heightmap、walkable。
- 量測腳本：tests/measure-v2move4.js。

## 跟 TA 預期不一樣的地方（照實）
- **V10b 本身不是 0.911**：V10b (−0.5,1.5) 在 shGrid 是 S＝1，但黃昏 T＝0.61（腳下格 lit 0：T＝lerp(1, 0.22, DARK 0.5)），S×T×uTint＝0.299＜0.35，所以 vFx.x＝0.35×1.86＝**0.651**。
  S＝1 且 T＝1 的黃昏亮格用 (−0.5,3.5)（V10b 往南 2 格、亮燈格）：0.49×1.86＝**0.911**；兩者比 1.40。另一個影裡暗格 (−3.5,2.5)：S 0.70、T 0.61、S×T×uTint 0.209 → 0.651。
- params／程式不一致：見 PR 留言（R3 impl）。

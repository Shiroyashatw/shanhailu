# gdtown2 證據（PR #58；起點 7b2c286）

依據：town-v2-80x96.json v2.0.6、HANDOFF-engineer.md §0-gdtown、gdtown 與 layout80c 結束留言、製作人 2026-12-03 18:5x 的範圍決定。原檔複本在 `docs/handoff/gdtown2/`（TA ae8a9ec）。

環境：雲端 SwiftShader 無頭 Chromium、1280×720。

## 怎麼重產
| 檔 | 指令 |
|---|---|
| 截圖、`wild_vs_town.json`／`.txt`、`gdtown2_out.json` | `SHL_EVID=1 node tests/e2e-v2gdtown2.js` |
| `baseline.txt` | `SHOTS_ONLY=base SHOTS_OUT=docs/evidence/v2-gdtown2 node tests/evidence-v2layout80b-shots.js` |
| `perf.txt`、`perf.json` | `git worktree add --detach <dir> 7b2c286 && node tests/evidence-v2gdtown2-perf.js <dir>` |
| `tests.txt` | 全部套件循序一次一支（清單見檔內） |
| `town-v2.0.5-to-2.0.6-diff.txt` | 逐值 diff（docs/handoff/layout80c/ref/ 的 v2.0.5 對 data/stage1 的 v2.0.6；interactables／props／shadow.casters 照 id 對） |

## 清單
- 範圍 1：`town-v2.0.5-to-2.0.6-diff.txt`；可走格／不可達／環線、paths.csv 48 列重算（`gdtown2_out.json` 的 `walk`、`paths`）
- 範圍 2：`stove_cookstove_{day,night}.png`、`stove_medstove_{day,night}.png`（主角站在 JSON 站位；主角會遮住家具一部分，另拍 `_view`＝往東站開 3 格、同一時刻）；三角形、高（`gdtown2_out.json` 的 `tris`）
- 範圍 3：`town_cookstove_{1before,2open,3made,4closed}.png`、`town_medstove_{…}.png`（3 格外真的點框 → 走到站位開面板 → 做出來 → 關面板回街上）；`wild_vs_town.txt`／`.json`（gdtown 19 動作＋灶台／藥爐 11 動作，種子 1–12，共 360 次；檔尾有彙整表）
- 範圍 4：`gdtown2_out.json` 的 `camp8`（每件投影 mesh 數、JSON cast_shadow、點擊框高對 JSON height、位置對 footprint、mesh 外框對 JSON mesh_size）
- 範圍 5：`gdtown2_out.json` 的 `light`（沒火／生火後：H.camp、火苗 scale、煙、W.fireLight、燈數、PointLight 可見數、uLamp 烘圖次數）；`perf.txt` 的「稅卡生了火」分區
- 範圍 6：`town-v2.0.5-to-2.0.6-diff.txt`（terraces／lamps 沒有差異；shadow 多了 casters 10 筆）；v2layout80c 整套結果在 `tests.txt`
- `baseline.txt`：不帶 3e 五個時刻 0 px
- `perf.txt`／`perf.json`：對 7b2c286

# 第 48 批：城鎮放大與市集、起霧、實玩巡檢、美術掃尾（2026-12-24）

製作人交代：實玩巡檢加掃尾、回到玩法內容都做；城鎮放大，會因為繁榮有更多商人、攤販；天氣加入起霧；美術繼續精修。

製作人中途追加：加入不同種族（各有特色、主要住的地方不同）；把之前是雛形的系統往下加深。

機器只有 4 核，同時最多派 8 個，做完一個補一個。先派 8A–8E、8I–8K；8F–8H 接著補上。之後的（等前面合併後再寫規格）：各地 NPC 分族與各族聚落、台詞；雛形系統加深（照 8K 的盤點）；地圖實走巡檢；光影與夜景；人物動作；市集玩法（趕集日、夜市、玩家擺攤與出錢修市集）。

| 代號 | 內容 | 字首 | 主要的檔 |
|---|---|---|---|
| 8A | 市集系統：繁榮分級、攤販、行商、逛街的人；攤子與攤主的畫 | `xa` | 新 `market.js`、`art_market.js`、`tests/market.js`；`towns.js` 少量 |
| 8B | 灰窯鎮、渡陰關放大＋市集區 | `xb` | 新 `mk_huiyao.js`、`mk_duyin.js`、`art_mk_hd.js`；`world.js`／`maps.js`、`map_guandao.js` 少量 |
| 8C | 鎮西城、鎮北城放大＋市集區 | `xc` | 新 `mk_zhenxi.js`、`mk_zhenbei.js`、`art_mk_xb.js`；`map_zhenxi.js`、`map_zhenbei.js` 少量 |
| 8D | 鎮東城、鎮南城放大＋市集區 | `xd` | 新 `mk_zhendong.js`、`mk_zhennan.js`、`art_mk_dn.js`；`map_zhendong.js`、`map_zhennan.js` 少量 |
| 8E | 起霧：有過程、有層次、看不遠、各地不同 | `xe` | 新 `fog.js`、`tests/fog.js`；`render.js`、`wx.js` 少量 |
| 8F | 小遊戲與賭局、賽事、大賽的實玩巡檢 | `xf` | 找到問題的那個檔，最小修 |
| 8G | 小物件掃尾一（檔名 `art.js`–`art_hwx.js`） | `xg` | 那些美術檔 |
| 8H | 小物件掃尾二（檔名 `art_jy.js`–`art_zhenxi.js`） | `xh` | 那些美術檔 |
| 8I | 種族：核心（七族的特性、開新局選族、存檔、各地的人怎麼看你） | `xi` | 新 `race.js`、`tests/race.js`；`plook.js`、角色面板少量 |
| 8J | 種族：畫（地圖小人、頭像、孩子，六個非人種族的特徵） | `xj` | 新 `art_race.js`；`art_char.js`、`art_bust.js`、`plook.js` 少量 |
| 8K | 系統盤點：哪些還是雛形（只寫報告） | — | `system_survey.md` |
| 8L | 懸賞加深（照盤點第 1 名） | `xl` | `bounty.js`、新 `bounty2.js` |
| 8M | 寵物加深（照盤點第 2 名） | `xm` | `pet.js`、新 `pet2.js`、`art_pet.js` |
| 8N | 元素加深（照盤點第 5 名） | `xn` | `elem.js`、`elem_src.js`、新 `elem2.js`、`art_elem2.js` |
| 8O | 種族第二輪：毛民、鎮民分派、各族的話 | `xo` | `race.js`、`art_race.js`、新 `race_folk.js` |
| 8P | 外區鎮上的動靜（照盤點第 11 名） | `xp` | `stir.js`、`stir2.js`、新 `stir3.js`、`art_stir3.js` |
| 8Q | 委託榜加深（照盤點第 9 名） | `xq` | `quest.js`、`qboard.js`、`qregion.js`、`yuanxing.js`、新 `quest3.js` |
| 8R | 坐騎加深與外區驛站（照盤點第 4 名） | `xr` | `mount.js`、`ride.js`、`tame.js`、三張鎮圖、新 `mount2.js` |
| 8S | 地城共用事件層（照盤點第 6 名） | `xs` | `dun_events.js`、六支 `*_dun.js`、`trip.js`、`deep.js`、新 `dun_ev2.js` |
| 8T | 魚譜與外區田（照盤點第 7 名） | `xt` | `fish.js`、`farm.js`、三張鎮圖、新 `fishbook.js`、`farm2.js` |
| 8U | 家宅第二輪（照盤點第 8 名） | `xu` | `home.js`、`home_furn*.js`、新 `home3.js`、`art_home3.js` |
| 8V | 市集第二輪：趕集日、夜市、自己擺攤、出錢修市集 | `xv` | `market.js`、`mk_*.js`、`pet.js`、新 `market2.js`、`art_market2.js` |
| 8W | 光影與夜景、勢力門額 | `xw` | `render.js`、`art_facdress.js`、新 `light.js`、`art_light.js` |
| 8X | 後期裝備（照盤點第 10 名） | `xx` | `affix.js`、`craft.js`、新 `gear2.js`、`art_gear2.js` |
| 8Y | 大賽生涯（照盤點第 3 名） | `xy` | `cup.js`、`cup_base.js`、四支 `cup_*.js`、`live_cup.js`、新 `cup2.js` |
| 8Z | 行會外區分會（照盤點第 12 名，先做懸壺社、山獵盟） | `xz` | `guild.js`、`guild_heal.js`、`guild_work.js`、`panel_guild.js`、新 `guild2.js`、`art_guild2.js` |
| 9A | 人物動作第二輪 | `ya` | `anim.js`、`walk.js`、`render.js`、新 `anim2.js`、`art_anim2.js` |
| 9B | 外區野外的動態地點與路上的人 | `yb` | `dyn.js`、`road_folk.js`、`wildx.js`、新 `dyn2.js`、`road_folk2.js`、`art_dyn2.js` |
| 9C | 法術加深 | `yc` | `magic.js`、`elem.js`、`craft.js`、新 `magic2.js`、`art_magic2.js` |
| 9D | 效能巡檢 | `yd` | `render.js`、`art_small_g.js`、`art_small_h.js`、新 `tests/_perf.js`、`tests/pixsame.js` |
| 9E | 勢力加深 | `ye` | `fac.js`、`fach*.js`、新 `fac2.js`、`art_fac2.js` |
| 9F | 同行夥伴 | `yf` | `heart.js`、`combat.js`、`pet.js`、新 `buddy.js`、`buddy_talk.js` |
| 9G | 外區的大事件與區事件 | `yg` | `revt.js`、六支 `*_evt.js`、新 `evt_out.js`、`art_evt_out.js` |
| 9H | 外區三座鎮城的人事更替與人情 | `yh` | `npcs.js`、`ties.js`、`panel_ties.js`、新 `npcs_out.js`、`ties_out.js` |
| 9I | 攤位差異化 | `yi` | `art_market.js`、`art_market2.js`、`market.js`、新 `art_stall2.js` |
| 9J | 房子與地磚 | `yj` | `art.js`、`art_floor.js`、新 `art_house2.js` |
| 9K | 櫃子、貨架、櫃台與店裡的貨；圖示 | `yk` | `art_prop2.js`、`icons_cute*.js`、新 `art_goods2.js`、`icons_cute3.js` |
| 9L | 地城事件層的隨機缺口（修錯） | `yl` | `dun_ev2.js`、`tests/dun_ev2.js`、新 `tests/_dunev_sample.js` |
| 9M | 六鎮以外的地磚、街道與院子 | `ym` | `art_house2.js`、`art.js`、`art_floor.js`、新 `art_house3.js`、`tests/house3.js` |
| 9N | 店裡與家裡的大件：家具、罈缸籃與特殊店的陳設 | `yn` | `art_home2.js`、`art_small_*.js`、`art_goods2.js`、新 `art_furn2.js`、`tests/furn2.js` |
| 9O | 修錯包：路人穿門、時過時不過的測試、`live` | `yo` | `road_folk.js`、`people.js`、`fac2.js`、`live.js`、幾支測試 |
| 9P | 怪的詞綴與菁英（條數越多越強） | `yp` | 新 `foe_affix.js`、`art_foe_affix.js`、`tests/foe_affix.js`；`combat.js`、`dun*.js`、`bounty2.js` 包一層 |
| 9Q | 兵器加深：兵器池、十二個式、元素兵器 | `yq` | 新 `weapon2.js`、`art_weapon2.js`、`tests/weapon2.js`；`craft.js`、`plook.js`、`gear2.js` 包一層 |
| 9R | 系統連動巡檢（舊系統沒跟上新系統的地方） | `yr` | 新 `link9r.js`、`tests/link9r.js`、`audit_9R.md` |
| 9S | 美術補件：沒重畫的幾件、寶箱、櫃台與架的造型 | `ys` | 新 `art_furn3.js`、`tests/furn3.js` |
| 9T | 從軍：外區三座鎮城的駐軍 | `yt` | 新 `mil_out.js`、`art_mil_out.js`、`tests/mil_out.js` |
| 9U | 盜墓：外區的墓與掘出物的來歷 | `yu` | 新 `grave_out.js`、`art_grave_out.js`、`tests/grave_out.js` |
| 9V | 外區特產的風乾與各地吃食的好處 | `yv` | 新 `food2.js`、`art_food2.js`、`tests/food2.js` |
| 9W | 洪爐會與皮匠行的外區分會 | `yw` | 新 `guild3.js`、`art_guild3.js`、`tests/guild3.js` |
| 9X | 連動第二輪：巡檢沒修的十條、過時的捷徑、修錯包留下的 | `yx` | 新 `link9x.js`、`tests/link9x.js` |

## 市集的介面（8A 讀、8B–8D 寫，兩邊各自照這個做，合併後才接上）

城鎮的地圖在 `MAPS[圖].town` 上多掛一個 `market`：

```js
market: {
  rect: [x0, y0, x1, y1],
  slots: [[x, y, lv, tag], …],
  spots: [[x, y], …],
  night: [0, 3, …]
}
```

- `rect`：新市集區的外框（含牆）。
- `slots`：攤位。攤子畫在 `(x, y)`，寬 32 的會蓋到 `(x+1, y)`；攤主站 `(x, y−1)`；客人從 `(x, y+1)`、`(x+1, y+1)` 撞攤子（或隔著攤子撞攤主）。這五格地圖那邊要保證是空的、走得到、不是路的唯一通道。
  - `lv`：1＝冷清也擺、2＝平常、3＝熱鬧、4＝鼎盛才擺。
  - `tag`：`'food'`（吃的）、`'goods'`（雜貨、布、器物）、`'fresh'`（魚肉菜）、`'any'`。
- `spots`：逛街的人、行商歇腳站的點，至少 10 個，都在走得到的地上。
- `night`：入夜後還開的攤位（`slots` 的索引），選填。
- 數量：灰窯鎮、渡陰關至少 8 個攤位（每級 2 個）；四座鎮城至少 12 個（每級 3 個）。

`town.market` 不存在時，8A 照現在 `towns.js` 的 `TW_STALL` 做（不能壞）。8B–8D 自己測時，沒有 8A 的程式，攤位是空地——截圖說明那是預留的攤位即可。

## 各鎮的設計（主線定的方向；細節先讀該地的地圖檔、NPC 台詞對過再定名）

| 鎮 | 新區 | 樣子 | 常設新鋪（賣現成的貨） |
|---|---|---|---|
| 灰窯鎮 | 窯市 | 紅磚、灰燼色的地、曬坯的木架、堆著的瓦罐與柴垛、窯煙 | 陶坊（罐、碗）、茶棚 |
| 渡陰關 | 關前市 | 石板地、拴馬樁、貨棧前疊著的箱籠、等過關的車 | 車馬店、貨棧 |
| 鎮西城 | 西市 | 黃土夯地、皮毛架、鹽包、烤餅的土爐、布幌子 | 皮貨行、鹽棧、餅鋪 |
| 鎮北城 | 暖市 | 掛棉簾的暖棚、炭盆、熱湯大鍋、凍魚架、雪堆在棚邊 | 裘衣鋪、湯鋪、炭行 |
| 鎮東城 | 東市 | 青瓦白牆、竹編的棚、紙墨書畫攤、掛著的乾貨 | 書肆、紙墨鋪、乾貨行 |
| 鎮南城 | 南市 | 竹棚、大葉遮頂、成串的燈籠、果子堆、銅器亮閃閃 | 果行、銅器攤街、香料鋪 |

每個新區都要一眼看得出是哪個鎮的：不能六個鎮用同一套攤棚換顏色。

# 山海錄（shanhailu）

**現在的入口是第二版**（`v2/`）：16×16 格子的大地圖上自己走，人在地圖上，撞上去互動；俯視像素畫、桌機鍵盤滑鼠操作。根目錄 `index.html` 只負責轉到 `v2/`。
- 開啟：直接開 `v2/index.html`，或在 repo 根目錄執行 `python3 -m http.server` 後瀏覽 `http://localhost:8000/`。
- 程式在 `v2/js/`、測試在 `v2/tests/`（`node v2/tests/<名字>.js`，一次跑一支）、工項與進度在 `docs/plan/v2-workitems-1208.md`。
- 第二版直接讀舊版 `js/` 底下的資料檔，所以 `js/`、`audio/` 不要改、不要搬。
- 存檔在瀏覽器 localStorage，跟舊版分開。

**舊版**（三欄介面，灰盒 v0.3）搬到 `old.html`，內容沒動；以下到文件結尾都是舊版的說明。

# 舊版 — 灰盒 v0.3

企劃書：`docs/design/GDD-v0.3.md`（完整版；v0.2、v0.25 保留作為歷史）。

十二生肖神墜落後第三年。在山海世界裡當一個無名小卒，自己決定怎麼活：沒有主線，沒有等級。
純前端靜態 HTML/CSS/JS，舊版入口是根目錄的 `old.html`。圖示、頭像、世界地圖都是程式在載入時畫出來的；只有地方場景的斜視角底圖是離線算好的圖檔（`img/iso/`，見 SPEC-ART4）。

**畫面預設是像素版**（製作人 2026-12-07：場景與世界地圖先改回像素版）：城鎮是像素平面街景（點建築直接進去），世界地圖是像素地圖、所有地點都在。另外三套都還在、預設關：水墨輿圖與水墨地方場景（選單「水墨輿圖」、地圖工具列「水墨」鈕，或 `?art=1`）、立體場景（選單「立體場景」，或 `?art=3`）、斜視角場景（`?iso=1`）。自動化測試（`navigator.webdriver`）沒指定時水墨照舊開；玩家看到的預設由 `tests/e2e-artdefault.js` 驗。

## 開啟
- 直接開 `old.html`，或在 repo 根目錄執行 `python3 -m http.server` 後瀏覽 `http://localhost:8000/old.html`。
- 網址參數：`?seed=數字` 固定亂數；`?fresh=1` 強制開新局；`?origin=drifter` 跳過標題與取名頁直接開局（出身只剩「平民」，內部 id 是 `drifter`）；`?fx=0` 關閉戰鬥演出。
- 存檔：瀏覽器 localStorage `shanhailu.save`，每次行動自動存。舊版存檔不相容，會自動開新局。
- 畫面以 1280×720 為設計基準，依視窗大小自動等比縮放置中。

## v0.3 內容
| 系統 | 內容 |
| --- | --- |
| 世界 | 西山東麓・灰窯原：15 個地點（2 個要探查才會出現），加上地點模板開的 29 個小地點與 21 個鎮內點（地圖拉到最近才出現）。世界地圖三層：大陸 Z0 › 區域 Z1（9 頁）› 地方 Z2（27 頁），358 個點位都看得到，其他區只能看、不能去 |
| 城鎮 | 平面圖上直接點建築。6 個聚落、20 棟建築、26 個 NPC（老闆與路人）；名牌是「職位名　全名」，人會老、會死、會遷走，職位有人補（記事的「世間誌」） |
| 探查 | 每個地點都能探查：見聞、藏物、新採集點、新地點、遭遇，共 41 樣 |
| 見聞錄 | 25 條世界觀碎片，只能用撿的 |
| 身分 | 三階（外圍、正式、核心）、正式身分槽 1 個＋行會可兼任；窯幫（老礦工入會、礦料差事、探脈找新礦脈）；懸壺社（供料與訂製差事、升階教圖譜、價錢與服務好處、行醫：看症狀下藥） |
| 勢力 | 破曉軍團、天星商會、鴉衛的聲望與門檻好處；勢力總覽 65 個（立場、據點、營生、關係），大陸圖畫 6 個領土型勢力的地盤與總壇印 |
| 戰鬥 | 一條行動列（武器、招式、技能、防禦、道具）；12 個招式、5 個技能；流血、中毒、破甲、失衡、侵蝕、會心；逐步演出 |
| 成長 | 7 素質、24 熟練度；開局身分只有「平民」，之後過什麼日子就長什麼本事。沒有等級 |
| 其他 | 委託、傳聞、獸潮、未鑑定裝備、5 個配方、4 個地城、18 種敵人、拖拉道具、永久死亡 |

## 操作
- 城鎮：點建築進去，點路人交談，點出口離開。
- 地圖：點地點設定目的地；在任何地點都能按「探查」。左上麵包屑「大陸 › 區域 › 地方」切層，點圖上的區塊往下鑽，「返回上一層」「回行旅圖」往回。
- 戰鬥：點行動列，或數字鍵 1–9；R 是棄物撤退。也可以直接點左欄人形上的武器出手、點盾防禦。演出中再按會立刻收尾。
- 行囊：點擊＝使用／裝備／鑑定；拖拉＝搬移、穿脫、丟下、買賣。

## 檔案
- `old.html`、`css/style.css`
- `js/data.js`：資料表（物品、裝備、敵人、地點、建築、NPC、招式、探查、委託與傳聞模板…）
- `js/world_data.js`：**產生檔，不要手改**。世界地圖 v1 的點位、分頁、道路河流、分類圖與遮罩（RLE），由 `tools/build_world_data.py` 從 `docs/art/world-map-v1/data/` 轉出（`python3 tools/build_world_data.py`，需要 Pillow）
- `js/world.js`：65 個勢力（藍圖 v0.3 濃縮）與世界地圖查詢
- `js/lore.js`：世界觀文本（見聞錄、NPC 台詞、探查與初訪文字）
- `js/icons.js`、`js/icons_npc.js`、`js/icons_more.js`：像素圖示、頭像、敵人（載入時轉成 CSS class `.ic-<id>`）
- `js/scenes.js`、`js/scenes_town.js`、`js/scenes_map.js`：像素場景、城鎮平面圖、荒野與地城背景（`.sc-<id>`；並提供建築的點擊範圍）
- `js/ui_localiso.js`、`js/iso_huiyao.js`、`img/iso/`：斜視角場景（SPEC-ART4；DEV-ART4）。地方場景改用離線算好的斜視角像素圖，取代立體場景；目前只有灰窯鎮（棚戶併進鎮上：小攤、通鋪、空地走過去就能用，不換地點）；街上可以用 WASD／方向鍵或點空地自己走；場景上沒有名牌、建築不能點，走到門口就直接進去；能互動的東西（人、攤子、屋裡的委託榜與家具）平常沒有記號，走近或滑鼠指到才描黃邊、旁邊出名稱，點它或按 E（最近的那一個）在旁邊彈小窗列能做的事（人：開他的對話面板，DEV-FOLK；街上、屋裡共用一份登記清單 `ents()`，DEV-ART4-in）；街上的人用 `tools/folk/folk.py` 產生的居民小圖（`img/iso/folk.png`、`js/iso_folk.js`）；左下角是小地圖（建築名字、主角位置），勢力改從右下角的鈕看；店的「買賣」開購物籃視窗（`js/ui_trade.js`）；進建築時面板首頁底下墊那一棟的室內（屋頂淡掉）；有室內可走格（`js/iso_huiyao.js` 的 `inwalk`）的六間（含鎮衙，DEV-ART4-in2）進去是在屋裡自己走（面板收著；掌櫃的小窗兩項：打開面板首頁、說話，Esc 回到屋裡；貨架的小窗是架上東西的圖示格，滑鼠移上去看物品說明與偷的成功率、點一下偷，「跟掌櫃買」開買賣頁；鎮衙裡的委託榜點了開原本那一頁委託榜，Esc 回到屋裡；走回門口就出去）；對話面板的背包也是圖示格（滑鼠移上去看說明、點一下偷）；早上（05:00–10:00）廣場南側有肉攤、菜攤、魚攤，三攤都能買賣、能偷（只在斜視角開著時登記成店）；世界地圖也只先放做好的地點。`js/iso_huiyao.js` 與 `img/iso/` 是**產生檔，不要手改**：`EXPORT=$PWD VIEW=all python3 .claude/skills/shanhai-iso-scene/scripts/drafts/town.py day`（再跑 `dusk`、`night`）。預設關（2026-12-07 改回像素版）；`?iso=1` 這次開，開著而且人在灰窯鎮時世界地圖才只放做好的地點
- `js/scenes_world.js`：世界地圖 37 頁的地形（以美術分類圖為骨架、程式加細節），第一次看到某頁才畫並快取
- `js/craft_data.js`：生活系統資料表（DEV-CRAFT；煉藥是第一份技能表：藥性、相剋、材料、藥引與形態、火候、藥爐品級、圖譜、詞綴）；載入時把新物品併進 SHL_DATA
- `js/craft.js`：生活系統合成引擎（不認得「藥」，只吃技能表；加總相剋、主性副性、稀有度、詞綴、圖譜比對與悟出、方向提示、隱藏性、炸爐、圖鑑、合成面板）
- `js/time.js`：時間骨幹的純函式（時段、曆法、天候 `weatherAt`、營業時段）與事件 `Time.on`／修正器 `Time.mod`（SPEC-TIME；切片結算 `passTime` 在 game.js）
- `js/atb.js`：戰鬥行動條的規則層（SPEC-ATB；DEV-ATB-1）：`D.ATB` 參數與行動表（後搖 `w`，另留魔法用的耗用 `use`、吟唱 `cast` 欄位）、速度壓縮、平手、推演出手順序、等待式推進、失衡換成條；出手效果仍在 game.js
- `js/game.js`：規則（狀態、存檔、時間、成長、城鎮服務、探查、委託、傳聞、世界事件、戰鬥）
- `js/law_data.js`、`js/law.js`、`css/law.css`：善惡、通緝、盤查與城門、逮捕判決、待決與前線（SPEC-02；統一入口 `SHL_LAW.act(行為id, ctx)`）
- `js/route_data.js`、`js/route.js`、`css/route.css`：身分與階級框架（SPEC-ROUTE；三階、正式身分槽與行會槽、入會、差事、升階、退會、好處、延伸接口）；資料 `D.ROUTES`（窯幫、懸壺社第一層）
- `js/route_kiln.js`：窯幫的專屬玩法「探脈」與礦脈壽命（SPEC-FAC 3.1b；只用 route.js 的公開接口）
- `js/route_heal.js`：懸壺社的專屬玩法「行醫」（病患、症狀看藥的主性、診金）、升階教圖譜、藥鋪藥爐煉壞減半、藥師留貨（SPEC-FAC 2.3、2.5；只用 route.js 的公開接口）
- `js/route_forge.js`：洪爐會（SPEC-FAC 3.2–3.4；DEV-FORGE）：入會與三階、匠徒以上才能用鍛爐、爐匠免爐火費與升級機率加成、供料／幫工／訂製／軍械訂單、落款（`eq.sign`）與價差、擋同店買料打造賣回（只用 route.js 的公開接口與打造表的 `hooks.station`／`hooks.output`）
- `js/route_hunt.js`：山獵盟（SPEC-FAC 4.1、4.1b；DEV-HUNT）：入會與三階、獵棚與破曉營軍需帳兩個入口、收購加成、供料／獵殺／獸跡（指定獵物）／異獸獵單、設陷（下一場狩獵戰敵人開場失衡）、留陷（隔天收、超過 2 日失效）、追獵（追蹤擲骰、先手）、異獸內丹與異獸皮、老獵熟練成長（只用 route.js 的公開接口與 game.js 的 `combat.start`／`combat.win` 事件）
- `js/route_leather.js`：皮匠行（SPEC-FAC 4.2；DEV-HUNT）：入會與三階、硝皮、皮架的階級限制、訂製差事、老師傅的良品保證與行囊版型
- `js/craft_leather.js`：生活系統資料表「皮件」（SPEC-CRAFT-2 第 3 節；皮性、皮料、鞣料、生鞣／熟鞣、版型、新基底皮手套與裘衣）
- `js/craft_fu.js`：生活系統資料表「製符」（SPEC-MAGIC v0.2 第 9.2 節；DEV-MAGIC-c）。符性六種、黃紙／朱砂／墨／符筆匣、窯神廟的符案與貨架、定魄／護身／歸途三張符譜；成品是帶強度與作者名的符紙（歸途符＝地城的 `scroll_back`）；熟練度「製符」放百工
- `js/wild_data.js`、`js/wild.js`：野外地點的特產與分店（SPEC-WILD a 期；DEV-WILD-a）。一個地點一張表 `D.WILD.LOCS`：岔口、藥林、獸徑補齊四季的時令特產（車前草、霜苓、骨茸），礦石照挖礦熟練擲品級，追蹤 25／50／75 有一成到三成追到「大的」（皮肉往上一級），技藝到 50 才看得到的點（暗記、霧隱草、暗徑、鏽脈深段），岔口路邊撿無主包袱；分店收本地貨 ×1.3、同類非本地 ×0.9、每日收購上限；馴獸棚、沼蠱草棚、斷路幫窩不再隱藏，引薦只開收活獸、蠱母堂的價、入夥；世界地圖野外地點旁的「當季」、記事「風物」頁、走進野外地點的「今天這裡」。主打（SPEC-WILD b 期；DEV-WILD-b）：四個地點各一個招牌大獎（異獸現身、霧心靈藥、退水露骨層、過路的大商隊），照「冷卻 → 前兆 → 出現 → 冷卻」輪轉（世界擲骰，存在 `S.wild.flag`），級別跟著技藝與天數走，動手或不打的拿法一輪拿一次；岔口的大商隊照流浪商人的貨架賣青銅藥爐、古方殘頁，開高價收購單、接護送；獸徑的異獸傳聞在主打出現時併成同一件事；聽到消息（客棧、茶攤、分店、自己看到）後地圖亮「主打」、風物冊多一列。規則在 wild.js，game.js 只留掛點（含查探傳聞那一個）；沒載入時一切照舊。`js/wild_shop.js`：分店的本地委託、本地事件、好感門檻（SPEC-WILD c 期；DEV-WILD-c），掛在 `SHL_WILD` 上、排在 wild.js 之後：七間分店各一條地方好感（`js/favor_data.js` 標 `wild`），熟面多賣一樣、本地貨收價 ×1.35／1.40／1.45、自己人多一格「熟人」委託，獵棚與馴獸棚此消彼長；本地委託每 3 天一輪（收、獵、守、找，世界擲骰重算、只存接過哪幾格），接了進 `S.quests`、在分店動靜那一格交，主打前兆時多一張主打的委託；四個地點各一件本地事件（設卡、勒索藥農、獸群夜襲、陷在沼裡），跟主打錯開，不管兩天就有幾天後果（關門、收價退回、不賣解毒丸、過路要繳錢）；地圖「有單」、風物冊每間分店一行
- `js/sites_hunt.js`：DEV-HUNT 的地點（SJ-03 山獵盟獵棚）與鎮內點別名（GD-10 皮匠鋪）；在 sites_data.js 之後、sites.js 之前載入
- `js/mil_data.js`、`js/mil.js`：從軍（SPEC-MIL；破曉軍團與白虎軍：軍階、入伍退伍、每 3 日當值與軍令、軍餉軍糧、制式裝備、守線、查貨、暗路四種、逃兵、抓丁、調防；只用 route.js 的公開接口與 game.js 的 `_k.ext` 掛點）
- `js/sick_data.js`、`js/sick.js`、`css/sick.css`：生病與生吃（SPEC-SICK 第 1 節；五種病、抵抗、病程、對症看藥性與強度、看診、生吃；持續影響掛在 `Time.mod`，擲骰一律世界擲骰）
- `js/peddler.js`：流浪商人（SPEC-SICK 第 2 節；野外每日由種子決定、不存檔）
- `js/ui.js`：三欄渲染、戰鬥演出、拖拉、縮放
- `js/dyn_data.js`、`js/dyn_slots.js`（產生檔，`node tools/build_dyn_slots.js`）、`js/dyn.js`、`js/dyn_events.js`、`js/dyn_town.js`、`js/ui_dyn.js`、`css/dyn.css`：動態地點與動態事件（SPEC-DYN；灰窯原 38 格空位、流寇營／獸巢／遊方市集／遺跡／廢墟／野壇、剿匪單、路上、曆法、城內、天象、勢力事件；地圖點來源 `SHL_DYN.mapPoints()`）
- `js/ui_world.js`：世界地圖三層的介面（麵包屑、往下鑽、資訊卡）與勢力總覽
- `js/regions.js`、`js/region_zz.js`：大區登錄表與第二區（SPEC-REGION2；DEV-REGION2-A）。`D.REGIONS[代號]` 一個大區一筆（灰窯原 `hy` 照原本寫死的值），`D.addRegion` 把主節點、路、建築、城鎮循環、管轄、瘴氣、懸賞併進既有資料表；開新大區只填一個 `js/region_<代號>.js`（＋本區的 `D.SITES`）。第二區 A 包：鎮西城（一個地點分東市、軍城、南城三坊、10 棟建築、城況、牢、白虎軍軍需）、瘴澤（瘴氣兩級：沼邊 6 小時、深處 3 小時擲一次；蒙面巾減半、祛瘴丸藥力內不累積、霧天 ×1.5）、東口關（過路費 2 兩、盤查）、瘴口村、9 個城內別名；新敵人 3 種、新物品 3 樣、鎮西物價（灰窯與渡陰平均 × 類別係數、夾在兩鎮之間，在 sites.js 產生）。B 包（DEV-REGION2-B）：其餘 10 點（枯柳村、鹽井村、東郊雜居巷、瘴澤毒沼、瘴澤渡、殃宅外亂葬崗、北坡劫道口、遠征軍舊營、北口關、南口關；灰盒）、屍傀、劫道口任何動作 0.3 遇伏（世界擲骰）、窮奇嘍囉 ×2 懸賞、夜閉城門（22:00–05:00 從東口關往城裡走會停在關口：等天亮／去東郊雜居巷借宿／塞錢 5 兩，`D.SITES` 的 `night`）
- `js/sites_data.js`、`js/sites.js`、`js/scenes_site.js`：地點模板（SPEC-NODE；DEV-NODE）。`D.SITES[點位編號]` 一筆開一個地點（灰窯原第一批 29 個）、`D.SITE_ALIAS` 21 個鎮內點別名；載入時產生 NODES／WILDS／BUILDINGS／EDGES（插進邊中間的拆段、時數守恆）、把新地點補進各系統的分區預設，並做過路費與看碑、看石等小動作；場景由 5 張分區底圖＋14 組擺件組成 `.sc-site_<id>`
- `js/npc_data.js`、`js/npc_names.js`（產生檔，`node tools/build_npc_names.js` 從 `docs/loc/loc-npc-naming-v0.2-*.csv` 轉出）、`js/npc.js`：NPC 職位與人事（SPEC-NPC；DEV-NPC）。`D.SEATS` 33 個職位（26 個既有 NPC 用 `npc` 欄指回 np_* 編號＋義莊守墓人＋6 個隱藏副手位）、`S.world.people` 人（名字、臉、特徵、年齡、氣味、綽號，世界擲骰按種子重現）、各鎮人口上限與 latent、換人與補位（死亡、遷徙、被殺、升遷、被取代；代理、出缺打烊）、玩家所在鎮每日結／其他鎮每 30 日結、世間誌與封存、`npc.death` 與 NPC 墳接口；存檔拆 `shanhailu.save.people`／`.chron` 兩鍵。DEV-FOLK2：原本沒有職位的 32 個人（地點模板、各大區小地點的店主：獵頭、村長、藥農的老娘…）各給一個街頭職位（頭銜＝原本的稱呼，`byJob`；出缺從居民池補，女兒、老娘、媳婦不接任）；名牌 `label`／`labelText` 只要位子上有人就寫「頭銜　姓名」（匿名、不接姓、首領也寫），句子裡的稱呼（`D.NPCS[*].name`）照舊；舊存檔缺的職位讀檔時補人。仍然只有稱呼的：撿骨師（劇情固定）；烽台、小祠是地方
- `js/black_data.js`、`js/black.js`：黑市與壞事（SPEC-BLACK；DEV-BLACK；規則本體 SPEC-03 DEV-09、SPEC-02 偷竊與劫道、SPEC-FAC 2.6）。物品記號 `mark`／`washed`、違禁與 `cargo()`、收贓渠道倍率、洗貨、黑水聲望、渡陰關關稅與稅卡查記號、鬼市突查、引薦、兩條暗路（`dark` 邊）與後巷（第 6 張底圖「巷弄」）、黑攤、鹽驢棚、收牌攤、岔口路障；偷竊、埋伏劫道、蒙汗藥、暗買主、懸壺社社規、黑水追殺值的按鈕、揭發鬼市、贓軍牌歸還。新地點資料放在 `black_data.js`（補進 `D.SITES`），game.js 只有幾個掛點（`_attachBlack`）
- `js/grave_data.js`、`js/grave.js`：盜墓第一批（SPEC-GRAVE；DEV-GRAVE）。窯外墳場（亂葬古窯的子場景，16 座亂墳＋鎮民過世長的新墳）、挖墳四步（探、挖、開棺、取、回填）、目擊與夜巡窗、隔日報官、屍變與侵蝕、義莊窯邊廬（歸還、收買守墓人、嫌隙）；無名古塚的古物槽、墓主不安、發丘門探洞（盜洞）；沼地渡口（腐骨沼的子場景，只收墓中物，接在 black.js 的收贓渠道上）；鐵鏟與古物三級
- `js/favor_data.js`、`js/favor.js`：地方好感核心（SPEC-FAVOR；DEV-FAVOR-a）。10 個有人住的地方各一個數（−100～+100，仇視／冷淡／生面／熟面／自己人／恩人六檔），只算被看見的事（`law.deed`、`quest.claimed`、`heal.cured`、動態事件結局），聚落三分之一傳給錨點鎮、每日正向上限、正的久沒回來會淡；效果：地方的店價（併進 `SHL_LAW.priceMult`）、借宿、打聽、委託板張數與賞金倍率（承接時定價）、進鎮告發、恩人掩護、灰窯眼線；記事「地方」頁、鎮名旁一句、地圖目的地提示一行
- `js/fame_data.js`、`js/fame.js`：名聲核心（SPEC-FAME；DEV-FAME-a）。武名、匠名、醫名三條（0–1000，無名／小有名氣／一方知名／名震一山／天下聞名五檔），記在得名的大區、同山 ×0.5、別山 ×0.25；日常小事有天花板、30 日沒進帳後慢慢淡（不低於最高值一半）；來源只聽好事（`law.deed` 的守獸潮與剿匪、`combat.win` 的異獸與地城王、`heal.cured`、時疫控住、`route.jobDone` 訂製單、鍛爐與皮架打出良品以上）；風評 `repute()` 由聲名、善惡、通緝現算不存檔；效果：有通緝時盤查發現率與賞金獵人倍率、行醫病患、客棧茶攤的名人傳聞、NPC 招呼帶稱呼；頭像底下的名牌、記事「地方」頁最上面一段、墓誌銘一行；查詢接口 `get`／`tier`／`top`／`effect` 給之後的鬥坑與大會。DEV-FAME-b 作者名也在這兩檔：`eq.sign` 多記作者（玩家 `by: 0`；石記、軍械坊的店貨在買下那一刻寫現任匠人 `by`／`an`；軍需帳寫作坊 `ws`；掉落與賭貨良品 30%、稀有 60% 帶古匠種子 `as`；傳奇寫名匠 `lm`），提示卡一行「〇〇打造」、作者匠名越高賣價越高（最多 ×1.2，乘在同店上限上）、賣回時店家認出作者、墓誌銘的作品數；皮匠補了職位 `seat_hy_leather`
- `js/npcb_data.js`、`js/npcb.js`：個人關係核心（SPEC-NPC-B；DEV-NPC-B1）。記在人身上 `rl = [熟識, 人情, 仇, 最後變動日, 旗標]`（最多 300 人）；來源：見面、交易、交委託、治病（25% 是真的居民）、救命、同袍、師徒；壞：偷店被看見、盜他家的墳、害他親人、搶他／綁他（SPEC-EVIL 之後發事件）、賒帳逾期；效果只在他本人那裡：折扣與仇家加價（併進 `SHL_LAW.priceMult`，總下限 ×0.90）、賒帳、借宿、引薦（入門考驗減半）、傳方子、通風報信、作保、不簽委託、不賣傳聞、告發、血仇攔路；淡掉、遺屬與繼任者繼承；名牌「熟／老／嫌／怨／仇」、世間誌頁上面的「人情簿」；`FAVOR.personal` 讀這裡；台詞的 `{np:np_*}` 記號由 game.js `fillLine` 換成現任的稱呼
- `js/child_data.js`、`js/child.js`：鎮上的孩童（SPEC-CHILD；DEV-CHILD）。孩童另外記帳（`np.pop[鎮].kid`，6–15 歲、灰窯原 108 人、鎮西城 48 人，不占 8,000 上限、不進成人的帳；隨家遷入、全家搬走、不死；滿 16 頂外來名額或出外謀生）；實體化的孩子有家（kin）或在收留者（救苦棚、遺屬會）；街上可點的孩子（占一個匿名路人名額）與只有幫助類按鈕的對話框；幫了孩子記在家長身上；小事件 K1–K5；乞兒改成孩童位。共用判定 `SHL_NPC.canTarget(動作, 人)` 在 `js/npc.js`、動作分類 `D.NPC.ACT`／`NEVER_CARE` 在 `js/npc_data.js`：對孩童預設禁止，沒登記的動作當 normal；adult 類只限 18 歲以上；名單掃描 `SHL_NPC.scanList`
- `js/hand_data.js`、`js/hand.js`：對人下手（SPEC-EVIL 第 6 節；DEV-HAND）。街上（街頭角色的「下手」、對路人下手）、路上（埋伏抽到行人 30% 換成具名路人）、野外聚落（黑夜）；威嚇、動手（「鎮民」，城裡 0.3×Geff 引來巡邏）、下藥迷昏、打昏、搜身、殺、裝進麻布袋；扛著的人會醒、可補藥、會掙脫，可關在露宿點、勒贖、放走、殺、賣給牙行（收散人，只記帳）；扛人進王法、軍規城門一定被搜出（擄人，重罪）；世界綁票（匪勢 ≥ 40）與救人委託。每個動作與名單先過 `SHL_NPC.canTarget`／`pickable`（迷昏、綁、勒贖、賣只有 18 歲以上）；夜裡上門的兩個選項是 `SHL_HAND.door(kind, pid, o)`
- `js/folk_data.js`、`js/folk.js`：畫面上的每個人都是有名字的人（DEV-FOLK）。`SHL_TOWNSFOLK.scene` 回答街上有誰（路人＝`NP().scene.pids`；巡邏兵、早市的客人從這個鎮的居民用世界擲骰挑，同一天同一批，記在 `S.folk.r`，不夠照 `materialize` 補）、`nameOf` 稱呼（姓名＋身分）、性情（從 `face` 算、外貌特徵有性子的詞時對得上，搭過話才看得到）、背包（職業 × 時段的表 `D.FOLK.BAG` 用世界擲骰抽，扣掉這個時段被拿走的 `S.folk.t`）、搭話（不花時間、同一時段同一句、算見一次面）。對一個人下手拿一列在 `js/black.js steal`（每人每天一次，性情與巡邏兵的係數）；畫面上點人一律開 `js/ui_talk.js` 的對話面板（多外貌、性情、背包）
- `js/evt_data.js`、`js/evt.js`：事件框架（SPEC-EVT；DEV-EVT-a）。事件分小、中、大三級（既有事件的 `tier`、分級節流在 `js/dyn_town.js`）；大事件的階段機（`D.EVT_BIG` 填一筆資料＋`D.EVT_ACTS` 行動，處理器 `SHL_EVT.FN`）、存檔 `S.evt`、`evt` 傳聞題材、委託板置頂告示、街上告示、地圖鎮旁角標、記事世間誌頁的「大事」；沒有 SHL_FAVOR 時好感記在 `S.evt.favorHook`。正式資料第一件大事件是時疫（DEV-EVT-b），大會在 DEV-EVT-c
- `js/evt_plague.js`：大事件「時疫」的處理器（SPEC-EVT 5.1；DEV-EVT-b）。資料在 `js/evt_data.js` 的時疫區塊（`D.EVT_BIG.plague`、`D.EVT_ACTS.pl_*`、`D.PLAGUE`）；六個階段、病人數（期望值）與死者（`SHL_NPC.plagueDeath`：墳 `plague: true`、世間誌「死於時疫」）、沿官道波及與玩家帶疫進城、疫區染疫（第六種病「時疫」，`Time.mod('sick.yiZone')`）、疫棚看病／施藥／收屍（任何人都能下藥，懸壺社社徒照行醫診金）、鎮衙設卡（只管出城、偷出城）、藥價與黑市、發疫財、新圖譜清瘟散（只能學）、結局與稱號、GD-08 救苦棚疫期別名、路上「逃疫的人」
- `js/season_data.js`、`js/season.js`：季節表與讀表的純函式（SPEC-SEASON；DEV-SEASON-1）。`D.SEASON` 一張表驅動藥叢／礦／獸跡上限（含山豬、沼蛭冬季 −1、採集點自己的 `s`）、六類貨的季節市價（買賣同乘、第 26–30 日兩季平均、跟事件相乘夾 0.75–1.5、寒流過後柴與驅寒湯再 ×1.25）、伏擊倍率、獸潮間隔倍率、動態地點的季節倍率與糧耗；分區可覆寫任何一格，開新分區只填表。`_debug.season(false)` 讓表回到只有既有三條規則
- `js/season_fest.js`：節慶當天的行動與給的東西（SPEC-SEASON 第 8 節；DEV-SEASON-2）。作息（店的營業時段 × 季、節慶休市、街上六個職位的時段在場表）、冬季老人死亡倍率、季節貨架（棉襖）、節慶日期都在 `js/season_data.js` 的表裡、由 `js/season.js` 讀；這一檔沿用 DYN 的寫法掛十二神祭的祭餘、祭市、線香漲價與山神祭、關前祭、歲除三場新節慶（不給神力）
- `js/dark_data.js`、`js/dark.js`：暗路的共用引擎（SPEC-DARK；DEV-DARK-a）。黑買主登記表 `D.DARK.BUY`（各行會 `buyers` 帶 `at` 的也併進來；本包是空的，買主在 b–e）、固定黑價與 `take` 篩選（ownArms／ownBrew／marked）、每日收量、成交後的善惡與同行檢舉、流向帳 `S.dark.flow` 與衰減、匪勢偏移（照 `OFF_CAP.B` 封頂）、內丹的獸潮守方修正、扒手與鎮衙加派的修正器、落款追查（據點被端、鎮衙清營、巡邏打贏）、記仇存檔、勢力鉤子（獸巢助合獸門、通風報信）；新記號 `jun`、`si`，10.3 的善惡事件與罪，兩個 hidden 新點 SJ-06 馴獸棚、FZ-17 沼蠱草棚。除名與重入在 `js/route.js` 的 `breakRule`、`hookRep`（`S.ident.pend`）
- `js/dark_hunt.js`：山獵盟的暗路（SPEC-DARK 4.3、5.3；DEV-DARK-d）。狩獵戰的「活捉」（game.js 的 `combat.acts` 掛點）與籠中獸（3 日沒賣就跑）；馴獸棚收活獸、寄魂鋪收內丹、黑攤「動靜」收獸跡（買主資料在 `js/route_hunt.js` 的 `buyers`）；馴獸棚、沼蠱草棚怎麼解開；流向 live（縫過的獸）、track（搶獵的匪）；記仇的獵手與獵棚拒賣
- `js/dun_data.js`、`js/dun_gen.js`、`js/dun.js`、`js/ui_dun.js`、`css/dun.css`：新制地城（SPEC-DUN v0.2；DEV-DUN-a 網格與探索框架）。`D.DUNGEONS` 有 `size` 欄的走新制（目前只有亂葬古窯；其他三座照舊，DEV-DUN-d 才搬）：每層第一次走下去才用世界擲骰生成方格圖（`dun_gen.js` 純函式，同一輪重進、讀檔都一樣）、房與道、主線與樓梯、戰爭迷霧（視野先固定 2）、點相鄰格走一步／點遠處見過的格自動走（每步 5 分鐘）、上下樓、只在樓梯格撤出、熟路、輪次（小型每日、中型 7 日、大型 30 日）、王房與深層樓梯的開法；存檔 `S.dun`。DEV-DUN-b 明雷與照明：每走一步（或等、點燈、丟肉、下夾子、側耳細聽）每群怪動一次（快慢照敵人速度、巡邏與守點、感知照亮著／負重／探幽、追擊與追丟回家、吃餌、受困、戰鬥的聲音），先手照看不看得到（你摸上去先手、牠從視野外撲上來＝被伏擊），照明值 0–3（視野＝1＋照明值；提燈燒油、火把用柴與火折子；照明術只留接口），自動走被追就停
- `js/dun_data.js`、`js/dun_gen.js`、`js/dun.js`、`js/ui_dun.js`、`css/dun.css`：新制地城（SPEC-DUN v0.2；DEV-DUN-a 網格與探索框架）。`D.DUNGEONS` 有 `size` 欄的走新制（目前只有亂葬古窯；其他三座照舊，DEV-DUN-d 才搬）：每層第一次走下去才用世界擲骰生成方格圖（`dun_gen.js` 純函式，同一輪重進、讀檔都一樣）、房與道、主線與樓梯、戰爭迷霧（視野先固定 2）、點相鄰格走一步／點遠處見過的格自動走（每步 5 分鐘）、上下樓、只在樓梯格撤出、熟路、輪次（小型每日、中型 7 日、大型 30 日）、怪群先只守點、王房與深層樓梯的開法；存檔 `S.dun`
- `js/magic_data.js`、`js/magic.js`：氣與術（SPEC-MAGIC v0.2；DEV-MAGIC-a 氣與祝）。`D.SPELLS` 一個術一筆（派、門檻、耗用 `use`、吟唱 `cast`、後搖 `W`、冷卻、效果積木 `fx`、能在哪放 `when`、學法 `src`），戰鬥用的自動併進 `D.ATB.ACT`；熟練度第五頁「術」（祝法）、殘頁。`magic.js`：氣的上限與回復（睡床、露宿、打坐、醒著、待機）、戰鬥施術（付氣、吟唱、被打斷、護盾）、戰外施術（祝火生火、止血祝、掌燈祝的夜路修正、引歸咒等地城的 `channel`／`recall`）、神廟裡火類術點不著、學術（老礦工、懸壺社、義莊窯邊廬、殘頁）、對人施術先過 `canTarget`。沒學過術時一律不動、不顯示
- `js/dun_data.js`、`js/dun_gen.js`、`js/dun.js`、`js/dun_events.js`、`js/ui_dun.js`、`css/dun.css`：新制地城（SPEC-DUN v0.2；DEV-DUN-a 網格與探索框架）。`D.DUNGEONS` 有 `size` 欄的走新制（目前只有亂葬古窯；其他三座照舊，DEV-DUN-d 才搬）：每層第一次走下去才用世界擲骰生成方格圖（`dun_gen.js` 純函式，同一輪重進、讀檔都一樣）、房與道、主線與樓梯、戰爭迷霧（視野先固定 2）、點相鄰格走一步／點遠處見過的格自動走（每步 5 分鐘）、上下樓、只在樓梯格撤出、熟路、輪次（小型每日、中型 7 日、大型 30 日）、王房與深層樓梯的開法；存檔 `S.dun`。DEV-DUN-b 明雷與照明：每走一步（或等、點燈、丟肉、下夾子、側耳細聽）每群怪動一次（快慢照敵人速度、巡邏與守點、感知照亮著／負重／探幽、追擊與追丟回家、吃餌、受困、戰鬥的聲音），先手照看不看得到（你摸上去先手、牠從視野外撲上來＝被伏擊），照明值 0–3（視野＝1＋照明值；提燈燒油、火把用柴與火折子；照明術只留接口），自動走被追就停。DEV-DUN-c 房間內容與回程：陷阱（察覺、觸發、拆；接傷口與生病）、寶箱（開、撬鎖，最遠死路的那個）、事件（`js/dun_events.js` 第一批 10 件，小事件格式）、休息房（歇腳、生火、睡）、採集點、菁英；都在怪群與巡邏路線之後才擲，不動前兩包的格局；回程卷軸（天星分號、撿骨師的棚子每日各 1 份 60 兩，讀 2 步）、`SHL_DUN.channel` 與回程術接口（`SHL_MAGIC.dunRecall`）；提燈上架。DEV-DUN-d 搬遷與掉落：四座全部是新制（古窯小型；祭窟中型＋深層 1；古塚中型、不開深層，古物槽是固定房、盜洞直達第 2 層的盜洞口，`js/grave.js` 改接；裂口大型＋深層 2，每進一層侵蝕），舊制的 `dungeonDelve` 與舊地城畫面已刪；深層倍率與深層王；掉落層級 `D.DUN_LOOT`（甲1–甲6＝t1–t6，箱子生成時存好、怪群與王用世界擲骰）、傳奇只在大型深層，撿骨師賭貨 0.5%、秘寶強敵 5%；摸黑時陷阱更難察覺、更痛（`D.DUN_TRAP.darkDet`／`darkHurt`）；開新地城＝`D.DUNGEONS` 一筆＋`D.NODES` 一筆（欄位見 `js/dun_data.js` 檔頭）。
- `js/magic_data.js`、`js/magic.js`：氣與術（SPEC-MAGIC v0.2；DEV-MAGIC-a 氣與祝）。`D.SPELLS` 一個術一筆（派、門檻、耗用 `use`、吟唱 `cast`、後搖 `W`、冷卻、效果積木 `fx`、能在哪放 `when`、學法 `src`），戰鬥用的自動併進 `D.ATB.ACT`；熟練度第五頁「術」（祝法）、殘頁。`magic.js`：氣的上限與回復（睡床、露宿、打坐、醒著、待機）、戰鬥施術（付氣、吟唱、被打斷、護盾）、戰外施術（祝火生火、止血祝、掌燈祝的夜路修正、引歸咒等地城的 `channel`／`recall`）、神廟裡火類術點不著、學術（老礦工、懸壺社、義莊窯邊廬、殘頁）、對人施術先過 `canTarget`。DEV-MAGIC-b 咒與反噬：咒法（第五頁）、裂骨咒與借命咒（沼民水寨竹樓的老沼民教）、付氣時扣立刻的反噬並加反噬值 `S.curse`（30 輕、60 重、到門檻發作成病「咒傷」，病在 `js/sick_data.js`）、右欄「噬 N」牌、施術前寫這一下加多少與離發作多遠、醒著睡著每小時退、睡床露宿另退、安神的藥退、凝神丸（懸壺社社徒在藥鋪學）；`lv` 是學習門檻。沒學過術時一律不動、不顯示。DEV-MAGIC-c 符：定魄符、護身符在戰鬥中當道具用（瞬發、佔條 70、不耗氣、不必會術、不給熟練；`useFu`），戰外點符＝臨摹（製符 10 起）；歸途符沿用 `scroll_back`（只改顯示名）；窯邊廬教歸途符譜；自己畫的符賣出照用料封頂
- `js/pit_data.js`、`js/pit.js`、`js/ui_pit.js`：鬥坑（SPEC-ARENA 6.1–6.6、第 7 節觀戰與收屍；DEV-ARENA-b）。渡陰關後巷骰坊樓下的死鬥：生死狀（按兩次、間隔 1.5 秒）、坑主每晚給三個對手、死鬥（`noRetreat`，出口走 `EXT.pit`）、打死鬥士算「鬥殺」善惡 −4 不加通緝、拿他的兵器、遺屬撫卹與嫌隙；名冊 10 位渡陰關 20 歲以上的居民（`SHL_NPC.pickable('arena')`），夜場、大場、冬第 25 日鬥王夜（坑王），勝負一律世界擲骰；出場費看武名與連勝、排名。入口是 `SHL_PIT.open()`（暫時入口：後巷 `hx_pit` 與地圖 GD-39 別名，合併骰坊後拆）；押注是 DEV-ARENA-c
- DEV-MAGIC-d 禁術（霧，也在 `js/magic_data.js`、`js/magic.js`）：霧焚（全場、每次老十歲）、斷霧掌（單體、第 3 次左手廢、第 6 次右手廢）、還魂霧（生命 ≤25% 時回滿、上限永久 −8、第一次起失味）；不耗氣、一場一次、侵蝕 +4；施術前的確認框（回不去的那一下按兩次、中間停 1.5 秒）；年齡門檻 `D.AGE_STEPS`（`S.ageAdd`，30／40／50／60 歲各掉一截、70 歲起每日可能老死「壽終」）；年齡、霧蝕、手廢只經一個查表 `SHL_MAGIC.mods()`（`attrVal`、`maxHp`、腳程、換裝、普攻與招式各呼叫一次）；失味擋「嚐」與食物增益；手廢的生活技能倍率；右欄徵兆牌、人物頁「禁術留下的」、墓誌銘一行；「妖術」（`D.LAW.DEEDS.yaoshu`，有王法的地方被看見善惡 −2、W +8）；懂行的人（藥鋪、傷兵帳、鴉巢）說破扣那一鎮地方好感 −3；霧經殘頁（研讀要侵蝕 ≥10）
- `tests/e2e.js`：Playwright 自動化互動驗證

## 繪圖
新增或修改任何圖（圖示、頭像、敵人、場景、地圖）時，照 `.claude/skills/shanhai-pixel-art/SKILL.md` 的流程做。Claude Code 在這個 repo 裡會自動載入這個 skill。附帶兩支腳本：

```
node .claude/skills/shanhai-pixel-art/scripts/check.js np_ pl_                # 結構檢查（尺寸、調色盤、id）
node .claude/skills/shanhai-pixel-art/scripts/sheet.js --out /tmp/s.png np_   # 放大總覽圖，供親眼檢查
```

## 驗證
```
node tests/e2e.js          # 只跑驗證
node tests/e2e.js --shots  # 並另存 1280×720 截圖到 docs/evidence/shots-v03/
node tests/e2e-devart4.js --shots   # DEV-ART4／DEV-ART4-in／DEV-ART4-in2 斜視角場景（SPEC-ART4；在屋裡走、能互動的東西、鎮衙、貨架圖示格；截圖到 docs/evidence/shots-devart4in-1205/、shots-devart4in2-1205/）
node tests/e2e-artdefault.js          # 玩家看到的預設畫面（裝成一般瀏覽器）：像素平面街景、像素世界地圖、整張地圖都在；沒載 PixiJS、three.js、斜視角的圖
node tests/e2e-worldmap.js --shots  # 世界地圖三層與勢力（截圖到 docs/evidence/shots-worldmap-1129/）
node tests/e2e-devcraft.js # DEV-CRAFT 生活系統引擎＋煉藥（SPEC-CRAFT）；--shots 存到 docs/evidence/shots-devcraft-1129/
node tools/craft_enum.js   # 列舉「材料 × 藥引 × 火候」組合，找過強與穩賺倒賣（SPEC-CRAFT K-1、K-5）
node tests/e2e-devcamp.js  # DEV-CAMP 製藥與露營（SPEC-CAMP 第 6 節 13 條）；--shots 存到 docs/evidence/shots-devcamp-1129/
node tests/e2e-devlaw.js --shots    # 善惡、通緝、判決（SPEC-02 第 15 節；截圖到 docs/evidence/shots-devlaw-1129/）
node tests/e2e-devwx.js    # DEV-WX 天候加深（SPEC-WX 第 1–7 節）；--shots 存到 docs/evidence/shots-devwx-1129/
node tools/wx_stats.js 300 2  # 多種子兩年的天況、風級、連日天象次數統計（不開瀏覽器）
node tests/e2e-devroute.js --shots  # 身分框架＋窯幫（SPEC-ROUTE 第 7 節、SPEC-FAC 3.1／3.1b；截圖到 docs/evidence/shots-devroute-1129/）
node tools/sim_route.js             # 行會節奏模擬：入會到核心的天數、差事對委託板的每小時銀兩（R-1、R-2、F-1）；懸壺社訂製＋行醫的節奏與診金（F-6）
node tests/e2e-devheal.js --shots   # DEV-HEAL 懸壺社做完整（SPEC-FAC 2.1–2.6；截圖到 docs/evidence/shots-devheal-1129/）
node tests/e2e-devforge.js --shots  # DEV-FORGE 洪爐會（SPEC-FAC 3.2–3.4；截圖到 docs/evidence/shots-devforge-1129/）
node tools/audit_forge.js           # 洪爐會驗算：同店買料打造賣回、兵甲買下賣回、挖礦→打造→賣與差事的每小時收入（F-2；NOCAP=1 對照）
node tools/sim_route.js             # 行會節奏模擬：入會到核心的天數、差事對委託板的每小時銀兩（R-1、R-2、F-1）
node tests/e2e-devdyn.js --shots    # DEV-DYN 動態地點與事件（SPEC-DYN 第 13 節；截圖到 docs/evidence/shots-devdyn-1129/）
node tools/sim_dyn.js 200 120 off none raid b60 tide walker  # 動態地點多種子模擬（同時點數、匪勢、城況、事件頻率）
node tests/e2e-devsick.js --shots   # DEV-SICK 生病、生吃與流浪商人（SPEC-SICK 第 4 節 10 條；截圖到 docs/evidence/shots-devsick-1129/）
node tools/sim_sick.js all 200      # SPEC-SICK 第 5 節 S-1～S-5、兇名 120 天存活、驗收 8 的比例（另有 s1 s2 s3 s4 s5 xiong ac8 子指令）
node tests/e2e-devmil.js --shots    # DEV-MIL 從軍（SPEC-MIL 第 8 節 10 條；截圖到 docs/evidence/shots-devmil-1129/）
node tools/sim_mil.js 400           # SPEC-MIL 第 10 節 L-1～L-5（軍餉對委託、當值時間、守線勝率、查貨定額、逃兵）
node tests/e2e-devnode.js --shots   # DEV-NODE 地點模板＋灰窯原第一批（SPEC-NODE 第 6 節 8 條；截圖到 docs/evidence/shots-devnode-1129/）
node tools/audit_node.js            # SPEC-NODE 第 8 節第 2–4 項：採集收入、過路費、末端點時數（第 1 項用 AUDIT_NOSITES=1 node tools/audit_surv.js 當對照組）
node tests/e2e-devhunt.js --shots   # DEV-HUNT 山獵盟＋皮匠行＋皮件（SPEC-FAC 4.1、4.1b、4.2；截圖到 docs/evidence/shots-devhunt-1129/）
node tools/audit_hunt.js            # DEV-HUNT 驗算：同店買料做皮件賣回、獵棚與皮匠鋪買下賣回、打獵→硝皮→皮件→賣與差事的每小時收入
node tests/e2e-devnpc.js --shots   # DEV-NPC 職位與人事（SPEC-NPC 第 10 節；截圖到 docs/evidence/shots-devnpc-1129/）
node tools/sim_npc.js 200 1200      # SPEC-NPC 9.4 第二輪對照：換人率、人口、年齡、每日死亡與進墳場、撞名、氣味、綽號、存檔大小、日結耗時；SPEC-CHILD 第 10 節第 1–3 項（孩童人數、長大、存檔最壞情況）
node tests/e2e-devblack.js --shots  # DEV-BLACK 黑市與壞事（SPEC-BLACK 第 11 節 15 條；截圖到 docs/evidence/shots-devblack-1129/）
node tools/sim_black.js 200         # SPEC-BLACK 第 13 節：偷竊、埋伏的每小時收入與風險，暗藥賣鬼市，告發後突查（第 3 項用 AUDIT_NOBLACK=1 node tools/audit_surv.js 當對照組）
node tests/e2e-devgrave.js --shots  # DEV-GRAVE 盜墓第一批（SPEC-GRAVE 第 15 節 1–20；截圖到 docs/evidence/shots-devgrave-1129/）
node tests/e2e-devevt.js --shots    # DEV-EVT-a 事件框架（SPEC-EVT 第 9 節框架 1–5；測試裡臨時註冊一件假的大事件；截圖到 docs/evidence/shots-devevt-1129/）
node tests/e2e-devplague.js --shots # DEV-EVT-b 時疫（SPEC-EVT 第 9 節 6–10＋5.1 抽查、S11；截圖到 docs/evidence/shots-devplague-1130/）
node tools/sim_plague.js 200 2      # SPEC-EVT 第 11 節第 2、3、4、8 項：時疫一年幾次、不管／每天治 2 人／治 4 人各死幾人、玩家染疫率、治疫一輪的收入與地方好感
node tools/sim_grave.js 200         # SPEC-GRAVE 粗略對照：亂墳每小時收入、一座 3 小時的目擊率（白天／黃昏／黑夜）、16 座全挖的善惡總變動、古塚新制的層間回滿上界（第二個參數＝古塚輪數）
node tests/e2e-devfavor.js --shots  # DEV-FAVOR-a 地方好感核心（SPEC-FAVOR 第 9 節 1–9＋委託賞金倍率；截圖到 docs/evidence/shots-devfavor-1129/）
node tests/e2e-devfame.js --shots  # DEV-FAME-a 名聲核心（SPEC-FAME 第 11 節 1–9＋來源與效果；截圖到 docs/evidence/shots-devfame-1130/）
node tools/sim_fame.js 100 240      # SPEC-FAME 待驗算 1、2、4：三種玩法的成長、只做小事的天花板、被認出的倍率
node tests/e2e-devfameb.js --shots # DEV-FAME-b 裝備的作者名（SPEC-FAME 第 11 節 10–16＋皮匠職位、職位預設名聲、官造、認出對白、墓誌銘作品數；截圖到 docs/evidence/shots-devfameb-1130/）
AUDIT_FAME=1 node tools/audit_forge.js   # SPEC-FAME 待驗算 3：匠名天下聞名時買料打了賣回、店貨實買實賣（NOWORTH=1 拿掉作者身價對照）
AUDIT_FAME=1 node tools/audit_resale.js  # 同上，兵甲也掃（買下寫上作者）
node tests/e2e-devchild.js --shots # DEV-CHILD 孩童與共用判定（SPEC-CHILD 第 7 節 1–12＋對話框、K1–K5、收留者、乞兒位、既有入口；對照組擋掉 js/child.js；截圖到 docs/evidence/shots-devchild-1130/）
node tests/e2e-devhand.js --shots  # DEV-HAND 對人下手（SPEC-EVIL 第 6 節、驗收 13–16、25；每個入口與名單用 scanList 掃、放 15 與 17 歲的人進候選；截圖到 docs/evidence/shots-devhand-1130/）
node tests/e2e-devfolk.js --shots  # DEV-FOLK 每個人有名字、性情、背包（驗收 1–13；舊畫面驗規則、?iso=1 驗斜視角；截圖到 docs/evidence/shots-devfolk-1205/）
node tests/e2e-devfolk2.js         # DEV-FOLK2 沒有姓名的人改成有名字的人＋頭銜（驗收 1–9）
node tests/e2e-devnpcb.js --shots  # DEV-NPC-B1 個人關係核心（SPEC-NPC-B 第 12 節 1–10、21、22＋3.2–3.5 抽查；截圖到 docs/evidence/shots-devnpcb-1130/）
node tools/sim_favor.js 200 120     # SPEC-FAVOR 待驗算 1、2：到熟面／自己人的天數、恩人時每日委託收入相對生面（張數＋賞金倍率）
node tests/e2e-devseason.js --shots # DEV-SEASON-1 季節表、產出、市價、獸潮（SPEC-SEASON 第 10 節第 1–5、8 條；截圖到 docs/evidence/shots-devseason-1129/）
node tests/e2e-devseason2.js --shots # DEV-SEASON-2 作息、節慶與棉襖（SPEC-SEASON 第 10 節第 6、7、9 條；截圖到 docs/evidence/shots-devseason2-1130/）
node tests/e2e-devatb.js --shots    # DEV-ATB-1 戰鬥行動條規則層（SPEC-ATB 第 14 節規則層各條＋重啟對照 R.2；截圖到 docs/evidence/shots-devatb-1130/）
node tests/e2e-devatb2.js --shots   # DEV-ATB-2 戰鬥上方的出手順序列（重啟對照 R.3：8 格、預演、Shift＋數字選目標、後搖剩幾息；截圖到 docs/evidence/shots-devatb2-1130/）
node tools/sim_atb.js all 400       # SPEC-ATB R.4：同一批種子跑回合制（4adea0a 的 game.js）與行動條（enc／line／front／hunt／storm／kill／rob／deg 子項；ATB=0／1 只跑一邊；P='K=0.4,l=0.5' 覆寫行動條參數；sweep 是 §13.3 敏感度掃描）
node tools/audit_season.js          # SPEC-SEASON 第 12 節第 2 項：囤貨與套利（四季 × 過渡日、議價與行會核心；audit_resale.js 加「第幾日」參數四季各跑一次）
                                    # 存活率對照：AUDIT_SEASON=0 node tools/audit_surv.js（季節表關掉）；四季採集收入在 audit_node.js 的 2b；獸潮各季次數在 sim_dyn.js 的 tidesPerSeason
                                    # DEV-SEASON-2：audit_surv.js 多一組 prepCotton（prep 秋末買棉襖）；AUDIT_FOOD=1.15,1,0.85,1.25 試糧的季節倍率（不改遊戲資料）；AUDIT_SEASON=0 node tools/sim_npc.js 是 NPC 出缺的對照組（多一列「SEASON-6 職位一年空缺總日數」）
node tests/e2e-devregion2.js --shots # DEV-REGION2-A 分區框架＋通路＋鎮西城（SPEC-REGION2 第 12 節 1–12；改動前＝擋掉 js/region_zz.js；截圖到 docs/evidence/shots-devregion2-1130/）
node tests/e2e-devregion2b.js --shots # DEV-REGION2-B 第二區其餘 10 點、屍傀、北坡劫道口的伏擊、遠征軍舊營、夜閉城門（SPEC-REGION2 6.2、5.4；截圖到 docs/evidence/shots-devregion2b-1130/）
node tests/e2e-devdark.js --shots  # DEV-DARK-a 暗路的共用引擎（SPEC-DARK 第 13 節 a 1–6＋B-1、B-2；截圖到 docs/evidence/shots-devdark-1130/）
node tools/sim_dark.js              # SPEC-DARK 第 15 節（a 的 D-3 匪勢、D-4 落款追查、D-5 獸潮守方、D-6 每日收量與穩賺掃描；子指令 a-d3 a-d4 a-d5 a-d6，--seeds=N --days=N）
node tests/e2e-devdark-b.js --shots # DEV-DARK-b 懸壺社的暗路、偷劫收入重排、摻水假藥（SPEC-DARK 第 13 節 b 7–10；截圖到 docs/evidence/shots-devdark-b-1130/）
node tests/e2e-devdark-e.js --shots # DEV-DARK-e 從軍的暗路：倒賣軍需、軍械坊官單（SPEC-DARK 第 13 節 e 18–19；截圖到 docs/evidence/shots-devdark-e-1130/）
node tools/sim_dark.js b --n=200     # SPEC-DARK 第 15 節 b 的 D-1（偷、劫、暗藥每小時）、D-2（連做幾次轉負）、D-8（假藥被認出率）
node tests/e2e-devdark-c.js --shots # DEV-DARK-c 洪爐會與窯幫的暗路（SPEC-DARK 第 13 節 c 11–14；截圖到 docs/evidence/shots-devdark-c-1130/）
node tools/sim_dark.js c             # SPEC-DARK 第 15 節 c 的 D-1（長刀、機骨胚、私礦赤銅每小時）、D-6（洪爐會與窯幫黑買主的每日上限與穩賺掃描）
node tests/e2e-devdark-d.js --shots # DEV-DARK-d 山獵盟的暗路：活捉、馴獸棚、內丹、獸跡、記仇、兩個新點的解開（SPEC-DARK 第 13 節 d 15–17；截圖到 docs/evidence/shots-devdark-d-1130/）
node tools/sim_dark.js d --n=200     # SPEC-DARK 第 15 節 d 的 D-1（活捉灰髯狼、山豬、赤鬃異豬賣馴獸棚的每小時，對照打死賣皮肉）
node tests/e2e-devdun.js --shots   # DEV-DUN-a 地城的網格與探索框架（SPEC-DUN 第 13 節屬於 a 的條目；截圖到 docs/evidence/shots-devdun-1130/）
node tests/e2e-devdunb.js --shots  # DEV-DUN-b 地城的明雷與照明（SPEC-DUN 第 13 節屬於 b 的條目；截圖到 docs/evidence/shots-devdunb-1130/）
node tools/sim_dun.js 1000 400      # SPEC-DUN 第 15 節第 7 項：生成 1000 層的連通、主線、房道死路迴圈、走完一層的步數；第 4 項（DEV-DUN-b）：每種照明 400 趟的伏擊／先手比例、繞路少碰幾成、一趟的時間
node tests/e2e-devmagic.js --shots # DEV-MAGIC-a 氣與祝（SPEC-MAGIC 第 14 節屬於 a 的條目；對照組擋掉 js/magic*.js；截圖到 docs/evidence/shots-devmagic-1130/）
node tests/e2e-devmagicb.js --shots # DEV-MAGIC-b 咒與反噬（SPEC-MAGIC 第 14 節屬於 b 的條目；截圖到 docs/evidence/shots-devmagicb-1130/）
node tests/e2e-devmagicc.js --shots # DEV-MAGIC-c 符與製符（SPEC-MAGIC 第 14 節屬於 c 的條目；對照組擋掉 js/craft_fu.js；截圖到 docs/evidence/shots-devmagicc-1130/）
node tests/e2e-devmagicd.js --shots # DEV-MAGIC-d 禁術（SPEC-MAGIC 第 14 節屬於 d 的條目；截圖到 docs/evidence/shots-devmagicd-1130/）
node tools/sim_atb.js magic 400     # SPEC-MAGIC 第 16 節 1–4：祝火與裂骨咒每手輸出對武人、吟唱被打斷的比例（每挨一次打）、一場與一趟的續航、咒的發作與休養；最後一段是帶符的武人（也能單跑 `magicfu`）
node tools/sim_atb.js magicwu 400  # SPEC-MAGIC 第 16 節第 5 項：禁術的翻盤值（強攻匪窩 4 劫匪、祭窟巫祝、山魈，不用對用一次的死亡率）
node tools/sim_dun.js 1000          # SPEC-DUN 第 15 節第 7 項（第一版）：生成 1000 層的連通、主線長度分布、房道死路迴圈、走完一層的步數與時間
node tests/e2e-devdunc.js --shots  # DEV-DUN-c 地城的房間內容與回程（SPEC-DUN 第 13 節屬於 c 的條目；截圖到 docs/evidence/shots-devdunc-1130/）
node tools/sim_dun.js 1000 400      # SPEC-DUN 第 15 節第 7 項：生成 1000 層的連通、主線、房道死路迴圈、走完一層的步數；第 4 項（DEV-DUN-b）：每種照明 400 趟的伏擊／先手比例、繞路少碰幾成、一趟的時間；DEV-DUN-c：一層各種格子的數量、陷阱觸發率與傷害、一趟的收入與時間、回程卷軸值不值
node tests/e2e-devdund.js --shots  # DEV-DUN-d 現有地城搬遷、掉落重排、傳奇收緊（SPEC-DUN 第 13 節屬於 d 的條目；截圖到 docs/evidence/shots-devdund-1130/）
node tests/e2e-devpit.js --shots   # DEV-ARENA-b 鬥坑（SPEC-ARENA 第 11 節 9–15＋scanList；截圖到 docs/evidence/shots-devarena-pit/）
node tests/e2e-devwild.js --shots  # DEV-WILD-a／b／c 野外地點的特產、分店、地圖「當季」與風物冊，主打的輪轉、級別、不打的拿法、大商隊、傳聞、地圖「主打」、節奏（SPEC-WILD 第 11 節 a 期 7 條、b 期 8–11＋DEV-WILD-b 12–14、DEV-WILD-c 本地委託／本地事件／好感 c-12–17、立體場景字牌、存檔相容；對照組擋掉 js/wild*.js；截圖到 docs/evidence/shots-devwild-1205/）
node tests/unit-p08bgm.js && node tests/e2e-p08bgm.js --shots  # P-08 音樂（選曲對照表、bgm 包解包、無裸音檔；音量／解鎖／場景與日夜淡入淡出／戰鬥輪播／死亡／節慶；截圖到 docs/evidence/p08-bgm/；?audio=0 可整個關掉音樂）
node tools/sim_dun.js d 200         # SPEC-DUN 第 15 節第 1、2、3 項（DEV-DUN-d，tools/sim_dun_d.js）：戰鬥真的打，四座 × 三種玩家 × 全清／七成的死亡率、收入、時間、時薪、藥錢；大型深層的傳奇；撿骨師賭貨要買幾件
```
需要 Node 與 `playwright`（Chromium）。

## 還沒做
數值只做到「能玩」，沒有調過平衡。同伴、偷竊（善惡與通緝已做，偷竊玩法未做）、老化、馬車、檢查點模式都還沒做，見 GDD v0.3 第十一節。第二區（瘴澤與鎮西城）只開了 A 包，B 包（其餘 10 點、屍傀、夜閉城門）與三張坊平面圖還沒做。

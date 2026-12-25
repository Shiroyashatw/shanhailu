# 第 48 批 9R：系統連動巡檢

製作人問：其他系統有沒有過時、沒有更新連動到的。這份是查的結果與修了什麼。

- 查了 21 個系統 × 18 個地方＝378 格：**有接 159、不用接 190、沒接 29**。沒接的 29 格裡，**21 格這次補了**，8 格沒補（見「沒修的」）。
- 「有接」寫的是其中一處的檔與行。格子先用程式兩邊對著查，再人工看過；沒有每一格都開遊戲走。實際開遊戲看過的格子列在「開遊戲看過的」。
- 「—」＝不用接：那兩樣東西本來就沒有關係，不是壞掉。

## 一、總表

| 系統 | 引導 | 見聞 | 台詞 | 任務 | 貨單 | 配方 | 節慶 | 律法 | 勢力 |
|---|---|---|---|---|---|---|---|---|---|
| 元素 | 有 elem2.js:312 | — | 有 elem_src.js:368 | **沒接** | 有 art_elem2.js:23 | 有 elem_src.js:36 | — | 有 elem.js:207 | — |
| 寵物 | 有 beast_fix.js:214 | — | 有 beast_fix.js:101 | — | **補了** | **沒接** | — | 有 pet2.js:99 | — |
| 捕捉坐騎 | **補了** | — | 有 mount.js:111 | — | 有 tame.js:303 | 有 mount2.js:58 | — | — | — |
| 種族 | **補了** | — | 有 race.js:177 | **沒接** | 有 race.js:79 | 有 race.js:143 | **沒接** | — | — |
| 起霧 | **補了** | — | 有 fog.js:198 | — | — | — | — | 有 law.js:171 | — |
| 市集繁榮 | **補了** | — | 有 market.js:193 | 有 market.js:63 | 有 market.js:168 | — | 有 market.js:31 | 有 towns.js:124 | 有 towns.js:34 |
| 趕集日 | **補了** | — | 有 market2.js:87 | — | 有 market2.js:29 | — | 有 market2.js:33 | 有 market2.js:88 | — |
| 家宅家具 | 有 home.js:244 | — | 有 home.js:197 | — | 有 home_furn.js:103 | 有 home.js:226 | 有 home3.js:156 | 有 law.js:18 | 有 home.js:166 |
| 懸賞 | **補了** | 有 bounty2.js:353（懸賞錄頁） | 有 bounty2.js:87 | — | 有 bounty2.js:88 | — | — | 有 law.js:248 | 有 fac2.js:33 |
| 委託榜 | **補了** | — | 有 quest3.js（連環委託的台詞） | 有 qboard.js:19 | 有 qboard.js:154 | — | — | 有 quest.js:117 | 有 qboard.js:50 |
| 大賽 | 有 cup.js:511 | 有 cup2.js:269（大賽錄頁） | 有 cup.js:185 | — | — | — | 有 cup.js:41 | 有 cup2.js:204 | 有 cup.js:176 |
| 同行夥伴 | **補了** | — | 有 buddy.js:33 | 有 buddy_talk.js:514 | 有 buddy.js:236 | — | 有 buddy.js:181 | 有 buddy.js:45 | — |
| 光影夜景 | — | — | — | — | — | — | — | — | — |
| 外區人事 | **補了** | — | 有 npcs_out.js:154 | **補了** | — | — | **補了** | 有 npcs_out.js:351 | 有 ties_out.js:60 |
| 外區大事件 | **補了** | — | 有 evt_out.js:469 | **沒接** | 有 evt_out.js:167 | — | — | — | 有 evt_out.js:276 |
| 外區動態地點 | 有 dyn2.js:397 | 有 dyn2.js:357 | 有 dyn2.js:29 | **沒接** | **補了** | — | **沒接** | — | 有 dyn2.js:305 |
| 後期裝備 | **補了** | — | — | 有 gear2.js:191 | 有 gear2.js:61 | 有 gear2.js:81 | — | — | — |
| 魚譜外區田 | 有 farm2.js:59 | 有 fishbook.js:87 | 有 farm2.js:40 | — | **補了** | — | — | — | — |
| 行會分會 | 有 guild2.js:260 | — | 有 guild2.js:126 | — | 有 guild.js:89 | 有 guild.js:116 | — | 有 guild2.js:150 | 有 guild_work.js:237 |
| 法術加深 | **補了** | — | — | — | — | 有 magic2.js:282 | — | 有 magic2.js:19 | 有 magic2.js:25 |
| 外區驛站 | 有 mount2.js:328 | — | 有 mount2.js:167 | — | 有 mount2.js:325 | 有 mount2.js:58 | — | — | — |

| 系統 | 從軍 | 邪派 | 生病 | 天氣 | 渡船 | 物品 | 按鍵 | 開局 | 存檔 |
|---|---|---|---|---|---|---|---|---|---|
| 元素 | — | — | 有 elem.js:116 | 有 elem.js:45 | — | 有 elem_src.js:17 | **補了** | — | 有 elem.js:39 |
| 寵物 | — | — | 有 beast_fix.js:71 | 有 beast_fix.js:72 | 有 beast_fix.js:108 | 有 pet2.js:200 | 有 pet.js:377 | — | 有 pet.js:54 |
| 捕捉坐騎 | — | — | — | 有 mount2.js:110 | 有 mount.js:20 | 有 mount2.js:53 | 有 mount.js:267 | — | 有 mount.js:59 |
| 種族 | — | — | 有 race.js:7 | 有 race.js:54 | — | — | — | 有 plook.js:19 | — |
| 起霧 | — | — | — | 有 fog.js:16 | — | — | — | — | — |
| 市集繁榮 | 有 mil_bh.js:173 | — | — | 有 market.js:40 | — | 有 market.js:10 | 有 market.js:321 | — | 有 market.js:20 |
| 趕集日 | — | — | — | 有 market2.js:13 | **沒接** | — | 有 market2.js:36 | — | 有 market2.js:5 |
| 家宅家具 | — | — | 有 home.js:16 | 有 home3.js:148 | — | — | **補了** | — | 有 home.js:64 |
| 懸賞 | — | — | — | — | 有 bounty2.js:266 | 有 bounty.js:95 | 有 bounty2.js:247 | 有 bounty2.js:249 | 有 bounty.js:67 |
| 委託榜 | 有 mil_dark.js:155 | — | — | 有 qregion.js:94 | 有 qboard.js:25 | — | 有 hint.js:65 | — | 有 qboard.js:58 |
| 大賽 | — | — | — | 有 cup_beishan.js:112 | — | 有 cup.js:372 | 有 cup.js:436 | — | 有 cup.js:21 |
| 同行夥伴 | — | — | 有 buddy.js:237 | 有 buddy.js:35 | 有 buddy.js:84 | — | 有 buddy.js:143 | — | 有 buddy.js:26 |
| 光影夜景 | — | — | — | 有 light.js:52 | — | — | — | — | — |
| 外區人事 | — | — | — | — | — | **補了** | — | — | 有 npcs_out.js:142 |
| 外區大事件 | — | — | — | 有 evt_out.js:138 | **補了** | 有 evt_out.js:12 | 有 evt_out.js:331 | — | 有 evt_out.js:105 |
| 外區動態地點 | — | — | 有 dyn2.js:30 | 有 dyn2.js:183 | 有 dyn2.js:374 | — | 有 dyn2.js:339 | — | 有 dyn2.js:177 |
| 後期裝備 | — | — | — | — | — | 有 gear2.js:61 | 有 gear2.js:110 | — | — |
| 魚譜外區田 | — | — | — | 有 farm2.js:7（各作物的季節） | — | 有 farm2.js:17 | — | — | 有 fishbook.js:3 |
| 行會分會 | — | — | — | — | — | — | 有 guild2.js:139 | — | 有 guild2.js:7 |
| 法術加深 | — | — | 有 magic.js:64 | 有 magic2.js:242 | — | 有 magic.js:15 | 有 magic2.js:303 | — | — |
| 外區驛站 | — | — | — | 有 mount2.js:110 | 有 mount2.js:235 | 有 mount2.js:53 | 有 mount2.js:227 | — | 有 mount2.js:311 |

## 二、修了的（21 格，加上表外的 4 處舊字）

| 哪一格 | 原本缺什麼 → 怎麼補 |
|---|---|
| 元素×按鍵 | 說明頁原本沒寫 Y、U、T、P 四個鍵 → panels.js |
| 寵物×貨單 | 渡陰關沒有貓狗攤，買不到銅鈴項圈 → 關前車馬店 |
| 捕捉坐騎×引導 | 消息「野外的坐騎」；「一人一匹」改成最多 6 匹 |
| 種族×引導 | 消息「各族的人」 |
| 起霧×引導 | 消息「清晨的霧」 |
| 市集繁榮×引導 | 說明頁「市集」；「兩鎮的繁榮」改掉 |
| 趕集日×引導 | 說明頁「市集」；消息「趕集日」 |
| 家宅家具×按鍵 | P 佈置沒寫在說明頁 → panels.js |
| 懸賞×引導 | 說明頁「委託與懸賞」；消息「榜上的懸賞」 |
| 委託榜×引導 | 說明頁「委託與懸賞」（信譽、連環、高階單） |
| 同行夥伴×引導 | 說明頁「同行」；消息「有人肯同行」 |
| 外區人事×引導 | 「外區的大事」頁加「人也會換」 |
| 外區人事×任務 | 換人後消息、請教、心事、下鎮那句還叫舊名 → yrLive |
| 外區人事×節慶 | 關前祭還叫丁老七 → yrLive(STR) |
| 外區人事×物品 | 「梅河說」「白朮大夫教」改通用稱呼 |
| 外區大事件×引導 | 「外區的大事」頁加「驛站不通」 |
| 外區大事件×渡船 | 霉雨、瘴潮沒擋鎮東、鎮南驛站；白災沒擋「叫坐騎」→ xrHaul、xrCall |
| 外區動態地點×貨單 | 趕集日跟城外沒關係 → ybCtx、rfWx、rfNews |
| 後期裝備×引導 | 「製作與術」頁加圖樣、傳奇、套裝 |
| 魚譜外區田×貨單 | 七家店有竿或近水卻沒餌 → 補蚯蚓、竹釣竿 |
| 法術加深×引導 | 「製作與術」頁加各地祝法 |

表外的舊字：

- 說明頁「生活」寫倒下會抬到窯神廟，現在是醒在那一區最近的鎮（`trip_fix`、`wound` 早就改了）。
- 說明頁「馬與驛站」寫一人一匹，現在最多 6 匹。
- 說明頁「勢力與城況」寫兩鎮的繁榮，現在六座鎮城都有市況。
- 灰窯以外五座鎮城的店買不到油罐：火矢、鋪油都要它。

## 三、沒修的（照影響排）

| 哪一格 | 證據 |
|---|---|
| 元素×任務 | 委託三張表（qregion、quest3、facq）沒有一張用到火、冰、雷 |
| 寵物×配方 | CK 各工作台沒有一份跟寵物有關的配方 |
| 種族×任務 | quest*.js、qregion.js、fac2.js 查 raceMod、race 都是 0 筆；只有 evt_out.js 的大事有族別做法 |
| 種族×節慶 | fest*.js、*_fest.js 查 raceMod、race 0 筆 |
| 趕集日×渡船 | worldmap.js、wayfind.js 查「趕集」0 筆：大地圖看不出哪個鎮今天趕集 |
| 外區大事件×任務 | quest*.js、qregion.js、qboard.js 查 ygAt、ygOf 0 筆：大事期間榜上照貼平常的單 |
| 外區動態地點×任務 | quest*.js、bounty*.js 查 yb 0 筆：沒有委託指到這些地點 |
| 外區動態地點×節慶 | dyn2.js 查 fest 0 筆：過節那天路邊地點不變 |

建議做法（大小是估的行數）：

1. **大事期間的委託**（外區大事件×任務）：白災、霉雨那幾天，當地的榜換貼一張跟大事有關的單。約 60 行。
2. **用得到元素的委託**（元素×任務）：點火盆、澆熄火、凍水面各一種。約 80 行，要新的完成條件。
3. **大地圖標趕集**（趕集日×渡船）：大地圖的鎮名旁寫「今天趕集」。約 20 行，但要改 `worldmap.js` 的版面。
4. **族別的委託說法**（種族×任務）：託你的人看族別多一種做法。約 80 行。
5. **過節的路邊**（動態地點×節慶）：過節那天路邊多一種攤。約 50 行，要圖。
6. **族別過節**（種族×節慶）：回到自己那一族的節，有自己的做法。約 60 行。
7. **寵物的吃食配方**（寵物×配方）：寵物糧。約 30 行，屬於新內容，要製作人點頭。
8. **指到動態地點的委託**（動態地點×任務）：地點會收，委託要能順延。約 50 行。
9. **「馬與驛站」頁要捲**：1280×800 高出 119 像素，這次之前就這樣。拆成兩頁，約 10 行。
10. **算盤、小滿的名字**：跟平常的詞分不開（打算盤、節氣小滿），換人以後別人的話裡還會提到這兩位，約 5 句。要改成記號寫法才換得準。

## 四、十項已知缺口的結果

1. 交棒後的名字：修了。80 個職位全換過一輪，消息、請教、心事、下鎮那句、路邊的事、節慶、說明頁、別人的閒話都不再叫舊名（算盤、小滿除外）。物品 `xsa_boar`、`r_xsa_sanniang` 講「柳三娘」是菜的由來，照留。
2. 救急棚與驛站：修了。鎮東要墊路三處、鎮南要點艾盆三處才通，跟鎮北鏟雪一樣。
3. 野外接趕集日：修了。鎮北、鎮東、鎮南一帶，攤子八折、路人多五成、會提起。崑崙、海外沒有自己的鎮，不接。
4. 引導與見聞錄：說明頁補三頁、加長兩頁，消息補六則。見聞錄全是世界觀條目，沒有放系統說明的先例，所以沒加。
5. 按鍵說明：沒有寫錯的鍵；少寫 Y、U、T、P 四個，補了。
6. 物品與本事的數字：抽了約 100 樣，全部對得上。製符 50「筆力」旁邊的註解寫「還沒接上」，其實 `skx_wi.js:169` 早接了，是註解過時。
7. 開局頭一天：教學、醒來面板、第一天的教法都對得上現在的畫面與價錢，沒有要改的。
8. 六鎮的店：圖樣、外區種子、坐騎用品都有賣。缺的是魚餌、竹釣竿、油罐、渡陰關的項圈，補了。
9. `shortcut:` 註解：見第六節。
10. 沒人用的：見第七節。

## 五、開遊戲看過的（26 格）

- 按 H 開說明，逐頁看有沒有字、要不要捲：元素×按鍵、家宅×按鍵、市集×引導、趕集×引導、同行×引導、懸賞×引導、委託榜×引導、後期裝備×引導、法術×引導、外區人事×引導、外區大事件×引導、坐騎×引導。
- 消息頁：種族×引導、起霧×引導（在晨霧裡走一步會打勾）、外區人事×任務（白朮交棒後，那一則寫的是接手的人）。
- 撞人：接手的大夫（外區人事×台詞）、鎮北甲坊鐵匠有「打造」（後期裝備×配方）、阮插秧有「租田」（外區田×台詞）、溫守田有「同行」（同行×按鍵）、鎮東驛丞有「馬」（外區驛站×按鍵）。
- 趕集那天：鎮東的時鐘旁寫「趕集」（趕集×節慶）；廢廟群的採茶婦寫「買茶・八折」（動態地點×貨單）。
- 霉雨正日在鎮東驛站領坐騎、叫坐騎都被擋（外區大事件×渡船）。
- 鎮東天星的貨架（外區田與魚譜×貨單）、關前車馬店的貨架（寵物×貨單）。
- 拿掉後來加的十幾個存檔欄位再讀檔，讀得進（各系統×存檔，算一格）。
- 按 Y 用火把點面前、按 U 選方向射火矢（少一罐油、箭頭剩兩枝）、按 T 都有反應。P 只看了程式，沒有按過。

## 六、`shortcut:` 註解（45 處）

理由已經不成立、可以改掉的：

- `folk.js:33`：說 `craft_data.js` 沒載入，現在載入了。
- `stall.js:30`：說沒有黑買主，`guild_dark.js` 已經有了。
- `stall.js:60`：說只撿得到凡品包袱，`wildx.js` 已經開得到良品。
- `hand.js:31`：說蒙汗藥煉不出來，現在煉得出，鬼市也有賣。
- `evt_fest.js:147`、`guild.js:80`：說物品不記誰做的，現在有 `it.by`。
- `craft.js:11`：說詞綴不做，現在打造會帶詞綴。
- `craft.js:208`：說製符 50 不加強度，現在加了。
- `npcs.js:8`：台詞與說明已經改讀現任的人。
- `npcs_out.js:164`：說固定文字還提到開局那位，這次修了。
- `worldmap.js:47`：寫三十來張圖，現在約 82 張；離它說的一百張不遠。

其餘 34 處的理由還成立。上一次之後消失的：`map_zhennan`、`map_yanzhou` 兩處灼燒。新增的：`evt_out.js:245`、`npcs_out.js:164`。

## 七、沒人用的（只列，沒刪）

用程式抽最外層的函式與表，整個 v2 只出現一次的。括號是行數。只比對名字，刪之前要再看一次。

完全沒人用（38 個，81 行）：`art_cup.js:6` CUP_FLAGC（1）、`art_cup.js:34` cupTrophy（3）、`art_facdress.js:78` fdsFlag（11）、`art_facdress.js:91` fdsLamp（28）、`art_facdress.js:121` fdsPost（5）、`art_fusang.js:47` fsgEmb（1）、`art_ganyuan.js:121` gy2Emblem（1）、`art_qigong.js:42` QG_WD（1）、`art_sack.js:46` sackDrawAt（1）、`art_sack.js:47` sackDrawFlat（1）、`art_small_g.js:36` xgHen（1）、`art_small_g.js:370` XG_HW（1）、`art_small_g.js:464` xgBone（1）、`art_zhaoyao.js:37` ZY_WD（1）、`bounty2.js:69` xlBoss（1）、`bsx_fest.js:58` bsxDecoAt（1）、`dun_ev2.js:81` xsCell（1）、`dyn.js:65` dyLive（1）、`elem.js:25` EL_GND（1）、`elem_src.js:241` exVentOff（1）、`evt_flood.js:109` floHere（1）、`guild.js:10` pctTxt（1）、`guild_work.js:26` wkTxt（1）、`kitbag.js:24` KB_K（1）、`klx_evt.js:68` KLX_PGW（1）、`live.js:27` lvOn（1）、`nsb_evt.js:19` NSB_TMP（1）、`panel_magic.js:5` profTabs（1）、`panel_skill.js:13` WB_USE（1）、`shichen.js:64` SC_DEF（1）、`sites.js:395` ksLookAt（1）、`skill_luck.js:271` wdSpotOf（1）、`stir2.js:127` jeAt（1）、`teach.js:66` tcTeachers（1）、`tut.js:105` tutHerbs（1）、`yuanxing.js:42` YX_QB（1）、`yuanxing.js:132` yxRisk（1）、`yuanxing.js:133` yxRepN（1）。

只有測試在用（28 個，91 行）：`anim.js:86` animNow（1）、`art_goods2.js:8` YK_KINDS（1）、`art_market2.js:36` xvTrim（8）、`art_race.js:235` xjrPreview（5）、`boxi.js:52` boxiIllegal（1）、`boxi.js:232` casPanelSlot（1）、`boxi_beishan.js:69` jdSim（1）、`boxi_beishan.js:211` cuSim（5）、`chatter.js:69` chatLines（1）、`dun_events.js:41` EV_IDS（1）、`elem.js:250` elTile（5）、`fishmeet.js:130` YU_NPC（1）、`hl.js:105` hlHTML（8）、`icons_cute2.js:116` FOX（1）、`live.js:24` lvBeatAdd（1）、`live.js:40` lvStat（1）、`live.js:41` lvStatReset（1）、`magic.js:256` teachZhu（4）、`mount.js:30` stnCells（1）、`panel_char.js:23` selfPortraitURL（1）、`pet.js:54` pwIs（1）、`skill.js:32` SK_WAY（1）、`tame.js:29` zqKindAdd（1）、`trip.js:120` tpOn（1）、`wildx.js:796` wjFlagSet（7）、`wildx.js:803` wjEvStart（1）、`xsb_talk.js:71` XSB_TIER（29）、`yuanxing.js:280` yxPanel（1）。

`art_sack.js` 那兩個屬於不碰的那一線，只列不建議。

## 八、給後面的人用的

- `yrNow(字)`：把離任的人的名字換成現任的。沒人換過就原樣。
- `yrLive(表)`：整張表的字以後讀到都是現任的名字。新加的固定文字表提到有職位的人，載入時叫一次就好。
- `yrFair()`：這張野外圖靠的那座鎮今天趕集就回鎮的代號，沒有回空字串。

截圖在 `shots_9R/`（12 張）。

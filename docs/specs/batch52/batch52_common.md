# 第 52 批共同規則

照 `docs/specs/batch51/batch51_common.md`（它往上指的各批共同規則都適用）。衝突時以這一份為準。

## 這一批多的規矩

1. **回合制不變**。新東西不加計時器；場面用現成的對話、頭上圖示、走位表現。
2. **字少、圖示優先**：新面板用圖示格與一行字，不寫大段說明；同一句話一天有上限。面板不做三欄。
3. **舊存檔直接讀**：新欄位用到才建；`P.look` 沒有的舊存檔照舊是紅圍巾藍衣。
4. **畫風**：可愛——圓、亮、乾淨、大頭。不畫寫實比例，不整體壓暗。
5. **鎮民的樣子不能變**：這一批只動主角與點名的人；`tests/pixsame.js` 的鎮民、物件比對要過（主角相關的由主代理重存）。
6. **新道具、新方子**要登記在 `tune50_eco.js` 載入之前的檔（上一批壞過）；所以道具另放一個小檔、script 行排在 `tune50_eco.js` 前。
7. **情緣的東西一律透過 `love.js`**：讀寫狀態只用 `lyIs lyRec lyPts lyHearts lyCur lyStage lySpouse lyCap lyAdd lySet lyFree lyEnt` 與 `LY_WHO`、`LY_HOOKS`；不要直接改 `S.ly.cur`、`S.ly.st`。`love.js` 是主代理的檔：要加介面寫進回報，自己只能加不超過 5 行、不改既有函式的行為。
8. **內容紅線照舊**（`batch51_common.md` 第 5 條），情緣另外的紅線在 `b52_M_common.md`「紅線」一節，動到情緣的每一項都要讀。
9. 註解自己一行（行中間的 `//` 會把後面整行註解掉——主代理上一批自己也踩過）。
10. 沒有 GamRef 的工具，回報寫「沒對照過 GamRef」。不照任何現成遊戲的人物、劇情、台詞、數字做；婚俗是自己編的簡單動作，不照現實中特定民族的儀式。

## 測試

共同組：`smoke panels hint hud hud2 lines items icons child reach town text keys look look2 walk live lovecore folkmeet folkday folksee racelife`，加各項點名的。
已知偶發（不是你的項目就不用追）：`folkkid` 的動物四條、`racefest2` 迎親隊少人、`elem2 mil mount nsa plague qboard road sack anim2 hanyuan guild2 guild3 mk_hd pet2 fach_dongshan num51b`；`live_soak` 機器忙時會敗。
量時間、量機率前先看 `uptime`，把負載寫進回報。

## 回報

照 `batch44_common.md`「回報」與 `batch50_common.md`「回報」，另外寫：
- 你自己定案的決定（規格沒寫到的）。
- 沒做到、沒驗到的，一條一條寫。
- 動到別人的檔：哪一檔、幾行、為什麼。

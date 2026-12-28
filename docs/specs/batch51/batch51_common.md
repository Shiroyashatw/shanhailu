# 第 51 批共同規則：上一批沒做完的補完、NPC 行為邏輯

照 `docs/specs/batch50/batch50_common.md`（它再往上指的 44、45、46、48、49 批共同規則都適用）。衝突時以這一份為準。

依據：製作人「把還沒做的補完，還有 NPC 的行為邏輯優化調整，更智能且會有差異化」。

## 這一批多的規矩

1. **回合制不變**：玩家動一步世界才動一步。NPC 的「聰明」寫在每一步的決定裡，不加計時器、不加即時追逐。
2. **每一步的花費要量**：動到 `npcTurn`、`monTurn`、`worldStep` 的，改前改後各量「人最多的圖（官道、鎮南）一拍平均幾毫秒」（`tests/live_soak.js` 的量法），不慢超過 10%，絕對值不超過 8 ms（機器閒時）。找路只在需要時找，結果快取。
3. **用雜湊不用亂數定性格**：一個人的性情、作息偏移、喜好由「代號＋世界種子」算（`folk.js` 的 `wr`、`strH`），讀檔重來一樣；不新增每個人的存檔欄位，除非說明點名。
4. **舊存檔直接讀**；新狀態用到才建。
5. **內容紅線照舊**，另外：孩子不參與打鬥、不被打、不受元素傷害、不上賭桌、不圍觀打鬥（會跑開）；動物不被虐待；不寫拐帶走失找人；`sack.js`、`renlu.js`、`evil_jy.js` 那一線不碰、不接、不仿。NPC 的反應不得出現逼玩家殺人的設計。
6. **字少**：NPC 的反應優先用動作、頭上的小圖示、走位表現，其次才是頭上一句短話；同一句話一天最多出現幾次要有上限（不洗訊息列）。
7. 上一批的開關與介面（`VB_OFF`、`VC_OFF`、`VD_OFF`、`VE_OFF`、`vbCover`、`vdRoof`、`ecoFloor`、`VF`…）不要弄壞。**新方子、新道具要登記在 `tune50_eco.js` 載入之前**（上一批合併時壞過一次）。
8. 沒有 GamRef 的工具，回報寫「沒對照過 GamRef」。不照任何現成遊戲的行為設計、名字、數字做。

測試共同組：`smoke panels hint hud hud2 lines items icons child reach town text keys look look2 walk live eco new50 fight50 link50 see50 foe3 map50 wx50 eco50`，加各項點名的。已知偶發不用追（除非是你的項目）：`yanzhou zhaoyao lairs stir3 act pace shichen stir2 evt3 skx_wj qigong feel ganyuan dyn2`；`live_soak` 在機器忙時改前的版本也會敗。

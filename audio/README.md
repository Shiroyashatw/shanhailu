# audio/ —— BGM 包（`bgm-<包名>.bin`）

這個資料夾只放打包後的音樂。**repo 內不放、也不得放任何裸 `.mp3`／`.ogg`／`.wav`**：
OpenTracks（舊 DOVA-SYNDROME）的音源利用ライセンス禁止事項第 7、8 條，不准把音源本身發給玩家，
也不准讓玩家不經轉換就能直接取得音訊檔（mumi 2026-11-30 條件：OpenTracks 的曲子必須打包）。
原始檔只在作者的機器上，不進 git。

## 這是什麼、不是什麼

- 是：把 Ogg Vorbis 包進自訂容器並做 XOR 混淆，頁面上沒有可點播的音檔網址，一般「另存連結」拿不到 mp3／ogg。
- **不是 DRM**。有心人仍可從記憶體、Web Audio 緩衝或自己照下面格式拆包取得音訊。目的只是「不讓人隨手下載」，不要對外宣稱防盜。
- 混淆用的字串**不是秘密**，寫在 `tools/build_bgm.py` 與下表。

## 檔案格式（版本 1）

全部整數為 little-endian。

| 位移 | 長度 | 內容 |
|---|---|---|
| 0 | 4 | 魔術字 ASCII `SHLB` |
| 4 | 2 | 版本，目前 `1`（uint16） |
| 6 | 2 | 保留，必為 `0` |
| 8 | 4 | 目錄長度 `N`（uint32），單位位元組 |
| 12 | N | 目錄：UTF-8（實際只含 ASCII）JSON，無空白 |
| 12+N | … | 資料區：各曲混淆後的 Ogg 位元組，依目錄順序緊接排列 |

目錄 JSON：

```json
{"v":1,"tracks":[{"id":"title_oriental","off":0,"len":123456,"dur":22.5,"sha256":"<明文 ogg 的 sha256 小寫十六進位>"}]}
```

- `off`：該曲在**資料區**內的位移（從 `12+N` 起算）；`len`：該曲位元組數。
- `dur`：秒，ffprobe 讀出的長度。
- 還原：取 `data[off : off+len]`，對每個位元組 `b[i]` 做 `b[i] ^ KEY[i % len(KEY)]`，`i` 從**該曲第 0 個位元組**起算（不是整個檔案）。
- `KEY` = ASCII `shanhailu-bgm-v1`（16 位元組）。
- 還原後的前 4 位元組必為 `OggS`；`sha256` 對得上才算解包成功。

瀏覽器端：`fetch(...).arrayBuffer()` → 依上表解析 → XOR → `AudioContext.decodeAudioData(ogg.buffer)`。

## 包與曲目

統一轉檔：Ogg Vorbis、44.1 kHz、立體聲、96 kbps（libvorbis），去掉 metadata。

| 包 | 大小（位元組） | 曲目 id（長度，秒） | 何時載入 |
|---|---|---|---|
| `bgm-boot.bin` | 260742 | `title_oriental`（22.500）、`death_zannen`（4.632） | 一進標題 |
| `bgm-town.bin` | 4868368 | `town_chugokucha`（127.692）、`town_garando`（61.992）、`event_han`（72.792）、`city_chinese_trad`（98.325）、`town_night_liyan`（59.193） | 開局後 |
| `bgm-travel.bin` | 3405287 | `travel_jade_throne`（237.453）、`wild_night_darkforest`（93.062） | 第一次需要時 |
| `bgm-combat.bin` | 3670279 | `battle_longtaiko`（56.904）、`battle_thunder_road`（109.662）、`battle_yuanyangdao`（142.344） | 第一次入戰 |
| `bgm-dungeon.bin` | 1047676 | `dungeon_loopable`（94.310） | 第一次進地城 |

合計 13252352 位元組（約 12.64 MB）。曲目 id 與 `js/audio_config.js` 對應。

## 重做

需要 ffmpeg（含 libvorbis）、ffprobe、python3，以及作者機器上的原始音檔目錄：

```
python3 tools/build_bgm.py build  --src <原始音檔目錄> --out audio
python3 tools/build_bgm.py verify --src <原始音檔目錄> --out audio   # 13 首都能解碼、長度與原檔差 < 0.2 秒
python3 tools/build_bgm.py unpack audio/bgm-boot.bin /tmp/x          # 只給檢查，解出的 .ogg 不要提交
```

## 授權與署名

全部 13 首的來源、授權與署名文字見遊戲選單的「音樂署名」。CC BY 3.0 兩首（Liyan／elerya、Views From Atop the Jade Kings Throne／Hitctrl）必須署名。

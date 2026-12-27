# 雲端 Blender 安裝探測（shanhailu-blender-probe）

依據：mumi 2026-12-06 11:16（幕僚長轉達，Game Art Director 11:17 交辦）雲端 Blender 安裝探測

只做安裝與極小場景探測；沒有精靈管線、沒有下載角色模型。Blender 安裝檔與解壓目錄放在工作目錄外（session scratchpad），不進 git。

## 環境
- Ubuntu 24.04.5 LTS，Intel Xeon @ 2.10GHz，**4 核**（nproc=4，1 thread/core），RAM 15 GB，無 GPU（Vulkan 初始化失敗，OpenGL 走 Mesa 軟體渲染）
- 網路：雲端環境原本擋 `download.blender.org`（CONNECT 403），已在環境 allowlist 加入此主機後下載

## 安裝
```
curl -O https://download.blender.org/release/Blender5.3/blender-5.3.0-linux-x64.tar.xz   # 406,944,100 bytes，15.8 s
curl -O https://download.blender.org/release/Blender5.3/blender-5.3.0.sha256
grep linux-x64 blender-5.3.0.sha256 | sha256sum -c -   # OK
tar -xJf blender-5.3.0-linux-x64.tar.xz -C $SCRATCH/blender   # 22.2 s，解壓後 1.3 GB
$SCRATCH/blender/blender-5.3.0-linux-x64/blender -b --version
# Blender 5.3.0 (hash 02f0899d78e3 built 2026-11-10 01:31:18)，build branch blender-v5.3-release
```
`--version` 不需補任何套件。

## 補裝的系統套件
- 第一次 Workbench 渲染直接 Abort：`Couldn't open libEGL.so.1: libEGL.so.1: cannot open shared object file`（logs/02-workbench.log）
- `apt-get install --no-install-recommends libegl1 libegl-mesa0 libgl1-mesa-dri libgl1 libglx-mesa0`
  → 實際新裝的只有 **libegl1**（1.7.0-1build1）、**libegl-mesa0**（25.2.8-0ubuntu0.24.04.5），其餘已預裝
- xvfb 測試：`apt-get install xvfb xauth` → 兩者都已預裝，沒新增套件

## 渲染結果（512×512，`probe_scene.py`：Suzanne + 地板 + Sun 燈 + 相機）
指令：`blender -b --factory-startup --python-exit-code 1 --python probe_scene.py -- <ENGINE> <out.png>`

| 渲染器 | 結果 | render_seconds（Blender 內計時） | 整個程序 wall time（`time`） | 輸出 |
|---|---|---|---|---|
| Workbench | ✅ 成功（補 libegl 後） | 1.36 s | 1.94 s | render_workbench.png |
| Cycles CPU 32 samples | ✅ 成功 | 3.68 s | 4.23 s（user 14.1 s） | render_cycles_cpu32.png |
| Eevee（純無頭 -b，EGL） | ✅ 成功 | 46.13 s | 46.81 s（user 2m20s） | render_eevee.png |
| Eevee 重跑（同條件，第二次） | ✅ 成功 | 34.26 s | 34.85 s | （未保留） |
| Eevee + xvfb-run | ✅ 成功 | 34.24 s | 34.94 s（user 2m04s） | render_eevee_xvfb.png |

- Eevee 在 5.3 的引擎 id 為 `BLENDER_EEVEE`（無 `_NEXT`）。
- Eevee/Workbench log 有 `EGL_BAD_MATCH` 錯誤訊息三行與 Vulkan 警告，但不影響輸出。
- Eevee 慢，推測是沒有 GPU、走 Mesa 軟體 OpenGL（未另外驗證 renderer 名稱）。xvfb 與純無頭兩張 png 大小相同（164,305 bytes）但位元組不完全相同；第二次純無頭重跑也是 34.26 s，所以第一次的 46 s 多出來的應是首次啟動成本，xvfb 本身沒帶來加速。
- 結論：這種 512×512 小場景，Cycles CPU 比 Eevee 快約 10 倍；之後若做精靈渲染，雲端建議用 Workbench 或 Cycles CPU。

## 檔案
- `probe_scene.py`：場景與渲染腳本
- `render_*.png`：輸出
- `logs/`：各步驟原始輸出（`$SCRATCH` = session scratchpad 路徑）

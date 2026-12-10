# CLAUDE.md

開發工作（寫、改、修程式、測試或工具腳本）的第一步：用 Skill 工具啟動 `ponytail`（`.claude/skills/ponytail/`），整個工作都照它做。只讀文件、寫規格、回答問題時不用。

做或改遊戲介面（HUD、背包、商店、對話、技能、製作等）時：這個工作階段如果有 GamRef 的工具（遠端 MCP `https://gamref.com/api/mcp`，上線遊戲的介面參考庫），先查它再排版——先 `get_pattern_summary`，再 `get_screen_spec`，要看像素細節才 `get_screen_image`。沒有這些工具就照常做，並在回報裡寫明沒對照過。

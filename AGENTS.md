# webMentalMath 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 先查 README.md、docs/HANDOFF.md、docs/RIGHTS.md 和 Git 工作區。保留既有修改。新偏好依共用流程維護，不在多個專案重複改寫。
- 修改後執行 `node tools/offline.mjs`、`node --test tools/verify.mjs` 及產品測試，確認離線檔與來源同步。用 `node tools/preview.mjs` 預覽。按階段本機存檔。
- 收到明確「存檔並發布」才依共用流程發布。確認該 App 的 GitHub 目的地、隱私、授權與 Pages 設定，乾淨的 main 使用 `node tools/publish.mjs`，不可跳過版本更新。另行等待 Pages 部署並核對線上版號及離線檔。

## 本專案特有需求

- 手機和平板同等重要，保持畫面簡單穩定。頂列須避開模糊區。題目只放兩數與固定置中的運算符，依 a、b 最大位數在開局預留寬度，整局字級固定且比答案大。直向 2 × 2 按鍵靠近雙手握持重心，矮橫向各一欄分居左右。切換題目、計數、語言不應挪動按鍵。
- 每局兩分鐘，隨機加減乘除，四個不同選項中恰有一個正解。答錯留在原題，答對換題。得分是答對題數減去選錯次數，可為負。保留整局重來鈕。
- 設定僅調整 a（和、被減數上限）及 b（積、被除數上限）。預設值、輸入範圍、起算時機和其他設計決定見 docs/HANDOFF.md。
- 產品測試已整合進 tools/verify.mjs。修改算式時同時檢查長題、最小上限、選項互異、除法整除及到期邊界。

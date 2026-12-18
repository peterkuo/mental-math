# webMentalMath 接手紀錄

## 共用測試清單

依 webapp-kit 的 publishing.md 把 webMentalMath 登記到所有 App 共用的 webApps.html。測試及發布後刷新該列，確認 Local 和 GitHub Pages 連結及版本。此處記錄是否已同步，私人網路位址只留在本機。

## 專案狀態

- 初始狀態為本機計數器示範。接下來實作真正的產品、各語系、正式圖示、功能測試與公開說明。
- 執行指令見 README.md。主畫面圖示由 tools/icons.mjs 首次產生，後續切勿覆蓋自訂圖示。offline.html 由建置工具產生，須與來源一起提交。
- GitHub 擁有者、可見性、Pages 網址、英文 About、SEO、網站地圖、GoatCounter、Google 驗證均待該產品確認。不要沿用其他網站的帳號、憑證或驗證碼。
- 記錄使用者決策、共用規則變更、已執行的自動測試、模擬、實機驗證與待辦。首次需驗收 iOS、iPadOS、Android、桌面、主畫面啟動、單檔下載及斷網重開。
- 預設不自動更新，在問號說明中按「檢查更新並安裝」才更新。替換計數器時，依產品重寫 site.js 的 canApplyUpdate() 和對應測試，保護進度。保留手動更新、離線 HTML 不自行更新的各語系說明及獨立測試。

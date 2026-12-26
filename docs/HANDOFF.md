# webMentalMath 接手紀錄

## v020 Wave3 旗艦打磨：挑戰戰報閉環、兩段防誤觸重來與去工程師腔

- **挑戰模式戰報閉環**：
  - `results.js` 的 `resultText(round, code, challenge)` 支援傳入 `challenge` 並計算勝負分差（`win` / `tie` / `loss`），使用 Unicode 減號與 LRI/PDI 數字隔離確保 18 語系與阿拉伯文 RTL 正確顯示；無挑戰時 `outcome` 為 `null` 不影響一般局面。
  - `index.html` / `style.css` / `app.js`：開局後於挑戰模式在 `.note` 低調保留目標分數（`targetShort`，不淡出）；結算頁 `#result` 新增 `#challengeOutcome` 戰果徽章，1080×1350 成績圖 `scoreCanvas()` 同步印製對應勝／平／敗圓角膠囊（仍嚴守零網址、零 QR Code 原則）。
- **防誤觸與桌面手感升級**：
  - 局中 `#restart` 改為零彈窗 2.5 秒兩段確認（`data-confirm="true"` 顯示「再按一次重來」並切暖陶土提醒色，作答／開彈窗／逾時自動復原）；未開局（`body.ready`）時弱化為低調輪廓鍵。
  - 桌機精準指標（`@media (hover:hover) and (pointer:fine)`）透過 `#answers button::before` 讀取 `data-key="1..4"` 顯示極淡鍵帽提示（不更動 `textContent`，手機／平板完全隱藏）。
  - 答對瞬間對按鍵本體補上 160ms 柔和淺綠微閃回饋（遵守 `prefers-reduced-motion: reduce`）。
- **設定頁去工程師腔與運算子體感**：
  - 移除 `#preferences` 的 `a · + −` / `b · × ÷` 工程師變數標籤，改為 18 語系白話標籤（`limitAddSub`、`limitMulDiv`），並同步去除 `factorMinimum` 中的變數 `b`。
  - `#operations` 移除最後一顆勾選框的 `disabled` 硬鎖，改為嘗試取消最後一項時自動還原勾選、觸發「至少選一種」高亮搖晃提醒與 `#toast` 提示。
- **測試與驗收**：
  - 編版 `v020`，執行 `node tools/offline.mjs` 重建 `offline.html`（100% 離線獨立可用）。
  - `node --test tools/verify.mjs` **32/32 通過**（新增挑戰勝負 18 語系與介面檢核測試）；全部 `.js` `node --check` 通過。
  - 共用庫 `stability-lint.mjs mental-math` **0 error**，`stability-smoke.mjs mental-math` **5/5 gates PASS**。
- **下一步**：提交並推送 `v020` 至 `origin/main`；公開目錄 `webApps` 版號同步交由投遞箱／總控統一處理。

## v019 R2 規範升級（d6540e5）、防禦性前端、UI 打磨與 GitHub Actions CI

- **R2 規範與穩健性底線**：
  - **四層知識庫**：`docs/KNOWLEDGE.md` 升級對齊 `webapp-kit/template/docs/KNOWLEDGE.md`（願景／憲法／真人原話 → 技術真相 → 核心決策與踩坑 → 近期收件區，保留全部既有決策與原話，≤ 150 行）。
  - **`schemaVersion` 與損毀 JSON 降級**：`app.js` 讀取 `webMentalMath.limits` 新增 `parseSavedLimits()`（相容舊格式無 `schemaVersion`，遇損毀 JSON、非法型別或高於目前版本安全降級回 `defaults`），寫入時帶 `schemaVersion: 1`；嚴守只用 `localStorage.getItem`/`setItem`/`removeItem` 以相容 `tools/history.mjs` 隔離檢查。
  - **全域錯誤逃生出口**：監聽 `window` `error` / `unhandledrejection`，異常時顯示低調 `#crashBanner`（18 語系 `crashTitle`、`crashReset`、`crashReload`），提供「重設設定」與「重新載入（`history.go(0)`，避免觸發離線檔 `location.reload` 禁令）」自救按鈕。
  - **Zero CDN Drift**：維持零外部執行期依賴；`og:url` 與 `og:image` 置於 `<!-- web:head -->` 內，確保正式站有完整 Open Graph 預覽卡且 `offline.html` 不夾帶外部網址。
- **系列一致性與 UI 專業打磨**：
  - `style.css` 對齊共用 Design Tokens（`--bg`、`--surface`、`--ink`、`--accent`、`--line`、`--radius`、`--tap-min: 44px`，保留 `--paper`/`--green` 別名）與強化版 `@media (prefers-reduced-motion: reduce)`。
  - **窄螢幕頂列 ≥ 44×44px**：修正 `@media (max-width:520px)` 下 `header .icon` 由 `clamp(38px,11vw,44px)` 調整為 `var(--tap-min)`（原 `390px` 寬度僅 `42.9px`），並微調 `.brand` 字級與間距確保 18 語系皆不溢位。
  - **微互動與懸停質感**：補齊 `#restart`、`#share`、`#copy`、`#copyLink`、`#update`、`#offline`、`#crashReset`、`#moreApps` hover 態、`#share:disabled` 停用態、調整 `#copy` 垂直間距避免誤觸，並將複製成功提示升級為 **1.8 秒自動淡出 Top-Layer Popover `#toast`**（不擠動按鈕寬度、`#shareOptions` `<dialog>` 開啟時仍浮在最上層）。
  - **快捷鍵**：補齊 `?` 開／關說明對話框（`Esc` 關彈窗由原生 `<dialog>` 支援、`Ctrl/⌘+S` 下載離線檔維持原機制）。
  - **R053 分享按鈕**：維持 `v018` 拍板定案，僅設於高動機結算畫面 `#result`（防限時作答主頁誤觸，已向共通規範送出 `R092` 提案）。
  - **Open Graph**：補齊 `og:type`、`og:title`、`og:description`、`og:url`、`og:image`（`offline.html` 僅保留無 URL 標籤）。
- **CI 與自動化驗收**：
  - 新增 `tools/smoke.mjs`（內建白名單隨機 port server、Playwright 測 `1280×800` 與 `390×844`、44px 圖示、`?`/`Esc`、`schemaVersion: 1` 重整還原，及 `--url` 部署後查核）與 `.github/workflows/verify.yml`。
  - `tools/verify.mjs` 新增 R2 baseline 靜態檢查，共 **31/31 通過**；全部 `.js`/`.mjs` `node --check` 通過；`offline.html` 已重建同步。
  - 無頭 Edge CDP 實測（HTTP 預覽＋`file://` 單檔）：0 `console.error`/`pageerror`/失敗請求、桌面 `1280×800` 與 18 語系 × (`390×844`／`844×390`) 全數無水平溢位且頂列圖示全 ≥ `44×44px`、`?`/`Esc`、R034 粗體、`schemaVersion: 1` 還原、損毀 JSON 復原回 `2:00`、10 秒負分結算與 `#shareOptions`、`#copyLink` 1.8s `#toast` 按鈕零抖動（130px → 130px）＋剪貼簿失敗 `#manualLink` 降級、`#crashBanner` 自救重設，全部 PASS。
- **已知限制與實機待測**：iPhone／iPad／Android 手機和平板實機（握持、主畫面安裝、螢幕鍵盤、鎖屏、原生分享面板與 LINE 是否同收圖文）、Mac `⌘S`、18 語系母語校對；舊版瀏覽器若不支援 Popover API，`#toast` 自動降級為 `.is-visible` 浮層。
- **下一步**：`publish.mjs` 封存 `v018` 至 `history/v018.html` 並發布 `v019` 至 `origin/main`；公開清單 `webApps` 版號同步留待協調者批次更新。

## v018 R034 說明重點粗體、meta 一致化與待機 hashchange

- **R034 說明重點粗體**：`app.js` 新增安全 DOM 解析函式 `setRichText()`（不使用 `innerHTML`），`locales.js` 為 18 語系的 `rules`、`updates`、`fixedVersion`、`installApple`、`installAndroid` 加上關鍵動作與條件粗體；`site.js` 安裝模式同步支援 `setRichText()`；`tools/verify.mjs` 補齊 18 語系粗體配對驗收。
- **細節與邊界修補**：
  - `index.html` `<meta name="description">` 由舊名 `webMentalMath` 改為 `Mental math`（`localStorage` 儲存鍵 `webMentalMath.*` 仍刻意保留相容）。
  - `app.js` 新增 `hashchange` 監聽，僅在尚未開局（`round.end === null`）且未結算時載入新的挑戰連結，不覆寫 `localStorage` 且不打斷進行中局數。
  - R053 拍板定案：維持 `#share` 僅設於結算畫面（`#result`），確保限時作答主頁零干擾與防誤觸（並已向共通規範送出 `R092` 立案）。
- **驗收**：`node tools/offline.mjs` 重建 `offline.html`；`node --test tools/verify.mjs` **30/30 通過**；全部 `.js` `node --check` 通過；無頭 Edge（HTTP 預覽與 `file://` 單檔）0 `console.error`/`pageerror`/失敗請求，涵蓋 18 語系 × 桌面 `1280×800`／手機直向 `390×844`／矮橫向 `844×390` 無水平溢位、`#guideDialog` `<strong>` 正確渲染且無殘留 `**`、待機與局中 `hashchange` 邊界。
- **已知限制與實機待測**：iPhone／iPad／Android 手機和平板實機（握持、主畫面安裝、螢幕鍵盤、鎖屏、原生分享面板與 LINE 是否同收圖文）、Mac `⌘S`、18 語系母語校對。
- **下一步**：待 `webApps` 公開目錄工作區乾淨與鎖釋放後，於 `webapp-kit` 執行 `node tools/publish-app.mjs mental-math --sync` 同步公開目錄版號（`v018`）與更新時間。

## v017 規範檢查與 R042 補齊

- **目前進度**：已補齊 R042、新建 `docs/KNOWLEDGE.md`、更新離線檔與驗證測試，並準備於本輪提交及發布 `v017` 至 GitHub Pages（`main` 根目錄，正式網址 `https://peterkuo.github.io/mental-math/`）。
- **R042 補齊**：頂列版號旁新增純文字不可點擊、可選取的 `by TaiOne`（`dir="ltr"`，與版號同字級、`#60746a` 稍淡色、對比度 `4.69:1`，獨立於 `#version`）；「？」說明底部新增 18 語系 `#moreApps` 連結（含另開分頁 `aria-label`）指向 `https://peterkuo.github.io/webApps/`（`target="_blank" rel="noopener noreferrer"`，最小高 44px）。同步編版 `v016 → v017` 並重建 `offline.html`。
- **封存與離線白名單**：`tools/history.mjs`（`fixedHTML()`）與 `tools/verify.mjs` 精準白名單單一 R042 `#moreApps` 連結（其餘 `href=`/`src=` 仍嚴格阻擋），並於 `tools/history.test.mjs` 補重複／竄改連結拒收測試。
- **知識庫**：依範本新建 `docs/KNOWLEDGE.md`（三層結構，38 行，收件區已清空）。
- **怎麼測試**：
  1. `node tools/offline.mjs`（重建離線單檔與主畫面名稱／安裝檔）
  2. `node --test tools/verify.mjs`（30/30 通過，涵蓋算式、挑戰連結、18 語系、歷史封存、離線檔、Service Worker 與統計隔離）
  3. `node tools/preview.mjs`（本機預覽，另可以無頭 Edge 測試 HTTP 預覽與 `file://` 離線單檔）
  - 本輪實測：30/30 Node 測試與全部 `.js` `node --check` 通過；無頭 Edge（HTTP 預覽與 `file://` 單檔）0 `console.error`/`pageerror`/失敗請求，涵蓋 `localStorage` 重整還原、10 秒負分（`−1`）結算與 PNG 圖卡下載備援、新分頁挑戰連結不覆寫偏好、R042 另開分頁保留原狀態，以及 18 語系 × 桌面 `1280×800`／手機直向 `390×844`／矮橫向 `844×390` 無水平溢位、無重疊且主按鍵可見。
- **已知限制與實機待測**：iPhone／iPad／Android 手機和平板實機（握持、主畫面安裝、螢幕鍵盤、鎖屏、原生分享面板與 LINE 是否同收圖文）、Mac `⌘S`、18 語系母語校對；另同分頁僅改 URL `#` fragment 時未監聽 `hashchange`（新分頁或重整正常載入）。
- **下一步**：
  1. 待 `webApps` 公開清單鎖釋放且工作區乾淨後，於 `webapp-kit` 執行 `node tools/publish-app.mjs mental-math --sync` 同步公開目錄版號（`v017`）與更新時間。
  2. 待與使用者確認：R053 分享按鈕位置（已同步向共通規範立案討論「限時／專注操作型 App 僅於結算畫面放分享鈕」）、R034 說明重點粗體、`index.html` `<meta name="description">` 舊名 `webMentalMath` 是否改為 `Mental math`。

## v016 結算與分享

- 結算獨立排版，移除歸零時鐘與重複算式，放大分數，分開計答對題數和選錯次數。依本局有效運算與上限顯示時間、題型和範圍，局中更新設定留到下一局。保留頂部安全距離，直向上下排列，矮橫向左右分欄。結算後短暫防誤觸。
- 成績圖在裝置端產生，1080 × 1350 PNG，依截止時間顯示當地日期。畫面與圖片均不放 QR Code 或網址。按分享送出圖片、邀請短句與正式站挑戰連結，分享後可另複製連結。取消可重試，不支援則提供存圖與複製，剪貼簿不可用才顯示可選取網址。
- 網址片段限定秒數、有效運算、使用中的上限與分數，排除其他參數。開啟後以相同條件隨機出題，首次選答開始計時，未主動變更並儲存設定就不改寫原偏好。分數未驗證，不作競賽依據。
- 30 項自動測試通過。Windows Edge 模擬 18 語系 × 11 尺寸，另實跑 10 秒負分、局中改設定、重玩、單檔、下載圖片與連結還原。以模擬分享及剪貼簿 API 檢查傳入檔案和連結、取消、拒絕與手動複製。iPhone、iPad、Android 手機和平板的握持、原生分享面板及 LINE 是否同收圖文仍待實機核對。

## v013 發布 · R016（批次 #236）

- 修正鍵盤令整個視窗一起縮小時，焦點欄位留在畫面外的問題。只在焦點或可視尺寸變更時調整，保留手動捲動及鍵盤覆蓋時原有的空間處理。只捲動設定對話框，保留背景題目。另驗秒數、a、b 切換、無效輸入和手動捲到儲存按鈕。
- 27 項測試通過。Edge 在本機、模擬安裝模式及單檔驗證縮窗、旋轉尺寸、可視區縮小與復原。18 語系 × 390×400、844×200 在 900 ms 內欄位完整可見。首次重排 130 ms 時偶有尚未就位。
- 批次 #243 依使用者確認，沿用上述預覽版號提交、封存上一版並發布到 GitHub Pages。手機與平板實機待驗。

## v012 更新說明（R030）

- 「？」把更新與下載說明各自放在對應操作旁。另存目前版本不會更新主畫面版。區網 HTTP 無 Service Worker 時不顯示手動更新指示。保留既有更新機制，依本輪授權提交及發布，手機實測待確認。

## v011 螢幕鍵盤修正

- iPhone 使用者回報鍵盤擋住設定且無法上捲。模擬 390 × 844、可視高度 476px 時，原本 b 欄下緣超出 101px，視窗無剩餘捲動距離。設定視窗現在跟隨可視高度和頂部位移，必要時將焦點所在列捲到中間。
- webapp-kit 已新增螢幕鍵盤遮擋與捲動驗收。以 origin/main 的下一版預覽，重建 offline.html，`node --test tools/verify.mjs` 通過 26 項。本機及正式版共用 v011。
- Windows Edge 模擬鍵盤可見範圍、直橫向、部分安全區及頂端位移，手機直橫向比對 18 語系，另測平板尺寸。區網及離線單檔已檢查秒數、a、b 切換，無效值重試、滑到儲存、重開與取消、答題及重來。
- 待實機確認 iPhone Safari 和主畫面開啟時的鍵盤動畫、欄位切換、旋轉、捲動與收起復原，再依序測 iPad、Android 手機和平板。

## v008 正式站瀏覽統計

- 使用 taione 的 GoatCounter，限定正式站 /webMentalMath/ 及其 index.html。線上頂層頁面可見時只計一次，僅傳固定路徑、固定標題及隨機防快取值。不載入第三方統計腳本。此設定取代先前統計相關紀錄，搜尋驗證維持原狀。
- 執行 node --test tools/verify.mjs 檢查私人參數隔離及離線、預覽、其他路徑不計數。發布時另核對正式請求，後台收件須獨立確認。

## v007 依開啟方式更新

- 一般分頁在開啟或重載時自動查版，主畫面與獨立安裝版保留舊有 manual 快取，只有從說明按「檢查更新並安裝」才更新。browser 快取獨立，整批取得成功才換版。離線沿用可用快取，下載的 HTML 維持原版。此規則取代下方舊版兩種方式都手動更新的紀錄。
- 保留 version.js 與原專案的操作保護。舊版 Service Worker 尚未交接時，可能需要再開啟一次。實機待測 iPhone、iPad、Android 手機與平板，特別是主畫面與瀏覽器交替開啟。
- 本機驗證通過 Node 測試 21 項。Edge 手機尺寸模擬以先前 Git 版建立快取，再切換新版，確認一般分頁自動升級、模擬主畫面保留原版、手動更新後兩種模式均可離線重開。

### 先前紀錄

- 本次發布目標 v006，分支 main。已驗證 18 份安裝檔及 Edge 本機繁中預填「心算練習」。Node 測試 30 項通過。 上線後核對公開目錄、正式快取與本機清單。

## 主畫面預設名稱

- 安裝名稱跟隨當前介面，包含網址指定、手動選擇與切回自動。 名稱沿用公開目錄，啟動位置不隨語言改變。
- 修改 tools/directory-names.json 或圖示後執行 node tools/offline.mjs，同步更新 home-names.js、18 份安裝檔與單檔離線版。 sw.js 快取各語系安裝檔。
- 本機共用清單已刷新。Edge 手機尺寸模擬驗證 Apple 名稱、瀏覽器解析的安裝檔、語言切換和斷網重開。另測 file:// 離線開啟。 iPhone、iPad 及 Android 的實機新增、圖示文字與啟動仍待驗證。既有圖示不保證自動改名。本次主畫面名稱更新列入 v006，沿用 https://peterkuo.github.io/webMentalMath/ 的 main 根目錄部署。

## 舊版手動更新與頂端檢查（歷史紀錄）

本次列入 [webApps](https://peterkuo.github.io/webApps/) 公開目錄，README 加入回程連結。當時首次成功快取後，僅在問號內按「檢查更新並安裝」才查版。

Edge 模擬手機、平板直橫向與安全區，測過重開、復線不換版、更新失敗保留原版，以及安裝後斷網重開。仍需在 iPhone、iPad 的 Safari 和主畫面實測頂端清晰度及工具列伸縮，Android 手機和平板 Chrome 亦待實機確認。

2026-12-19 更新。由相鄰 webapp-kit 建立的獨立專案，main，首次發布 v001。

webapp-kit 已於 e892997 把問號手動更新、頂端安全留白和新 App 發布後自動登錄 GitHub 公開目錄納入共用規範及範本。既有專案保留原發布工具，仍須核對公開目錄。

## v005 選項的個位數

- 每題四個不同正整數選項，只有一個正解。先用正解加或減 10 配出同個位數的錯答，再把這一對平移成另一組不同個位數的選項，最後洗牌。兩組都有重複尾數，避免重複的數字提示正解。a、b 仍限制算式及正解。
- 19 項 Node 測試通過，逐一檢查正解 1 至 9999、所有非空運算組合、邊界及選項唯一性。Edge 模擬手機區網預覽與平板離線 HTML 各檢查 100 題，另測同尾數錯答扣分且不換題、答對才換題。發布後核對正式站與離線檔版號，並同步公開目錄與共用測試清單。

## v004 練習項目

- 設定用四個勾選框。最後一項保持勾選，先勾另一項就能改選。儲存前可取消或恢復預設。尚未開始時立即生效，進行中從下一局或整局重來生效。既有 webMentalMath.limits 新增 operations 字串，舊版沿用 a、b、秒數並預設全選。
- b 小於 4 時只在勾選的加減法中出題。若只練乘除，提示需將 b 設為 4 以上再儲存。只剩唯一算式時允許重複，選項重新洗牌。字級按本局可出題的上限計算。
- 18 項 Node 測試通過，涵蓋 15 種非空勾選組合及小上限。Edge 斷網驗證勾選、局中變更與重來、取消、預設值、舊設定、重載與錯誤提示。5 種手機和平板尺寸 × 18 語系，勾選列觸控區至少 44px，設定無水平溢出。實機仍待測。

## 出題驗證

v003 重新產生離線 HTML，16 項測試通過。另從 2 至 9999 各抽 24 題，共 239,952 題，Edge 斷網開啟離線版再抽 600 題。以 b 為 2、3、4、5 及一般和最大值驗證運算種類、兩因數下限、選項唯一、整除和避免連續重複的處理。此規則為遊戲專屬。

## 玩法和介面

- 使用者要求手機與平板適用的極簡四則心算，每局可設 10～600 整秒，預設 120 秒。每題四選一，答對才換題。上方列出答對題數 c 和選錯次數 d，結算 c − d，可為負分。
- 本版選擇第一個答案按下才起算，這次也計分。只出正整數。乘法兩數、除法的除數與商皆至少 2，除法整除且被除數為合數。b 小於 4 時只出加減，保留原有設定與儲存格式。選錯的鍵劃掉停用，每個錯誤選項只扣一次。答對換題後有 180 毫秒防連點。時間到顯示算式與分數，可再玩一次。
- a 為和及被減數上限，b 為積及被除數上限。本版預設各 100，取兩位數加減和熟悉乘法表為主，偶爾有較寬的因數組合。範圍 2 到 9999，限制算式，若上限太小，干擾選項可超過上限以滿足個位數配對。局中儲存設定下一局生效。
- 使用者回報頂端模糊。主畫面以小視窗高度 svh 佈局，直向頂列從安全區再下移至少 48px，矮橫向至少 30px。未使用模糊濾鏡，Safari 實際效果仍待真機確認。
- 題目移除風景和「＝？」。每局以兩項上限的最大位數預留寬度，固定中間符號與左右欄寬，同一畫面不隨題目縮放。旋轉裝置時依新空間調整。
- 直向將四鍵上移到雙手握持區，矮橫向左右各兩鍵。點「整局重來」立即清除舊計時、計數和錯答狀態，套用最新設定並換題，等待第一次作答。鍵盤 1 到 4 依先上後下、由左至右的順序作答。

## 程式和保存

- game.js 管出題、計時邊界與計分。app.js 管介面、語言和輸入。localStorage 僅存 webMentalMath.language 及 webMentalMath.limits。舊設定保留 a、b，缺少 seconds 或秒數無效時採用 120 秒。開局時固定本局時長，倒數和進度條共用 round.duration（毫秒）。無儲存權限時可在本頁使用。遊戲狀態不跨重載。依裝置時鐘算剩餘時間，鎖屏、說明對話框或切換 App 繼續計時，改系統時間會影響倒數。
- index.html、style.css、locales.js 為畫面與 18 語系。version.js 為共用版號。sw.js 以網站範圍分隔快取，一般分頁開啟或重載時自動查版，安裝版由問號手動更新。已開局或結算時不強制重載。區網 HTTP 預覽無法使用完整 Service Worker 功能。
- 從專案根目錄執行 `node tools/offline.mjs`、`node --test tools/verify.mjs`、`node tools/preview.mjs`，見 README。tools/icons.mjs 產生原創四則圖示。offline.html 和圖示需提交。授權見 RIGHTS.md。共用規則無新增偏好，保留 .webapp-kit 基線及備援文件。

## 驗收

- 本版涵蓋 10 組上限共 30,000 題、正整數和整除、唯一答案、不連出相同算式、錯答重試、跨時限計分、語系、快捷鍵、離線檔及手動更新。
- Windows 無頭 Edge 已跑完兩分鐘，答對 1 題、錯 2 次結算 −1，重玩歸零，局中設定下一局套用，快取後斷網重開能作答。模擬新版測過復線不自動更新、手動查無新版、缺檔保留舊版、局中更新下次開啟生效、閒置時手動更新重載。
- Edge 測過 Ctrl+S 和問號下載，檔案與建置結果一致。空資料夾、乾淨瀏覽器、離線 file:// 可答題、切換語言和重開，連網後仍無外部請求。另測自動語言、網址優先、手動選擇和重載、切回自動、設定錯誤和取消。
- 先前以無頭 Edge 檢查 18 語系 × 28 組視窗與安全區組合。從一位換至四位數時運算符位置、字級與按鍵位置不變。390 × 844 無額外安全區時，預設題目約 71px、答案約 40px，兩排按鍵中心在畫面高度約 50% 和 67%。
- 本次 Windows 無頭 Edge 驗證舊設定、無效值、全形輸入、重新載入與恢復預設。實跑 10 秒，核對進度條、到期分數及局中改 600 秒後下局才生效。10:00 轉 9:59 時時鐘、題目與選項位置不變。61 秒重來顯示 1:01，區網 90 秒顯示 1:30。18 語系 × 10 組直橫向視窗的設定無橫向溢出。Ctrl+S 和問號下載與成品一致，斷網開啟後能改為 600 秒並重來。
- 實測局中改上限再重來，計時回到設定值、答對答錯與停用選項歸零，等第一次按鍵才重新計時。另確認到期結算與再玩、區網及離線檔可重來。桌面模擬無法驗證握持手感。
- 待測 iPhone、iPad 的 Safari，Android 手機及平板的 Chrome，含主畫面安裝、直橫向、安全區、頂端模糊、工具列、觸控、螢幕鍵盤、鎖屏與離線冷啟動。Mac ⌘S 僅有自動測試，翻譯尚待母語校對。

## 清單與後續發布

- 已登記共用 webApps.html，發布後刷新並比對本機和 GitHub Pages，同步 webApps 公開目錄的心算版號。私人位址只留本機清單。
- 使用者確認公開 [peterkuo/webMentalMath](https://github.com/peterkuo/webMentalMath)，由 main 根目錄提供 [正式站](https://peterkuo.github.io/webMentalMath/)。已設定英文 About、Website 與 README，首頁依網址設定 canonical，hreflang 與 sitemap.xml 共 19 個入口。未啟用 GoatCounter 或 Search Console，未提交網站地圖。
- 授權後從乾淨 main 執行 `node tools/publish.mjs`。核對本機 HEAD、遠端 main、Pages 部署提交、網站 version.js、畫面與離線檔，並刷新共用清單。

## v014 · 直接更名

- webMentalMath 移至 [mental-math](https://peterkuo.github.io/mental-math/)，保留 Git 歷史、舊版封存與原有偏好儲存鍵。舊圖示可能需要從新網址重新加入主畫面。後續使用新專案名稱，較早的紀錄沿用當時路徑。

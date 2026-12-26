# tdee-macro 專案交接

> **狀態：本機已驗收提交，待 GH 發布員單線建倉與 Pages 發布**

## 目標與使用情境

- **排名與類別**：9 人陪審團公投榜 #033｜健康健身與醫療照護（**(C) 可泛化全球工具**，無硬地區限制，不標記 `data-region`）。
- **對標產品**：MyFitnessPal / Lose It! / Cronometer（將被付費牆與強制註冊鎖住的營養素配比解放為免費、零登入、純前端離線算盤）。
- **主要裝置與操作**：全裝置工具（行動直向優先、桌機雙欄對照），高頻為切換目標／拖曳配比滑桿與複製分享計畫；開箱即有預設範例（男性 28 歲、175 cm、72 kg、中度活動、減脂 -15%、均衡 30/40/30）。

## 使用者已確認的偏好、專案例外及原因

- 使用者當次明確授權一次完成實作、自動化驗證、本機 Git 首次提交、填妥 `tools/directory-names.json`、登記 Local `catalog.mjs` 與釋放鎖；**嚴守新 App 首發 GH 單線解耦規範**，本對話未執行 `gh repo create`、未推送 GitHub、未修改 `webApps` 公開清單。
- 畫面顯示 `v001 · Beta`（`version.js` 保持純 `'v001'`）；待轉正前須補 5 角色黑盒假人驗貨（Persona QA）。
- 分享按鈕歸類（R053）：帶參數計算／計畫型工具，主結果卡內置「分享計畫」（`navigator.share`／剪貼簿降級，含可讀摘要與 `#` 參數連結）與「複製摘要」。
- 紀錄型備援：附本機紀錄快照、一鍵匯出／匯入 JSON 備份，以及重設／刪除／清空 4 秒可點擊 Undo（Top Layer `#toast` `popover="manual"`，R098／R099）。

## 檔案分工、資料保存、版本與快取機制

- `index.html`：主頁面與 `<dialog>` 說明／更新／下載／歷史／意見箱入口。
- `style.css`：低彩度暖中性無印風格 Design Tokens、等寬數字（`tabular-nums`）、RWD 雙欄／單欄、安全區間距與 `prefers-reduced-motion`。
- `calc.js`：純運算引擎（Mifflin-St Jeor、選填體脂率切換 Katch-McArdle、公制／英制互換、營養素自動平衡 100%、URL `#` 編解碼、JSON 備份驗證）。
- `app.js`：UI 控制器、18 語系套用、`localStorage` `try/catch` 安全讀寫（`tdee-macro.language`、`tdee-macro.state.v1`、`tdee-macro.logs.v1`）、Undo Toast、分享與備份。
- `locales.js`：完整 18 語系 UI 與說明文案（支援繁中／英文及全 18 語，含 `ar` RTL）。
- `site.js`、`download.js`、`versions.js`、`sw.js`、`version.js`：沿用 `webapp-kit` 雙軌快取隔離（瀏覽器自動查版 vs 安裝版手動更新）、單檔下載與按需歷史版本。
- `icons/app-180.png`、`app-192.png`、`app-512.png`：由 `tools/icons.mjs` 原創繪製之三段式營養素圓環圖示。

## 單檔離線版產生與驗收、授權和素材來源

- 執行 `node tools/prepare-preview.mjs` 準備 `v001` 與 `offline.html`（內嵌 `style.css`、`version.js`、`locales.js`、`calc.js`、`app.js` 與 MIT 授權全文，保留 `#feedback` 白名單連結，無統計、無外部 CDN）。
- 素材皆為原創程式繪製與系統字型，MIT 授權（`© 2026 TaiOne`），見 `docs/RIGHTS.md`。

## 本次更新的通用偏好與範本同步狀態

- 開工查核日期：2026-12-26。完整讀取 `webApp/AGENTS.md`、`webapp-kit/AGENTS.md`、`START.md`、`publishing.md`、`design.md`、`languages.md`、`legal.md`、`docs/TASTE.md`。
- 已產生規則快照 `docs/WEBAPP-RULES.md` 與基準 `.webapp-kit`。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態

- **Local 測試清單（`webapp-kit/webApps.html`）**：已透過 `catalog.mjs --add tdee-macro "TDEE & Macro"` 寫入 `catalog.local`；執行 `--refresh` 時因 `127.0.0.1:4417` 清單服務未啟動回傳 `fetch failed`，啟動服務後補跑 `--refresh` 即可。
- **GitHub 公開目錄（`webApps`）**：**待 GH 發布員單線建倉與 Pages 發布後投遞 `directory-queue` 同步**（`tools/directory-names.json` 18 語系名稱已填妥驗證通過）。

## 本機預覽、測試、建置及發布指令

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
node ../webapp-kit/tools/stability-lint.mjs tdee-macro
node ../webapp-kit/tools/stability-smoke.mjs tdee-macro
```

## GitHub 儲存庫、分支、Pages 來源、正式網址

- 預計儲存庫：`<owner>/tdee-macro`（公開，`main` 根目錄部署 GitHub Pages）
- 預計正式網址：`https://peterkuo.github.io/tdee-macro/`
- 目前狀態：**僅本機 `main` 初始提交，尚未建立 GitHub 遠端、尚未推送**（待 GH 發布員處理）。

## 如何查核線上版本與本機待發布內容

- 本機版號：`v001`（畫面顯示 `v001 · Beta`）。
- 待 GH 發布員完成後，比對 `git ls-remote origin refs/heads/main` 與正式站 `version.js`、`offline.html` 及 `tools/smoke.mjs --url`。

## 統計、搜尋驗證及索引狀態

- `site.js` 已配置 GoatCounter 端點 `https://taione.goatcounter.com/count`，限定 `https://peterkuo.github.io/tdee-macro/`（及 `index.html`），已通過模擬單元測試驗證私人參數隔離。後台入帳與 GSC 驗證待上線後另行核對。

## 已測項目與結果、實機待測項目

- **自動化測試與煙霧檢查（2026-12-26 全數通過）**：
  - `node --test tools/verify.mjs`：**21/21 PASS**（含 Mifflin-St Jeor / Katch-McArdle 公式、單位轉換、營養素平衡 100%、hash 往返、備份驗證、18 語系、離線單檔、`sw.js` 隔離、GoatCounter 隔離、孤兒控件）。
  - `node ../webapp-kit/tools/stability-lint.mjs tdee-macro --strict`：**0 error, 0 warn**。
  - `node ../webapp-kit/tools/stability-smoke.mjs tdee-macro`：**5/5 gates PASS**。
  - 暫存無頭 CDP 端到端腳本（測畢已刪除）：桌機 `1280×800` 與手機 `390×844` 零溢位與全可見控件 Hit-Test 通過（已修正 `.result-card` `position: sticky` 覆蓋 `.log-card` 按鈕問題）、`<dialog>` 內控件 Hit-Test 通過、`zh-TW` / `de` / `ar` RTL 零溢位、公英制轉換、Katch-McArdle 切換、45% 滑桿自動平衡 100%、Undo Toast、重新整理 `localStorage` 還原、`file://offline.html` 互動與 0 `console.error` / `pageerror`。
- **實機待測項目**：iPhone / iPad Safari 與 Android Chrome 加入主畫面、頂端安全區清晰度、螢幕鍵盤彈出與捲動、原生 `navigator.share`、斷網重開與 `webapp-kit` 雙軌快取切換。

## 已知限制與下一步

- 下一步：由常駐窗口「**GH 發布員**」單線排隊建倉 `<owner>/tdee-macro`、推送 `main`、啟用 GitHub Pages、線上驗收並投遞 `directory-queue`；公開清單草稿建議：`TDEE & Macro — Instant Mifflin-St Jeor BMR, TDEE and macro gram calculator. Offline, no login.`（繁中：`免登入離線算出 BMR、TDEE 與蛋白質／碳水／脂肪克數配比`）。
- 日後若要移除 `Beta` 轉正，須先通過 5 角色黑盒假人驗貨（Persona QA）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T16:01:04.092Z
- **GitHub 儲存庫**：https://github.com/peterkuo/tdee-macro（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/tdee-macro/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs tdee-macro --sync --queue` 投遞至 `webApps` 待合批收錄。

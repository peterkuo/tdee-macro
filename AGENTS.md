# tdee-macro 專案規則

此為獨立的 GitHub Pages 靜態 Web App（Top 100 #033｜TDEE 與三大營養素算盤 `TDEE & Macro`）。先讀相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節；無法存取時讀 [完整規則快照](docs/WEBAPP-RULES.md)。用繁體中文（台灣）溝通。

- 每次施工先依共用開工流程檢查規範更新，按固定順序查 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`、`docs/RIGHTS.md` 和 Git 工作區。
- 討論拍板決策、解坑或換題時依共用庫 `docs/KNOWLEDGE.md` 自動記錄；說「`收尾`」時依標準收尾 SOP 執行。
- App 交付內容修改後執行 `node tools/prepare-preview.mjs` 編版並重建 `offline.html`，跑 `node --test tools/verify.mjs` 與無頭瀏覽器驗證。
- 首發採 GH 單線發布解耦模式：個別開發對話完成驗收、乾淨本機 `git commit`、登記 Local 清單與釋放鎖，統一由常駐窗口「GH 發布員」建倉、推送與投遞 `directory-queue`。

## 本專案特有規範與邊界

- **產品分類**：**(C) 可泛化全球工具**（不加公開清單 `data-region` 標記），支援全 18 語系 UI 與 `tools/directory-names.json`。
- **公式與隱私**：Mifflin-St Jeor（選填體脂率時自動切換 Katch-McArdle），100% 純前端零上傳，無帳號、無後端、無廣告、無外部 CDN。
- **分享歸類（R053）**：屬**帶參數計算／計畫型工具**，故主結果卡提供「分享計畫」與「複製摘要」（含可讀摘要文字與參數化 `#` 片段，不夾帶個資或紀錄）。
- **版本狀態**：目前為 `v001 · Beta`（`version.js` 保持純 `'v001'`，UI 顯示 `v001 · Beta`；待日後轉正式版前須通過 5 角色黑盒假人驗貨再移除 `Beta`）。
- **歷史與封存約束**：`app.js` 僅直接呼叫 `localStorage.getItem/setItem/removeItem`（禁止 `localStorage.clear()`），確保 `tools/history.mjs` 可安全隔離封存版本。

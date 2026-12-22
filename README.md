# 法律筆記定位尺 v0.1.1（Mac 測試版）
獨立設計，使用官方 @remnote/plugin-sdk 0.0.46；沒有外部網路請求、沒有資料寫入，也不覆寫 Custom CSS。要求 All / Read 是為了能在不同文件中讀取其階層，不要求 Native 權限。僅在開啟元件時讀取目前筆記；不掃描整個知識庫。
## 安裝
RemNote 桌面版：Settings → Plugins & Themes（外掛與主題）→ Build（建置）→ Upload Plugin → 選取完整的安裝 ZIP（不要解壓縮）。如果顯示權限頁，應為唯讀且不要求 Native。
回到一份含多個 Rem 的筆記。使用 Ctrl/Cmd+K 開啟 Omnibar，搜尋「開啟法律筆記定位尺」並執行。若右側宿主欄位很寬，關閉它，搜尋「開啟窄版浮動定位尺」測試替代模式；可按 × 關閉浮動元件。
## 操作
刻度辨識 §184、§ 1059-1、第184條、第1059條之1、編章節及 RemNote H1–H3。即使文件沒有標題，位置尺仍以所有普通段落估算分布。點任意位置跳到估算相應段落；拖曳時顯示預覽，放開後才跳轉（避免大量 API 呼叫）。方向鍵調整預覽，Enter 跳轉。↻ 重新讀取。
## 已知限制
位置依一般文字長度、階層粗略估算，非實際畫面捲動座標；亮標是最近焦點或本外掛跳轉，不是即時捲動進度。折疊段落、嵌入式 portal、圖片與縮排會造成估算差異。官方 SDK 的原位跳轉可能依宿主而異，需真機驗證。僅前 800 個非空、短文字項目另外查 H1–H3（法條及章節文字規則適用全部項目）。
右側 widget 內容 44 px（為法條號及觸控留有空間），宿主側欄寬度或浮動 widget 外框實際由 RemNote 決定。iPad 未啟用，PDF 不支援。測試於 SDK 型別與模擬資料，不等同在個人 RemNote 上實測。
## 解除安裝
Settings → Plugins & Themes → 法律筆記定位尺 → Disable/Uninstall。無需變更知識庫或還原筆記。

原始碼儲存庫：https://github.com/baebreath0107-ctrl/remnote-legal-ruler 。此版修正安裝包的 repoUrl，並將 manifest 設為 unlisted。

## 本次建置測試
- 官方 SDK parseManifest 驗證通過。
- 5 組索引邏輯測試通過。
- DOM 模擬：點擊跳轉、拖曳期間預覽且放開只跳一次、鍵盤、切換文件、關閉浮動尺通過。
- SDK index JavaScript 可在模擬瀏覽器載入；未與 RemNote 真實宿主完成握手，也未測試實際宿主渲染、跳轉、權限提示或 iPad。

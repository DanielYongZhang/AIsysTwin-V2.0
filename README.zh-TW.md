# AIsysTwin V2.0

[![English](docs/images/en.svg)](https://github.com/DanielYongZhang/AIsysTwin-V2.0#readme) [![简体中文](docs/images/zh-CN.svg)](README.zh-CN.md) [![繁體中文](docs/images/zh-TW.svg)](README.zh-TW.md)

**在 macOS 上用自然語言建立城市與工業數位孿生。** 匯入香港道路與建築輪廓，對齊 BIM，連結設備資料並發佈互動式三維儀表板。也可以從圖面、照片或文字描述開始建模。

[下載 Mac 安裝套件（Apple 晶片）](https://github.com/DanielYongZhang/AIsysTwin-V2.0/releases/download/v2.0/AIsysTwin-2.0-arm64.dmg) · [版本說明與原始碼](https://github.com/DanielYongZhang/AIsysTwin-V2.0/releases/tag/v2.0)

## V2.0 發佈影片 · 香港九龍灣數位孿生

[▶ 下載發佈影片（MP4，01:54）](https://github.com/DanielYongZhang/AIsysTwin-V2.0/releases/download/v2.0/AIsysTwin-2.0-Kowloon-Bay.mp4) · Daniel 博士 · 中文合成旁白，中英文字幕。

[![九龍灣三維場景、建築搜尋與測點儀表板](docs/images/kowloon-bay.png)](https://github.com/DanielYongZhang/AIsysTwin-V2.0/releases/download/v2.0/AIsysTwin-2.0-Kowloon-Bay.mp4)

影片展示 941 段道路和 615 棟建築，地圖資料來自 [© OpenStreetMap contributors，ODbL](https://www.openstreetmap.org/copyright)。部分樓高為估算值，交通與測點均為模擬資料。內建的維港概念範例與影片中的九龍灣專案不同。

## 安裝與快速入門

需要配備 Apple 晶片的 Mac 和 macOS 14 或更新版本。安裝套件已包含 Node.js 和 GitHub Copilot CLI。

1. 開啟 DMG，將 AIsysTwin 拖入「應用程式」。本程式未經 Apple 公證。如果系統阻擋開啟，請只在信任來源時，前往「系統設定 → 隱私權與安全性」選擇「強制打開」，也可自行建置。
2. 在右上角選擇繁體中文、簡體中文或英文。程式會記住上次的選擇。
3. 使用 AI 助理需要具備 GitHub Copilot 權限的帳號。不登入也能開啟、編輯及發佈模型。
4. 將[範例平面圖](examples/site-plan.pdf)拖到 AI 助理，輸入「請依照這張圖建立廠區模型」。

## 主要功能

- **城市建模預覽**：開啟「城市」體驗維港示意沙盤、地標定位與日夜切換。支援匯入本機的 WGS84 或 HK80 GeoJSON，透過錨點及旋轉角與 BIM 對齊。
- **Blender 細部建模**：將可編輯元素匯出為靜態 GLB，修改後匯回原位。支援基本色與頂點色，不保留貼圖和動畫。

- **開啟模型**：在本機以唯讀方式解析 NWD 與 IFC，搜尋構件及屬性，不修改原始檔。
- **從圖面建模**：用平面圖、PDF、效果圖或文字描述建立可編輯的概念模型。
- **設備與資料**：支援感測器、充電樁、閘門、地磅等 16 類設備，可使用模擬資料、HTTP 輪詢或 WebSocket。
- **監控應用**：讓 AI 建立網頁，連動選單、設備清單與三維模型，並自動檢查按鈕。
- **編輯與復原**：直接修改模型元素、設備、圖示、頁面文字和版面配置。
- **專案資料夾**：預覽圖片、PDF、Office 文件、試算表及影片，自行選取檔案，或授權 AI 尋找。
- **發佈與匯出**：匯出單一 HTML、IFC、GLB 或發佈需要登入的網站。轉換為 NWD 或 RVT 需使用 Autodesk 軟體完成最後一步。

## 自行建置

需要配備 Apple 晶片的 Mac、Xcode 命令列工具，以及透過 nodejs.org 或 nvm 安裝的 Node.js 20 或更新版本。Homebrew 版 Node.js 依賴本機程式庫，無法封裝。

```sh
git clone https://github.com/DanielYongZhang/AIsysTwin-V2.0.git
cd AIsysTwin-V2.0
npm install
npm test
npm run build
node desktop/install.mjs
```

建置完成後，DMG 會存放在 `desktop/release/`。安裝指令會將程式安裝至 `~/Applications`。

| 位置 | 用途 |
| --- | --- |
| `desktop/*.swift` | 視窗、檔案存取與發佈 |
| `desktop/*.cpp`、`*.hpp` | NWD 解析 |
| `desktop/viewer.mjs`、`overlay.mjs`、`elements.mjs` | 三維場景、設備與可編輯元素 |
| `desktop/tools.mjs`、`runner.mjs`、`agent.mjs` | AI 工具、執行與對話 |
| `desktop/studio.mjs`、`page-edit.mjs` | 應用程式沙箱與頁面編輯 |
| `desktop/ifc-*.mjs`、`export.mjs`、`handoff.mjs` | IFC 讀寫與匯出 |
| `desktop/portable/` | Windows 實驗版，功能較少，尚未驗收 |

## 隱私與限制

模型在本機解析。首次傳送前會徵求同意，使用 AI 時，提示詞、附件、查得的構件名稱與屬性、螢幕截圖和應用程式原始碼會傳送至 GitHub Copilot。AI 讀取專案資料夾內的檔案前會逐一詢問。能開啟已發佈網頁的人也能取得其中的模型幾何資料。

產生的概念模型不適用於施工、測量或碰撞檢查；不可見的部分屬於推測。NWD 僅支援已測試的 Navisworks 448 格式，大型模型採簡化顯示。NWD、RVT 轉換指令碼尚未在 Navisworks、Revit 中驗證。本工具只讀取現場資料，不發送控制指令，不能取代 DCS 或 SIS。

## 參與及授權

歡迎提交問題與合併請求。請附上軟體版本與錯誤訊息，切勿上傳機密模型或圖面。提交前請執行 `npm test`。另見[詳細使用說明（簡體中文）](desktop/README.md)。

採用 [MIT 授權](LICENSE)。詳見[第三方元件聲明](THIRD-PARTY-NOTICES.md)。GitHub Copilot CLI 有獨立的授權及帳號要求。本專案與 Autodesk、GitHub、Microsoft 無隸屬或背書關係。Navisworks、Revit、AutoCAD 為 Autodesk 的商標，GitHub Copilot 為 GitHub 的商標。
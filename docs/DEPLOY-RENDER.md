# Deploy on Render

部署 **單一 Web Service**：建置 React 前端，並由 Express 提供 `client/dist` 靜態檔與 `/api/*`。

> 正式課堂建議使用 **Starter**（或更高）方案，避免 Free 實例休眠與冷啟動。`render.yaml` 預設為 `starter`；若仍用 Free，請將 `plan` 改為 `free` 並接受 [免費限制](https://render.com/docs/free)。

## 前置

- GitHub 倉庫已推送：`https://github.com/nhto/song-yuan-er-classroom`
- Render 帳號

## 方式 A：Blueprint（推薦）

1. [Render Dashboard](https://dashboard.render.com/) → **New** → **Blueprint**
2. 連接 GitHub 倉庫 `nhto/song-yuan-er-classroom`
3. 確認讀取根目錄 `render.yaml`
4. **Apply** → 等待首次 build / deploy
5. 開啟產生的網址（如 `https://song-yuan-er-classroom.onrender.com`）

## 方式 B：手動建立 Web Service

| 欄位 | 值 |
|------|-----|
| **Environment** | Node |
| **Region** | Singapore（離港較近） |
| **Branch** | `main` |
| **Root Directory** | （留空，專案根目錄） |
| **Build Command** | `npm ci && npm run build` |
| **Start Command** | `npm start` |
| **Health Check Path** | `/api/health` |

**Environment Variables**

| Key | Value |
|-----|--------|
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `20` |
| `USE_CLOUDFLARE_AI` | **`0`**（維持 OpenRouter 生成詩／圖／潤飾；勿因贈言卡改為 `1`） |
| `USE_CLOUDFLARE_GIFT_STORE` | `0` 本機／測試記憶體；部署 `classroom-api` 後改 **`1`** 以把贈言卡寫入 D1 |
| `CLASSROOM_AI_BASE` | Worker URL（見 [DEPLOY-CLOUDFLARE.md](DEPLOY-CLOUDFLARE.md)）；贈言卡與可選 AI 共用 |
| `CLASSROOM_AI_SERVICE_TOKEN` | 與 Worker `SERVICE_TOKEN` 相同 |
| `OPENROUTER_API_KEY` | OpenRouter API key（內容生成） |

Render 會自動注入 `PORT`；無需手動設定。

## 建置說明

- `npm ci`：根目錄安裝 + `postinstall` 安裝 `client/`、`server/` 依賴
- `npm run build`：執行 `scripts/build-production.mjs`
  - **預設**使用 repo 內已提交的 `client/public/legacy/`（不從巨型 HTML 覆寫，以免蓋掉 React 整合改動）
  - 本機僅在要從原始 HTML 重抽時：`RUN_LEGACY_EXTRACT=1 npm run build`
  - 執行 `vite build` 產出 `client/dist/`（含 `legacy/` 靜態資源）

## 本機模擬正式環境

```bash
npm ci
npm run build
# Windows PowerShell:
$env:NODE_ENV="production"; $env:PORT="3001"; node server/index.js
# 瀏覽 http://localhost:3001
```

Linux / macOS / Render 上 `npm start` 即可（已設 `NODE_ENV=production`）。

## 驗證

- `GET https://<your-service>.onrender.com/api/health` → `{"ok":true,...}`
- 開啟同網域根路徑 → 課堂 UI 正常，關卡可切換

## 課前提醒（Free / 冷啟動）

- 若使用 **Free**：課前 **2～3 分鐘** 由老師先開啟網址，避免全班同時等待約 1 分鐘喚醒
- **Starter+**：服務不休眠，更適合 30 分鐘、40 人課堂

## 自訂網域（選填）

Render Dashboard → 該服務 → **Settings** → **Custom Domains** → 依指引設定 DNS。

## 疑難排解

| 現象 | 處理 |
|------|------|
| Build 失敗 `extract` 找不到 HTML | 應已改用 `build-production.mjs`；確認 `client/public/legacy` 有提交 |
| 僅 API 無頁面 | 確認 `NODE_ENV=production` 且 build 成功產生 `client/dist` |
| 靜態 404 `/legacy/...` | 確認 Vite build 後 `client/dist/legacy` 存在 |
| 課堂很慢 | 考慮升級方案或改 region；媒體多為外鏈 CDN |

## 相關檔案

| 檔案 | 用途 |
|------|------|
| `render.yaml` | Blueprint 一鍵部署 |
| `scripts/build-production.mjs` | CI/Render 建置 |
| `server/index.js` | 正式環境靜態托管 + SPA fallback |
| `.node-version` | Node 20 |
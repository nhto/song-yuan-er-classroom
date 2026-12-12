# 送元二使安西 · AI 互動闖關課堂

將單一 HTML 課堂轉為 **React（Vite）+ Node.js（Express）** 專案，保留原有 8 關互動、數字人、遊戲與贈言創作流程。

## 結構

| 目錄 | 說明 |
|------|------|
| `client/` | React 前端，載入從原 HTML 拆出的 `public/legacy/` |
| `server/` | Express API（健康檢查、可選潤色 API）與正式環境靜態托管 |
| `scripts/extract-from-html.mjs` | 從原始 `.html` 抽出 CSS、內文、JS，並把 base64 媒體寫成檔案 |

## 先決條件

- Node.js 18+
- 原始檔：`../送元二使安西_AI互動課堂_修正版.html`（或自訂路徑）

## 安裝

```bash
cd song-yuan-er-classroom
npm install
npm run extract
```

`extract` 會產生 `client/public/legacy/`（含 `classroom.css`、`body.html`、`app.js` 與 `assets/`）。

## 開發

```bash
npm run dev
```

- 前端：<http://localhost:5173>
- API：<http://localhost:3001/api/health>

## 正式建置與啟動

```bash
npm run build
set NODE_ENV=production
npm start
```

瀏覽 <http://localhost:3001>（由 Express 提供建置後的 React 與 API）。

## 部署至 Render

見 [docs/DEPLOY-RENDER.md](docs/DEPLOY-RENDER.md)（含 `render.yaml` Blueprint 與手動設定）。

## P2：OpenRouter 生成／Cloudflare 贈言卡

見 [docs/DEPLOY-CLOUDFLARE.md](docs/DEPLOY-CLOUDFLARE.md)。預設 `USE_CLOUDFLARE_AI=0`（詩／圖走 OpenRouter）；贈言卡另用 `USE_CLOUDFLARE_GIFT_STORE`（`0`＝記憶體，`1`＝D1）。測試：`npm test`。

## 自訂原始 HTML 路徑

```bash
node scripts/extract-from-html.mjs "C:\path\to\your.html"
```

## 後續可選重構

目前為 **完整行為遷移**：React 作為殼層，課堂邏輯仍在 `legacy/app.js`。若要逐關改寫成 React 元件，可從 `panel-0` … `panel-7` 依序拆分 `body.html` 與對應腳本。
# Deploy Cloudflare Worker（P2：AI 圖／詩、R2、D1）

本文件說明如何部署 **`workers/classroom-api`**，並與 Render 上的 Express 課堂主機串接。  
**即時同步（Socket.IO）仍跑在 Render**；本 Worker 只負責 AI、贈言持久化與配額。

> 本倉庫的 `wrangler.toml` 使用 **placeholder** `database_id`。請在你的 Cloudflare 帳號建立資源後再替換，切勿把真實 secrets 提交進 git。

## 前置

- Cloudflare 帳號並啟用 **Workers Paid**（課堂尖峰需要較高 Workers AI 額度）
- 本機已安裝 Node 20+ 與 npm
- 已登入：`npx wrangler login`（或 CI 使用 API Token）

## 1. 建立資源

在專案根目錄：

```bash
cd workers/classroom-api
npm install
```

### D1

```bash
npx wrangler d1 create classroom
```

將輸出的 `database_id` 寫入 `wrangler.toml` 的 `database_id = "..."`（取代 `REPLACE_WITH_D1_DATABASE_ID`）。

套用遷移（遷移檔在倉庫根目錄 `migrations/`）：

```bash
# 本機
npx wrangler d1 migrations apply classroom --local

# 正式
npx wrangler d1 migrations apply classroom --remote
```

### R2

```bash
npx wrangler r2 bucket create classroom-gift-art
```

`wrangler.toml` 已綁定 `ART_BUCKET` → `classroom-gift-art`。

可選：在 R2 設定 Lifecycle，於 24h 後刪除 `gift-art/` 前綴物件（見產品隱私需求）。

### AI Gateway（建議）

1. Dashboard → **AI** → **AI Gateway** → 建立 gateway（staging／production 可各一，或共用並用 header 區分 session）
2. （可選）`npx wrangler secret put AI_GATEWAY_ID`

Worker 預設直接使用 `env.AI` binding；Gateway 用於觀測／限流時，可再改路由至 Gateway URL（見 Cloudflare AI Gateway 文件）。

## 2. Secrets

```bash
# 與 Render 的 CLASSROOM_AI_SERVICE_TOKEN 必須相同
npx wrangler secret put SERVICE_TOKEN

# 可選
npx wrangler secret put AI_GATEWAY_ID
npx wrangler secret put FALLBACK_OPENAI_API_KEY
```

## 3. 部署 Worker

```bash
cd workers/classroom-api
npx wrangler deploy
```

記下 workers.dev 網址，例如：

`https://classroom-api.<your-subdomain>.workers.dev`

### 自訂域（選填，§10 開放問題）

Dashboard → Workers → `classroom-api` → **Triggers** → **Custom Domains**，例如 `api.your-school-domain.com`。  
靜態前端是否遷 **Workers Static Assets** 可留待 P2 末或 P3；目前建議維持 Render 托管 SPA。

公開圖 URL：若設 `ART_PUBLIC_BASE`（vars）為自訂 CDN／R2 公開域，Worker 會用該前綴；否則圖片由 `GET /art/gift-art/...` 從 R2 讀出。

## 4. 串接 Render（Express）

在 Render Web Service 環境變數新增：

| Key | 說明 |
|-----|------|
| `USE_CLOUDFLARE_AI` | `1` 啟用 Worker；`0` 回退模板詩／SVG（預設建議本機用 `0`） |
| `CLASSROOM_AI_BASE` | Worker 原点，如 `https://classroom-api.<subdomain>.workers.dev` |
| `CLASSROOM_AI_SERVICE_TOKEN` | 與 Worker `SERVICE_TOKEN` 相同 |
| `PUBLIC_URL` | （既有）課堂公開 URL，供 QR join |

`render.yaml` 已預留上述鍵的說明；Blueprint 預設仍為 `USE_CLOUDFLARE_AI=0`，避免未建 Worker 時正式環境誤開。

## 5. 本機開發

終端 A — Worker：

```bash
cd workers/classroom-api
cp .dev.vars.example .dev.vars   # 填入 SERVICE_TOKEN
npx wrangler d1 migrations apply classroom --local
npx wrangler dev
# 預設 http://127.0.0.1:8787
```

終端 B — Express + Vite：

```bash
# 專案根目錄
export USE_CLOUDFLARE_AI=1
export CLASSROOM_AI_BASE=http://127.0.0.1:8787
export CLASSROOM_AI_SERVICE_TOKEN=dev-shared-token
npm run dev
```

Vite 已將 `/api` 代理到 Express；Express 再轉發 `/api/ai/*` 與贈言 API 到 Worker。

`USE_CLOUDFLARE_AI=0` 時：AI 端點回 `503` + `fallback:true`，前端使用 `makeCustomArt()`／`genPoemLines()`；贈言一次提交改走 Express 記憶體鏡像（與 D1 規則相同，供本機 UAT）。

## 6. API 一覽（經 Express 同源代理）

| 方法 | 路徑 | 說明 |
|------|------|------|
| `POST` | `/api/ai/item-illustration` | 古風水彩插圖 → R2 URL（需學生 token） |
| `POST` | `/api/ai/quatrain` | 七言絕句四行（需學生 token） |
| `POST` | `/api/sessions/:id/gift-cards` | 一次提交（409 `already_submitted`） |
| `GET` | `/api/sessions/:id/gift-cards` | 老師看全部；學生看自己的 |

**配額（每生每 session）**：插圖 ≤2、詩 ≤3；超限 `429 quota_exceeded`。

Worker 另提供：`GET /health`、`GET /art/*`（R2）。

## 7. 驗收建議

1. `USE_CLOUDFLARE_AI=0`：關網／無 Worker 時，課堂仍可寫詩、出圖（模板／SVG），贈言可提交一次。
2. `USE_CLOUDFLARE_AI=1`：學生 `5A-12` 生成圖後，D1 `ai_generations` 有列、R2 `gift-art/...` 有物件；提交後 `gift_cards` 可查。
3. 同一學生再提交贈言 → `409`。
4. 插圖第 3 次 → `429`，前端 toast 並改用兜底圖。

## 8. 模型（可在 wrangler `[vars]` 調整）

| 用途 | 預設 Model ID |
|------|----------------|
| 插圖 | `@cf/black-forest-labs/flux-1-schnell` |
| 七言 | `@cf/zai-org/glm-4.7-flash` |

課前請用真實 `itemName`／贈言樣句在 Workers AI Playground 試 prompt，再依效果換模型。

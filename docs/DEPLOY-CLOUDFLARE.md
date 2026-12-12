# Deploy Cloudflare Worker（贈言卡 D1；可選 Workers AI）

本文件說明如何部署 **`workers/classroom-api`**，並與 Render 上的 Express 課堂主機串接。

**建議正式設定**：內容生成（詩／插圖／潤飾）走 **OpenRouter**；Cloudflare 只存 **贈言卡（D1）**。  
即時同步（Socket.IO）仍跑在 Render。

> R2 **不是**贈言卡部署的前置條件。本帳號未啟用 R2；`wrangler.toml` 已移除 R2 binding。插圖 URL（OpenRouter 或 Express 本機檔）寫在 `gift_cards.art_url` 即可。

## 前置

- Cloudflare 帳號（D1 可用即可；Workers AI／R2 非贈言卡必要）
- 本機已安裝 Node 20+ 與 npm
- 已登入：`npx wrangler login`（或 CI 使用 API Token）

## 1. D1

倉庫已綁定既有資料庫：

| 項目 | 值 |
|------|-----|
| `database_name` | `classroom` |
| `database_id` | `197955a1-148f-417b-ac3d-6ca90702b5f5` |

遷移檔在倉庫根目錄 `migrations/`（含 `gift_cards`、`ai_generations`、`responses`）。若尚未套用：

```bash
cd workers/classroom-api
npm install
npx wrangler d1 migrations apply classroom --remote
```

本機：

```bash
npx wrangler d1 migrations apply classroom --local
```

## 2. Secrets

```bash
# 與 Render 的 CLASSROOM_AI_SERVICE_TOKEN 必須相同
npx wrangler secret put SERVICE_TOKEN
```

可選（僅在啟用 Workers AI 時有用）：`AI_GATEWAY_ID`、`FALLBACK_OPENAI_API_KEY`。

## 3. 部署 Worker（無 R2）

```bash
cd workers/classroom-api
npx wrangler deploy
```

此設定只需要 **D1 + SERVICE_TOKEN**（加上可選的 AI binding）。**不需要**建立 R2 bucket。

記下 workers.dev 網址，例如：

`https://classroom-api.<your-subdomain>.workers.dev`

### 自訂域（選填）

Dashboard → Workers → `classroom-api` → **Triggers** → **Custom Domains**。

## 4. 串接 Render（Express）

在 Render Web Service 環境變數設定：

| Key | 建議值 | 說明 |
|-----|--------|------|
| `USE_CLOUDFLARE_AI` | **`0`** | 保持關閉 → 詩／插圖／潤飾繼續走 OpenRouter，**不會**改走 Workers AI |
| `USE_CLOUDFLARE_GIFT_STORE` | **`1`** | 開啟後，贈言卡 list／submit／delete／print／report 計數改走 D1 |
| `CLASSROOM_AI_BASE` | Worker 原点 | 如 `https://classroom-api.<subdomain>.workers.dev`（無結尾 `/`） |
| `CLASSROOM_AI_SERVICE_TOKEN` | 與 Worker `SERVICE_TOKEN` 相同 | 服務間驗證 |
| `OPENROUTER_API_KEY` | （既有） | 內容生成 |
| `PUBLIC_URL` | （既有） | 課堂公開 URL／QR |

**重點**：只設 `USE_CLOUDFLARE_GIFT_STORE=1` + base + token **不會**開啟 Cloudflare AI。`USE_CLOUDFLARE_AI` 必須另外設為 `1` 才會把 `/api/ai/*` 代理到 Worker。

`USE_CLOUDFLARE_GIFT_STORE=0`（或未設 base／token）時，贈言卡走 Express **記憶體**鏡像（重啟後消失；本機與測試用）。

## 5. 本機開發

終端 A — Worker（贈言卡）：

```bash
cd workers/classroom-api
cp .dev.vars.example .dev.vars   # 填入 SERVICE_TOKEN
npx wrangler d1 migrations apply classroom --local
npx wrangler dev
# 預設 http://127.0.0.1:8787
```

終端 B — Express + Vite（OpenRouter 生成 + D1 贈言）：

```bash
# 專案根目錄
export USE_CLOUDFLARE_AI=0
export USE_CLOUDFLARE_GIFT_STORE=1
export CLASSROOM_AI_BASE=http://127.0.0.1:8787
export CLASSROOM_AI_SERVICE_TOKEN=dev-shared-token
export OPENROUTER_API_KEY=sk-or-...
npm run dev
```

## 6. API 一覽（經 Express 同源代理）

| 方法 | 路徑 | 預設後端 |
|------|------|----------|
| `POST` | `/api/ai/item-illustration` | OpenRouter（`USE_CLOUDFLARE_AI=0`） |
| `POST` | `/api/ai/quatrain` | OpenRouter |
| `POST` | `/api/polish` | OpenRouter／本機啟發式（從不經 Worker） |
| `POST` | `/api/sessions/:id/gift-cards` | D1（`USE_CLOUDFLARE_GIFT_STORE=1`）或記憶體 |
| `GET` | `/api/sessions/:id/gift-cards` | 同上 |
| `DELETE` | `/api/sessions/:id/gift-cards` | 同上（老師） |
| `POST` | `/api/sessions/:id/gift-cards/pdf` | Express 組 HTML；卡片來源同上 |
| `GET` | `/api/sessions/:id/report` | `giftCardCount` 來源同上 |

**配額（每生每 session）**：插圖 ≤2、詩 ≤3；OpenRouter 路徑用本機計數；Workers AI 路徑用 D1 `ai_generations`。

## 7. 驗收建議

1. `USE_CLOUDFLARE_AI=0` + `USE_CLOUDFLARE_GIFT_STORE=0`：OpenRouter／模板兜底；贈言在記憶體，可一次提交。
2. `USE_CLOUDFLARE_AI=0` + `USE_CLOUDFLARE_GIFT_STORE=1`：生成仍走 OpenRouter；提交後 D1 `gift_cards` 有列；Render 重啟後卡片仍在。
3. 同一學生再提交 → `409 already_submitted`。
4. 老師刪除後學生可再提交；report 的 `giftCardCount` 正確。

## 8. 可選：Workers AI（通常不需開）

僅當要改用 Cloudflare 生成圖／詩時設 `USE_CLOUDFLARE_AI=1`。  
無 R2 時，Worker 插圖會回傳 `data:image/jpeg;base64,...`（不寫物件儲存）。正式課堂請維持 OpenRouter。

| 用途 | 預設 Model ID（`wrangler.toml` `[vars]`） |
|------|-------------------------------------------|
| 插圖 | `@cf/black-forest-labs/flux-1-schnell` |
| 七言 | `@cf/zai-org/glm-4.7-flash` |

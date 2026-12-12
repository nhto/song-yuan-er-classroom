# 課堂協作與 AI 增強 — 開發規劃

> **目標**：在現有「送元二使安西 · AI 互動課堂」之上，建設 **Nearpod 式** 師生同步課堂——學生掃碼入班、老師主控進度、指定互動由學生作答並即時彙總，贈言關接入真實 AI 生成與批量列印。

**現況基線**（`main` 分支）：

- 前端：React 殼層 + `legacy/app.js`（單機狀態、無帳號、無即時通訊）
- 共享牆／答題／贈言卡：僅本機瀏覽器，彼此不可見
- 贈言：物品圖為 `makeCustomArt()` 手繪兜底 SVG；七言絕句為 `genPoemLines()` 模板拼接
- 後端：Express 靜態托管 + 簡易 `/api/polish`（規則潤色，非 LLM）
- 部署：**P0** 可跑於本機或 [Render](DEPLOY-RENDER.md)；**P2 起 AI 與贈言持久化** 以 **Cloudflare Workers Paid** 為主（見 §6.4）

---

## 1. 產品角色與使用流程

### 1.1 角色

| 角色 | 裝置 | 能力 |
|------|------|------|
| **老師** | 電腦／大屏 | 建立課堂、顯示 QR、**唯一**可切關卡、播數字人、解鎖互動、看即時答題面板、批量管理贈言卡、下載 PDF |
| **學生** | iPad／平板 | 掃 QR → 輸入 **班別 + 學號** 入班；畫面跟隨老師關卡；僅在允許的互動區操作；顯示時帶 **學號** 標識 |

### 1.2 入班流程（類 Nearpod）

```mermaid
sequenceDiagram
  participant T as 老師端
  participant S as Server
  participant St as 學生 iPad

  T->>S: POST /api/sessions 建立課堂
  S-->>T: sessionId, joinUrl, qrPayload
  T->>T: 大螢幕顯示 QR + 課堂碼
  St->>S: GET /join/:sessionId
  St->>S: POST /api/sessions/:id/join { class, studentNo }
  S-->>St: studentToken, 初始 sync 狀態
  St->>S: WebSocket 連線 (studentToken)
  T->>S: WebSocket 連線 (teacherToken)
  S-->>St: SYNC_STATE (panel, locks, ...)
  T->>S: TEACHER_SET_PANEL(3)
  S-->>St: SYNC_STATE panel=3
```

**建議欄位**：

- **班別** `classLabel`：如 `4A`（字串，老師後台可選預設班別清單）
- **學號** `studentNo`：如 `12`（同一 session 內 `(classLabel, studentNo)` 唯一）
- 顯示名稱：`4A-12` 或 `學號 12`（所有提交、共享牆、老師監控列表一致）

### 1.3 學生互動白名單（其餘按鈕禁用）

學生端 **禁止** 操作以下類別（由伺服器 `studentLocks` + 前端 `pointer-events: none` 雙重防護）：

- 頂部關卡 Tab、`重置課堂`
- 數字人播放／重播、全詩範讀、結構圖展開、教師專用說明按鈕等
- 贈言關：除「允許提交區」外的一切（含重新生成、覆蓋提交）

**允許學生操作的互動**（需在對應關卡且老師已「開放作答」時）：

| 關卡 | 互動 ID | 現有 UI 錨點 | 上報事件 |
|------|---------|--------------|----------|
| panel-0 | 想一想 | `#askInput`, `#btnAsk` | `INTERACTION_ASK` |
| panel-3 | 字詞答題 | `#quizOpts`, `#wordList` 等 | `INTERACTION_QUIZ`, `INTERACTION_WORD_VIEW` |
| panel-4 | 看圖配詩 | 配對拖曳／選項 | `INTERACTION_MATCH` |
| panel-6 | 贈言創作 | 表單 + **一次**提交 | `INTERACTION_GIFT_CARD_SUBMIT` |

老師端可對每一類互動執行：**鎖定 / 開放 / 截止**，截止後學生端變唯讀。

---

## 2. 師生畫面同步

### 2.1 同步維度

| 狀態鍵 | 說明 | 權威來源 |
|--------|------|----------|
| `panel` | 0–7 當前關卡 | 僅老師可改 |
| `visited` | 已走過關卡（可選，用於進度條） | 老師 |
| `interactionGates` | 各關互動是否開放 | 老師 |
| `teacherUi` | 老師本地展開的子步（如 `imgStep`, `mapOpen`） | 老師（選配：部分僅老師本地） |
| `score` | 積分 | 建議改為 **伺服器按學生累計**；大屏可顯示班級總星或關閉 |

**原則**：學生 React 殼層訂閱 `sessionState.panel`，**不渲染**可點擊的導航；`legacy/app.js` 改為呼叫 `goPanel(i)` 僅在收到同步事件時執行（學生端攔截 tab 點擊）。

### 2.2 技術選型

| 方案 | 優點 | 建議 |
|------|------|------|
| **Socket.IO** on Node | 房間、重連、與 Express 同進程 | **首選 MVP** |
| SSE + REST | 實作簡單 | 僅適合單向推送；學生上行仍要 POST |
| WebRTC | 低延遲 | 課堂狀態不需點對點，過度設計 |

**房間命名**：`session:{sessionId}`  
**事件命名建議**（JSON payload）：

```ts
// 服務端 → 客戶端
'SYNC_FULL' | 'SYNC_PATCH'
'RESPONSE_NEW'        // 老師端：新學生作答
'GIFT_CARD_UPDATED'   // 老師端：贈言卡列表變更

// 客戶端 → 服務端
'TEACHER_PATCH_STATE'
'STUDENT_SUBMIT_RESPONSE'
```

### 2.3 前端拆分

```
client/src/
  modes/
    TeacherApp.tsx      # 完整現有 ClassroomApp + 監控側欄
    StudentApp.tsx      # 同關卡渲染 + InteractionLayer + 全局禁用層
  session/
    useSessionSocket.ts
    sessionStore.ts
  teacher/
    LiveDashboard.tsx   # 即時答題表格／卡片
    GiftCardManager.tsx # 批量刪除、PDF
  pages/
    JoinPage.tsx        # 班別、學號表單
    ScanLanding.tsx     # QR 落地 /session/:id/join
```

入班後依 `role` 載入不同根元件；**共享** `panels/Panel0–7`，差異在包裹層與事件代理。

---

## 3. 老師即時監控（Live Dashboard）

### 3.1 資料模型 `StudentResponse`

```ts
interface StudentResponse {
  id: string;
  sessionId: string;
  classLabel: string;
  studentNo: string;
  displayId: string;      // "4A-12"
  panel: number;
  type: 'ask' | 'quiz' | 'match' | 'gift_card';
  payload: Record<string, unknown>;
  scoreDelta?: number;
  createdAt: string;
}
```

### 3.2 各類型 payload 範例

- **ask**：`{ moodText: "不捨" }`
- **quiz**：`{ questionIndex, choiceIndex, correct: boolean }`
- **match**：`{ matchedPairs: [...], complete: boolean }`
- **gift_card**：`{ to, from, message, itemKey, itemCustomName, poemLines[], artUrl }`

### 3.3 老師 UI

- **即時列表**：按關卡篩選；欄位至少 **學號、班別、時間、摘要**
- **想一想 / 答題**：類似 Nearpod「問題列表」，可展開看全文
- **看圖配詩**：完成率、錯題統計（可第二期）
- **贈言卡**：網格預覽 + 勾選批量刪除（見 §5）

推送策略：每次 `STUDENT_SUBMIT_RESPONSE` 後廣播給老師連線；可選持久化到 DB 供課後導出。

---

## 4. AI 能力（贈言關 panel-6）

現有 `makeCustomArt` / `genPoemLines` **保留為離線兜底**（API 失敗、演示模式）。

### 4.1 物品圖：古風水彩繪本

**觸發**：學生選定預設信物或輸入自訂名稱並確認後（老師已開放、且尚未提交最終卡前可重試 **1 次**，見 §5.3）。

| 項目 | 說明 |
|------|------|
| API | `POST /api/ai/item-illustration` |
| 輸入 | `{ sessionId, studentId, itemName, style: "guofeng_watercolor_picturebook" }` |
| 輸出 | `{ imageUrl }` 存 **Cloudflare R2**（公開或簽名 URL，TTL 可設） |
| Prompt 要點 | 古風水彩、繪本插畫、留白、淡雅、單一物品居中、無文字無水印 |

**P2 實作（Workers Paid，建議）**：

| 層 | 產品 | 用途 |
|----|------|------|
| 推理 | **Workers AI** | 圖像模型（依 [模型目錄](https://developers.cloudflare.com/workers-ai/models/) 選 SDXL／Flux 等；課前用真實 `itemName` 試 prompt） |
| 觀測／限流 | **AI Gateway** | 按 session／學生配額、日誌、失敗重試；可選快取相同 `itemName` 的示範圖 |
| 存儲 | **R2** | `gift-art/{sessionId}/{studentId}/{version}.webp` |
| 編排 | **Worker** | `POST /api/ai/item-illustration`：驗 token → 扣配額 → Workers AI → 寫 R2 → 回 URL |

**兜底與擴展**（抽象 `ImageProvider`）：

- 預設：**Workers AI**（無額外 API Key 外露）
- 若古風效果不足：**AI Gateway** 轉發 OpenAI `gpt-image-1`／Replicate（僅 Worker 持有 secret）
- 離線：保留 `makeCustomArt()` SVG

**安全**：僅 Worker／Render 後端持有密鑰；**D1** 記錄每生生成次數；贈言與物品名敏感詞過濾（Worker 內）。

**香港／台灣課堂**：邊緣 Worker + R2 通常延遲優於單區 Render；**生成仍可能 3–15s**，UI 需 loading／超時回兜底（非同步可選 **Queues**，P2 可先同步等待）。

### 4.2 七言絕句生成

**觸發**：學生填寫贈言文字 + 已選物品後，點「生成」（或與提交合併為一步，產品需定稿）。

| 項目 | 說明 |
|------|------|
| API | `POST /api/ai/quatrain` |
| 輸入 | `{ message, itemName, toName?, reference: "送元二使安西" }` |
| 輸出 | `{ lines: [string, string, string, string], rhymeNote?, keywords[] }` |

**約束（寫入 system prompt + 後處理）**：

1. 七言絕句四行，每行 7 個漢字（標點另計或禁止）
2. 用字淺白，小學四年級可讀
3. 結構仿《送元二使安西》：**前兩句景／事，後兩句情／囑**
4. 押韻：建議 **偶句末字同韻**（客觀檢查可用韻書 API 或 LLM self-check 第二遍）
5. 禁止生硬堆砌：要求與 `message`、`itemName`  semantic 對齊
6. 仍允許學生在 UI **逐句修改**（現有 `poemSheet` 邏輯）

**流程**：

```text
學生輸入 → Worker 呼叫 Workers AI（LLM）→ 後處理（字數／韻／敏感詞）→ 回傳 → 前端 renderPoem
         ↘ 失敗 / 超時 → genPoemLines() 兜底 + toast 提示
```

**P2 LLM 選型**：優先 **Workers AI** 中文能力較強的文本模型（實作前用四句七言樣本驗收）；structured JSON（四行 `lines[]`）可搭配 tool／JSON mode（依模型支援而定）。**AI Gateway** 統一記錄 token／延遲。

### 4.3 環境與綁定（Cloudflare）

**Worker `wrangler.toml` bindings（建議）**：

```toml
# 範例結構，實際名稱以專案為準
[[d1_databases]]
binding = "DB"
database_name = "classroom"

[[r2_buckets]]
binding = "ART_BUCKET"
bucket_name = "classroom-gift-art"

[ai]
binding = "AI"
```

**Secrets（Dashboard／`wrangler secret`）**：

- `AI_GATEWAY_ID`（可選）
- `FALLBACK_OPENAI_API_KEY`（僅當 Gateway 轉發外部圖／文時）

**Render／本機 Express（P0–P1 同步服務）** 新增：

```env
# 將 AI 與贈言寫入轉發至 Worker（同源或後端代理均可）
CLASSROOM_AI_BASE=https://classroom-api.<你的子域>.workers.dev
CLASSROOM_AI_SERVICE_TOKEN=   # Worker 驗證 Render→CF 的共享密鑰
```

本地開發：`wrangler dev` + Vite 把 `/api/ai/*` proxy 到 Worker。

---

## 5. 贈言卡：一次提交、批量刪除、PDF

### 5.1 業務規則

- 每位學生在每個 `sessionId` 下 **僅能提交 1 張** 最終贈言卡
- 提交前：可修改文字、換信物（次數可限：圖片生成每生 **2 次**）
- 提交後：學生端表單 **鎖定**；老師可刪除該生記錄後允許重交（可選「退回重做」）

### 5.2 資料模型 `GiftCardSubmission`

```ts
interface GiftCardSubmission {
  id: string;
  sessionId: string;
  studentId: string;
  displayId: string;
  toName: string;
  fromName: string;
  message: string;
  itemName: string;
  artUrl: string;
  poemLines: string[];
  htmlSnapshot?: string;  // 列印用
  submittedAt: string;
}
```

### 5.3 老師功能

| 功能 | API | 說明 |
|------|-----|------|
| 列表 | `GET /api/sessions/:id/gift-cards` | 含縮圖、學號 |
| 批量刪除 | `DELETE /api/sessions/:id/gift-cards` `{ ids: [] }` | 軟刪除 + 通知學生端 |
| PDF | `POST /api/sessions/:id/gift-cards/pdf` | **一頁 4 張** A4 |

**PDF 實作建議（依 §6.4 分階段）**：

| 方案 | 適用 | 備註 |
|------|------|------|
| **Browser Rendering**（Worker） | P3 首選（已 Workers Paid） | 渲染 `buildCardHtml`；注意並發與單次頁數上限 |
| **@react-pdf/renderer**（Worker 可跑） | 版面固定、無重依賴 Chromium 時 | 與現有 HTML 卡需對齊樣式 |
| **Render 上 Playwright** | 過渡期 | 僅 PDF 留在 Node，AI／資料已在 CF |

- CSS `@page { size: A4 }` + 2×2 grid

### 5.4 共享牆與學號顯示

- 學生「想一想」投屏、贈言卡上牆：內容前綴 **`[4A-12]`** 或角標學號
- 老師共享牆改為 **伺服器聚合** `GET /api/sessions/:id/wall`

---

## 6. 後端架構演進

### 6.1 目錄建議

```
server/
  index.js              # HTTP + Socket.IO attach
  routes/
    sessions.js
    ai.js
    giftCards.js
  ws/
    sessionHub.js
  services/
    aiImage.js
    aiPoem.js
    pdfExport.js
  db/
    client.js             # SQLite MVP → Postgres 可選
  models/
```

### 6.2 持久化 MVP

**P1 前（僅 Render／記憶體）**：延續現有 in-memory session（P0）。

**P2 起（Cloudflare D1）**——與 AI／贈言強相關的表優先落 D1：

| 表 | 用途 |
|----|------|
| `gift_cards` | §5.2 一次提交、軟刪除、`artUrl` 指向 R2 |
| `ai_generations` | `session_id, student_id, kind, count, created_at`（配額） |
| `responses` | P1 互動上報（可與 P2 同遷移） |

`sessions` / `students` **可暫留 Render 記憶體**（P0 Socket.IO），P4 再評估 **Durable Objects** 單課堂單 DO（協調 40 連線 + 狀態）或整站遷 Worker。

**本機／過渡**：Express 仍可用 SQLite mirror 做整合測試；**生產以 D1 為準**。

### 6.4 部署架構：Render × Cloudflare（Workers Paid）

**原則**：**即時課堂（WebSocket）** 與 **重計算（AI、檔案、SQL）** 分層，避免把 40 平板長連線硬塞進無狀態 Worker。

```mermaid
flowchart LR
  subgraph clients [瀏覽器 / iPad]
    T[老師]
    S[學生]
  end
  subgraph render [Render Web Service]
    API[Express + Socket.IO]
    SPA[client/dist 靜態]
  end
  subgraph cf [Cloudflare]
    W[Worker API]
    D1[(D1)]
    R2[(R2)]
    WAI[Workers AI]
    GW[AI Gateway]
  end
  T --> API
  S --> API
  API -->|HTTP 轉發 AI／gift-cards| W
  W --> D1
  W --> R2
  W --> GW
  GW --> WAI
```

| 元件 | P0–P1 | P2 | P3+ |
|------|-------|-----|-----|
| 前端靜態 | Render 或 Vite | **Workers Static Assets** 或維持 Render CDN 前加 Cloudflare 代理 | 同左 |
| `panel` 同步 | Render Socket.IO | 同左 | 可選 DO 遷移 |
| AI 圖／詩 | — | **Worker + Workers AI + R2 + D1** | 同左 |
| 贈言 CRUD | — | **D1**（Express 代理或直連 Worker） | 同左 |
| PDF | — | — | **Browser Rendering** 或 React-PDF Worker |

**Workers Paid 帶來的實質收益（對 P2）**：

- 較高 **Workers AI** 額度與較寬 CPU／請求限制，適合 40 生錯峰點「生成圖／詩」
- **R2** 無出站費存縮圖；課後可 **Lifecycle** 清理 24h 後物件
- **AI Gateway** 便於課堂前壓測與課中監控「誰觸發了幾次生成」

**建議倉庫布局（P2 開工時新增）**：

```text
workers/
  classroom-api/     # AI、gift-cards、health
  wrangler.toml
migrations/
  0001_gift_cards.sql
```

Render `render.yaml` **保留**為課堂主機；新增環境變數指向 Worker URL（見 §4.3）。

### 6.3 與現有 `legacy/app.js` 整合策略

| 階段 | 做法 |
|------|------|
| **Phase A** | 在外層 React 攔截學生事件；legacy 仍跑，但提交改走 API |
| **Phase B** | 抽出 `goPanel` / `pushWall` / `addScore` 為 `classroomBridge.ts` |
| **Phase C** | 關鍵關卡邏輯遷入 React hooks，legacy 僅留數字人／音訊 |

避免一次性重寫 2500+ 行 `app.js`。

---

## 7. 實施階段（建議順序）

| 階段 | 交付 | 預估 |
|------|------|------|
| **P0** | Session 建立、QR、班別學號入班、WebSocket 同步 `panel` | 1–2 週 · **已實作**（見 `server/session*`、`client/src/pages/*`、`SyncedClassroom`） |
| **P1** | 學生按鈕鎖定 + 四類互動上報 + 老師 Live Dashboard | 1–2 週 · **已實作**（`interactionGates`、`student:submit`、`LiveDashboard`） |
| **P2** | **Cloudflare**：Workers AI 古風圖 + 七言詩、R2、D1 一次提交與配額；Express **代理** `/api/ai/*`、贈言 API | **2–3 週**（含模型試 prompt、D1 遷移、雙端 UAT） |
| **P3** | 贈言批量刪除 + **PDF 4-up**（Browser Rendering 或 React-PDF on Worker） | 1–2 週 |
| **P4** | 積分 D1 化、課後報表、**40 平板壓測**（Render 同步 + CF AI 尖峰） | 1 週 |

#### P2 細項（Workers Paid）

1. **基礎設施**：建立 D1、`classroom-gift-art` R2、Worker `classroom-api`、AI Gateway（staging／production 各一或共用 + 標頭區分 session）。
   - [x] 倉庫已加 `workers/classroom-api`（`wrangler.toml` bindings／placeholders）、根目錄 `migrations/0001_gift_cards.sql`
   - [ ] 需帳號擁有者在 Cloudflare 實際 `d1 create`／`r2 bucket create`、填入 `database_id`、設定 secrets 並 deploy（見 `docs/DEPLOY-CLOUDFLARE.md`）
2. **API**：`POST /api/ai/item-illustration`、`POST /api/ai/quatrain`、`POST /api/sessions/:id/gift-cards`（唯一約束）、`GET` 列表；驗證 **studentToken**（由 Render 簽發 JWT 或轉發時帶 service token + 學生 id）。
   - [x] Worker 路由 + Express 代理（`server/routes/ai.js`、`giftCards.js`）；Render 驗 student/teacher token 後以 `SERVICE_TOKEN` 轉發
   - [x] Feature flag：`USE_CLOUDFLARE_AI=0` 時 AI 回 `fallback`；贈言一次提交改走本機記憶體鏡像
3. **配額**：每生每 session 圖 ≤2 次、詩生成 ≤3 次；寫入 `ai_generations`；超限 429 + 前端兜底。
   - [x] Worker D1 + 本機 mirror；前端 429／失敗時改 `makeCustomArt`／`genPoemLines`
4. **前端**：`app.js` 改呼叫新 API（經同源 Express 代理，避免 CORS）；保留 `makeCustomArt`／`genPoemLines`。
   - [x] 插圖／七言／一次提交；提交後鎖定表單
5. **驗收**：關網僅 Worker 不可用時課堂可繼續（兜底）；正常網下 5A-12 提交後 DB 可查、R2 有圖。
   - [x] 本機／`USE_CLOUDFLARE_AI=0` 兜底與一次提交：`npm test`（server）
   - [ ] 正式 D1／R2／Workers AI 需部署後 UAT
6. **文檔**：補 `docs/DEPLOY-CLOUDFLARE.md`（wrangler、bindings、自訂域）。
   - [x] 已新增

每階段應可獨立驗收、可回滾（P2 可 feature flag：`USE_CLOUDFLARE_AI=0` 回退模板詩／SVG）。

---

## 8. 非功能需求

| 項目 | 目標 |
|------|------|
| 同時在線 | 1 老師 + 40 學生（一生一平板） |
| 同步延遲 | 關卡切換 P95 &lt; 500ms（校內網） |
| 可用性 | AI 不可用時兜底圖/模板詩，課堂可繼續 |
| AI 成本 | Workers Paid + AI Gateway 監控；每課 session 配額硬上限（見 P2 配額） |
| 隱私 | 學號僅班內可見；session 過期自動清理（如 24h）；R2 物件同期刪除 |
| 審核 | 贈言與想一想文字敏感詞過濾（Worker） |

---

## 9. 驗收清單（UAT）

- [x] 學生掃 QR 後必須輸入班別、學號才能進入；重複學號提示（P0：`/join/:sessionId`，409 `duplicate_student`）
- [x] 學生畫面隨老師切關卡，無法自行跳關、無法重置（P0：`sync:state` + 學生鎖 `data-tab` / 隱藏重置）
- [x] 學生僅能在開放時完成：想一想、字詞答題、看圖配詩、贈言提交（P1：老師勾選互動開放 + 學生區 `data-student-interaction`）
- [x] 老師即時看到每筆作答的 **學號**（P1：`response:new` + 右側 Live Dashboard）
- [ ] 自訂物品生成 **古風水彩** 圖；贈言生成 **四句七言** 且可編輯（P2 程式路徑已接；真實 Workers AI／R2 待帳號部署後勾）
- [x] 每位學生贈言 **僅提交一次**；提交後不可再改（P2：D1／本機 mirror + 前端鎖定；老師刪除重交屬 P3）
- [ ] 老師可 **批量刪除** 贈言卡並 **下載 PDF**（一頁 4 張）（P3）

---

## 10. 開放問題（實作前需產品確認）

1. **班別** 由學生自由輸入還是老師預設下拉？
2. **積分** 是否仍顯示在學生 iPad，或僅老師端／完全不顯示？
3. **看圖配詩** 是否必須即時同步「每步配對」，還是僅提交最終結果？
4. ~~**AI 供應商**~~ → **已定**：Cloudflare **Workers Paid**（主）+ Workers AI；外部 API 僅作 Gateway 兜底。仍需確認：**單節課預算上限**（例如 40×2 張圖）是否足夠 Workers AI 額度。
5. **PDF** 需否含校徽、日期、班別頁眉？
6. **自訂域**：Worker API 是否用 `api.` 子域、靜態是否遷 **Workers Static Assets**（P2 末或 P3）？

---

## 11. 相關檔案索引（現有程式）

| 功能 | 檔案 |
|------|------|
| 關卡切換 | `client/public/legacy/app.js` → `goPanel` |
| 想一想 / 共享牆 | `pushWall`, `#btnAsk` |
| 字詞答題 | `QUIZ`, `renderQuiz` |
| 贈言卡 HTML | `buildCardHtml`, `#btnCardMake` |
| 模板詩 / 兜底圖 | `genPoemLines`, `makeCustomArt` |
| React 關卡 | `client/src/panels/Panel0–7.tsx` |
| 殼層 | `client/src/classroom/ClassroomApp.tsx` |
| Worker AI／贈言 | `workers/classroom-api/` |
| Express 代理 | `server/routes/ai.js`, `server/routes/giftCards.js` |
| D1 遷移 | `migrations/0001_gift_cards.sql` |
| CF 部署 | `docs/DEPLOY-CLOUDFLARE.md` |

---

**文件版本**：2026-12-12（P2 程式落地：Worker + Express 代理 + 兜底；部署見 `docs/DEPLOY-CLOUDFLARE.md`）  
**維護**：隨 Phase 完成更新 API 章節與 OpenAPI（可後補 `docs/openapi.yaml`）。
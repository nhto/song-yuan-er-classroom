# 課堂協作與 AI 增強 — 開發規劃

> **目標**：在現有「送元二使安西 · AI 互動課堂」之上，建設 **Nearpod 式** 師生同步課堂——學生掃碼入班、老師主控進度、指定互動由學生作答並即時彙總，贈言關接入真實 AI 生成與批量列印。

**現況基線**（`main` 分支）：

- 前端：React 殼層 + `legacy/app.js`（單機狀態、無帳號、無即時通訊）
- 共享牆／答題／贈言卡：僅本機瀏覽器，彼此不可見
- 贈言：物品圖為 `makeCustomArt()` 手繪兜底 SVG；七言絕句為 `genPoemLines()` 模板拼接
- 後端：Express 靜態托管 + 簡易 `/api/polish`（規則潤色，非 LLM）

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
| 輸出 | `{ imageUrl }` 存物件存儲（S3 / R2 / 本地 `uploads/`） |
| Prompt 要點 | 古風水彩、繪本插畫、留白、淡雅、單一物品居中、無文字無水印 |

**實作選項**（擇一或抽象 `ImageProvider`）：

- OpenAI `gpt-image-1` / DALL·E
- 國內多模態（若部署在內地）
- Replicate SDXL + LoRA 古風

**安全**：API Key 僅伺服器；速率限制 per session / per student；內容審核（敏感詞）。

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
學生輸入 → LLM 起草 → 伺服器校驗字數/韻 → 回傳 → 前端 renderPoem
         ↘ 失敗 → genPoemLines() 兜底 + toast 提示
```

### 4.3 環境變數

```env
AI_IMAGE_PROVIDER=
AI_IMAGE_API_KEY=
AI_LLM_PROVIDER=
AI_LLM_API_KEY=
AI_LLM_MODEL=
UPLOAD_DIR=./data/uploads
```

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

**PDF 實作建議**：

- 伺服器 **Puppeteer / Playwright** 渲染與預覽相同的 `buildCardHtml` 模板
- CSS `@page { size: A4 }` + 2×2 grid
- 或 `@react-pdf/renderer` 重畫版面（工作量大但可控）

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

**SQLite** 表：

- `sessions` (id, teacher_pin, created_at, state_json)
- `students` (id, session_id, class_label, student_no, token_hash)
- `responses` (...)
- `gift_cards` (...)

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
| **P0** | Session 建立、QR、班別學號入班、WebSocket 同步 `panel` | 1–2 週 |
| **P1** | 學生按鈕鎖定 + 四類互動上報 + 老師 Live Dashboard | 1–2 週 |
| **P2** | 贈言 AI 圖 + AI 詩、一次提交、伺服器存儲 | 2 週 |
| **P3** | 贈言批量刪除 + PDF 4-up | 1 週 |
| **P4** | 積分伺服器化、課後報表、壓測 40 平板 | 1 週 |

每階段應可獨立驗收、可回滾。

---

## 8. 非功能需求

| 項目 | 目標 |
|------|------|
| 同時在線 | 1 老師 + 40 學生（一生一平板） |
| 同步延遲 | 關卡切換 P95 &lt; 500ms（校內網） |
| 可用性 | AI 不可用時兜底圖/模板詩，課堂可繼續 |
| 隱私 | 學號僅班內可見；session 過期自動清理（如 24h） |
| 審核 | 贈言與想一想文字敏感詞過濾（伺服器） |

---

## 9. 驗收清單（UAT）

- [ ] 學生掃 QR 後必須輸入班別、學號才能進入；重複學號提示
- [ ] 學生畫面隨老師切關卡，無法自行跳關、無法重置
- [ ] 學生僅能在開放時完成：想一想、字詞答題、看圖配詩、贈言提交
- [ ] 老師即時看到每筆作答的 **學號**
- [ ] 自訂物品生成 **古風水彩** 圖；贈言生成 **四句七言** 且可編輯
- [ ] 每位學生贈言 **僅提交一次**；提交後不可再改（除非老師刪除記錄）
- [ ] 老師可 **批量刪除** 贈言卡並 **下載 PDF**（一頁 4 張）

---

## 10. 開放問題（實作前需產品確認）

1. **班別** 由學生自由輸入還是老師預設下拉？
2. **積分** 是否仍顯示在學生 iPad，或僅老師端／完全不顯示？
3. **看圖配詩** 是否必須即時同步「每步配對」，還是僅提交最終結果？
4. **AI 供應商** 與部署區域（香港／內地）及預算上限？
5. **PDF** 需否含校徽、日期、班別頁眉？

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

---

**文件版本**：2026-12-11  
**維護**：隨 Phase 完成更新 API 章節與 OpenAPI（可後補 `docs/openapi.yaml`）。
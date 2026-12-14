import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import compression from 'compression';
import sessionsRouter from './routes/sessions.js';
import aiRouter from './routes/ai.js';
import adminRouter from './routes/admin.js';
import { attachSessionHub } from './sessionHub.js';
import {
  cloudflareGiftStoreEnabled,
  cloudflareProxyEnabled,
  openRouterIllustrationEnabled,
  openRouterImageModel,
  openRouterQuatrainEnabled,
  openRouterTextModel,
  openRouterHttpReferer,
  useCloudflareAi,
  useCloudflareGiftStore,
} from './services/config.js';
import { polishFarewellViaOpenRouter } from './services/polishService.js';
import { aiArtStorageDir } from './services/aiArtPersist.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

function loadDotEnv() {
  const envPath = path.join(root, '.env');
  if (!fs.existsSync(envPath)) return;
  const text = fs.readFileSync(envPath, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadDotEnv();
const clientDist = path.join(root, 'client', 'dist');
const isProd = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT) || 3001;
const host = process.env.HOST || '0.0.0.0';

const app = express();
app.use(cors());
app.use(compression());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    name: '送元二使安西 · AI互動課堂',
    time: new Date().toISOString(),
    features: ['sessions', 'socket.io', 'ai', 'gift-cards'],
    useCloudflareAi: useCloudflareAi(),
    cloudflareProxy: cloudflareProxyEnabled(),
    useCloudflareGiftStore: useCloudflareGiftStore(),
    cloudflareGiftStore: cloudflareGiftStoreEnabled(),
    openRouterQuatrain: openRouterQuatrainEnabled(),
    openRouterIllustration: openRouterIllustrationEnabled(),
    openRouterTextModel: openRouterQuatrainEnabled() ? openRouterTextModel() : null,
    openRouterImageModel: openRouterIllustrationEnabled() ? openRouterImageModel() : null,
    openRouterReferer: openRouterQuatrainEnabled() ? openRouterHttpReferer() || null : null,
  });
});

function polishFarewellLocal(text) {
  let out = text.replace(/[。！!？?]$/, '');
  const tips = [];
  if (!/願|祝|珍重|安好|平安/.test(out)) {
    out = `願你 ${out.replace(/^願你 /, '')}`;
    tips.push('加上「願你」起句，祝福更明朗');
  }
  if (out.length < 40 && !/。/.test(out)) {
    out += '，前路珍重，後會有期。';
    tips.push('補上收束語，語氣更完整');
  }
  if (out.length > 34) {
    out = `${out.slice(0, 34)}……`;
    tips.push('略作精簡，凸顯重點');
  }
  out = out.replace(/^願你願你/, '願你');
  if (!out.endsWith('。')) out += '。';
  return { out, tips, provider: 'local' };
}

app.post('/api/polish', async (req, res) => {
  const text = String(req.body?.text || '').trim();
  if (!text) {
    res.status(400).json({ error: 'text is required' });
    return;
  }
  if (openRouterQuatrainEnabled()) {
    try {
      const result = await polishFarewellViaOpenRouter(text);
      res.json(result);
      return;
    } catch (err) {
      console.error('openrouter polish failed', err?.status, err?.message || err);
      const local = polishFarewellLocal(text);
      const status = err?.status;
      res.json({
        ...local,
        aiUnavailable: true,
        openRouterStatus: status || null,
        openRouterMessage:
          status === 401
            ? 'OpenRouter API Key 無效，請檢查 Render 環境變數'
            : status === 402
              ? 'OpenRouter 帳戶餘額不足，請至 openrouter.ai 充值後再試'
              : 'OpenRouter 暫時無法使用，已改用課堂規則',
      });
      return;
    }
  }
  res.json(polishFarewellLocal(text));
});

// fallthrough:false → missing art returns 404 (not SPA index.html), so <img> onerror can fall back.
app.use('/uploads/ai-art', express.static(aiArtStorageDir(), { maxAge: '7d', fallthrough: false }));

app.use('/api/sessions', sessionsRouter);
app.use('/api/ai', aiRouter);
app.use('/api/admin', adminRouter);

if (isProd) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.type('html').send(`<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="UTF-8"><title>Dev</title></head>
<body><p>API + WebSocket on :${port}. Run Vite client on <a href="http://localhost:5173">http://localhost:5173</a>.</p></body></html>`);
  });
}

const httpServer = http.createServer(app);
attachSessionHub(httpServer);

httpServer.listen(port, host, () => {
  console.log(`Server listening on http://${host}:${port} (${isProd ? 'production' : 'development'})`);
});
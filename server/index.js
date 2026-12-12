import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import compression from 'compression';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const clientDist = path.join(root, 'client', 'dist');
const isProd = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT) || 3001;

const app = express();
app.use(cors());
app.use(compression());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    name: '送元二使安西 · AI互動課堂',
    time: new Date().toISOString(),
  });
});

/** Optional: future server-side AI proxy */
app.post('/api/polish', (req, res) => {
  const text = String(req.body?.text || '').trim();
  if (!text) {
    res.status(400).json({ error: 'text is required' });
    return;
  }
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
  res.json({ out, tips });
});

if (isProd) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.type('html').send(`<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="UTF-8"><title>Dev</title></head>
<body><p>API server running. Start the Vite client on <a href="http://localhost:5173">http://localhost:5173</a>.</p></body></html>`);
  });
}

const host = process.env.HOST || '0.0.0.0';
app.listen(port, host, () => {
  console.log(`Server listening on http://${host}:${port} (${isProd ? 'production' : 'development'})`);
});
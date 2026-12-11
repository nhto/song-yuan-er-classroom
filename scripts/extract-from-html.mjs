/**
 * Splits the monolithic classroom HTML into static assets for the React client.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const defaultSource = path.join(
  root,
  '..',
  '送元二使安西_AI互動課堂_修正版.html',
);
const sourceHtml = process.argv[2] ? path.resolve(process.argv[2]) : defaultSource;
const outDir = path.join(root, 'client', 'public', 'legacy');
const assetsDir = path.join(outDir, 'assets');

const mimeExt = {
  'audio/mpeg': 'mp3',
  'video/mp4': 'mp4',
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/svg+xml': 'svg',
};

function isBase64Char(ch) {
  return (
    (ch >= 'A' && ch <= 'Z') ||
    (ch >= 'a' && ch <= 'z') ||
    (ch >= '0' && ch <= '9') ||
    ch === '+' ||
    ch === '/' ||
    ch === '=' ||
    ch === '\n' ||
    ch === '\r' ||
    ch === ' '
  );
}

function externalizeDataUrls(text, prefixLabel) {
  let assetIndex = 0;
  let out = '';
  let i = 0;
  while (i < text.length) {
    const start = text.indexOf('data:', i);
    if (start === -1) {
      out += text.slice(i);
      break;
    }
    out += text.slice(i, start);
    const semi = text.indexOf(';base64,', start);
    if (semi === -1 || semi - start > 80) {
      out += 'data:';
      i = start + 5;
      continue;
    }
    const mime = text.slice(start + 5, semi);
    let end = semi + 8;
    while (end < text.length && isBase64Char(text[end])) end += 1;
    const b64 = text.slice(semi + 8, end).replace(/\s/g, '');
    if (b64.length < 32) {
      out += text.slice(start, end);
      i = end;
      continue;
    }
    const ext = mimeExt[mime] || 'bin';
    const hash = crypto.createHash('sha1').update(b64.slice(0, 4096)).digest('hex').slice(0, 12);
    const name = `${prefixLabel}-${String(++assetIndex).padStart(3, '0')}-${hash}.${ext}`;
    const filePath = path.join(assetsDir, name);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, Buffer.from(b64, 'base64'));
    }
    out += `/legacy/assets/${name}`;
    i = end;
  }
  return { text: out, count: assetIndex };
}

if (!fs.existsSync(sourceHtml)) {
  console.error('Source HTML not found:', sourceHtml);
  process.exit(1);
}

fs.mkdirSync(assetsDir, { recursive: true });

console.log('Reading', sourceHtml);
const html = fs.readFileSync(sourceHtml, 'utf8');

const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/);
if (!styleMatch) {
  console.error('Could not find <style> block');
  process.exit(1);
}
fs.writeFileSync(path.join(outDir, 'classroom.css'), styleMatch[1].trim(), 'utf8');

const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
if (!bodyMatch) {
  console.error('Could not find <body>');
  process.exit(1);
}
let bodyHtml = bodyMatch[1].trim();
bodyHtml = bodyHtml.replace(/<script>[\s\S]*?<\/script>\s*$/i, '').trim();

const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>\s*<\/body>/i);
if (!scriptMatch) {
  console.error('Could not find main <script>');
  process.exit(1);
}

console.log('Externalizing embedded media (this may take a minute)...');
const bodyOut = externalizeDataUrls(bodyHtml, 'body');
const jsOut = externalizeDataUrls(scriptMatch[1].trim(), 'js');

fs.writeFileSync(path.join(outDir, 'body.html'), bodyOut.text, 'utf8');
fs.writeFileSync(path.join(outDir, 'app.js'), jsOut.text, 'utf8');

const assetFiles = fs.readdirSync(assetsDir);
console.log('Extracted to', outDir);
console.log('  classroom.css, body.html, app.js');
console.log('  assets:', assetFiles.length, 'files');
console.log(
  '  sizes (KB): app.js',
  Math.round(fs.statSync(path.join(outDir, 'app.js')).size / 1024),
  'body.html',
  Math.round(fs.statSync(path.join(outDir, 'body.html')).size / 1024),
);
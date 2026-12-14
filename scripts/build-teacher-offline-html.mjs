/**
 * Build a single self-contained teacher-classroom HTML backup (offline).
 *
 * Does not change the live app. Outputs:
 *   dist-offline/teacher-classroom-offline.html
 *   (optional) --artifact-dir /opt/cursor/artifacts
 *
 * Usage:
 *   node scripts/build-teacher-offline-html.mjs
 *   node scripts/build-teacher-offline-html.mjs --artifact-dir /opt/cursor/artifacts
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const clientPublic = path.join(root, 'client', 'public');
const legacyDir = path.join(clientPublic, 'legacy');
const assetsDir = path.join(legacyDir, 'assets');
const outDir = path.join(root, 'dist-offline');
const cacheDir = path.join(root, '.offline-cache');
const buildDir = path.join(root, '.offline-build');

const args = process.argv.slice(2);
function argValue(flag) {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : null;
}
const artifactDir = argValue('--artifact-dir');

const MIME = {
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
};

function ensureDir(d) {
  fs.mkdirSync(d, { recursive: true });
}

function read(p) {
  return fs.readFileSync(p, 'utf8');
}

function imageryIntroHtml() {
  const src = read(path.join(root, 'client/src/classroom/ImageryIntroDiagram.tsx'));
  const m = src.match(/return\s*\(\s*([\s\S]*?)\s*\);\s*\}\s*$/);
  if (!m) throw new Error('Failed to extract ImageryIntroDiagram markup');
  return jsxFragmentToHtml(m[1]);
}

const HTML_VOID = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

function jsxFragmentToHtml(fragment) {
  let s = fragment.trim();
  s = s.replace(/\{\/\*([\s\S]*?)\*\/\}/g, (_, c) => `<!-- ${c.trim()} -->`);
  s = s.replace(/\sstyle=\{\{\s*([^}]+)\s*\}\}/g, (_, body) => {
    const decls = [];
    for (const part of body.split(',')) {
      const m = part.trim().match(/^([A-Za-z-]+)\s*:\s*['"]([^'"]*)['"]$/);
      if (!m) continue;
      const prop = m[1].replace(/[A-Z]/g, (ch) => '-' + ch.toLowerCase());
      decls.push(`${prop}: ${m[2]}`);
    }
    return decls.length ? ` style="${decls.join('; ')}"` : '';
  });
  // JSX numeric/string attribute expressions: rows={3} maxLength={60}
  s = s.replace(/\s([a-zA-Z][\w:-]*)=\{(\d+)\}/g, ' $1="$2"');
  s = s.replace(/\s([a-zA-Z][\w:-]*)=\{['"]([^'"]*)['"]\}/g, ' $1="$2"');
  s = s.replace(/\sclassName="/g, ' class="');
  s = s.replace(/\sclassName=\{`([^`]*)`\}/g, ' class="$1"');
  s = s.replace(/\shtmlFor="/g, ' for="');
  s = s.replace(/\splaysInline\b/g, ' playsinline');
  s = s.replace(/\sdefaultValue="/g, ' value="');
  s = s.replace(/\sdefaultChecked\b/g, ' checked');
  // Expand JSX self-closing non-void tags: <textarea ... /> → <textarea ...></textarea>
  // Keep HTML void + common SVG geometry tags self-closing.
  s = s.replace(/<([A-Za-z][\w:-]*)(\s[^>]*?)\s*\/>/g, (full, tag, attrs) => {
    const lower = tag.toLowerCase();
    if (HTML_VOID.has(lower)) return `<${tag}${attrs} />`;
    if (
      /^(path|circle|rect|line|polyline|polygon|ellipse|stop|use|image)$/i.test(tag)
    ) {
      return `<${tag}${attrs} />`;
    }
    return `<${tag}${attrs}></${tag}>`;
  });
  // Drop residual empty JSX expressions
  s = s.replace(/\{['`][^'`]['`]\}/g, '');
  return s;
}

function panelToHtml(n, imageryHtml) {
  const tsxPath = path.join(root, 'client/src/panels', `Panel${n}.tsx`);
  let src = read(tsxPath);
  src = src.replace(/import[\s\S]*?;\s*/g, '');
  src = src.replace(/<ImageryIntroDiagram\s*\/>/g, imageryHtml);
  const m = src.match(/return\s*\(\s*([\s\S]*?)\s*\);\s*\}\s*$/);
  if (!m) throw new Error(`Failed to extract Panel${n} markup`);
  return jsxFragmentToHtml(m[1]);
}

function assembleBodyHtml() {
  const chrome = read(path.join(legacyDir, 'body-chrome.html'));
  const tail = read(path.join(legacyDir, 'body-tail.html'));
  const imagery = imageryIntroHtml();
  const panels = [];
  for (let i = 0; i <= 7; i++) panels.push(panelToHtml(i, imagery));
  return [
    chrome,
    '<main class="max-w-6xl mx-auto px-4 md:px-8 py-7">',
    panels.join('\n'),
    '</main>',
    tail,
  ].join('\n');
}

function teacherOfflineCss() {
  return `
/* Offline teacher backup — local presentation controls (no live sync) */
.session-status-bar {
  position: sticky;
  top: 0;
  z-index: 10050;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  padding: 0.45rem 1rem;
  font-size: 15px;
  background: rgba(252, 248, 240, 0.95);
  border-bottom: 1px solid rgba(120, 96, 60, 0.2);
  color: #6d6152;
}
.session-status-bar--offline {
  background: rgba(247, 240, 227, 0.97);
}
#btnNextStep { display: none !important; }
body.teacher-offline.teacher-session #btnNextStep { display: inline-flex !important; }
body.teacher-offline.teacher-session #btnTeacherStartQuiz { display: inline-flex !important; }
body.teacher-offline.teacher-session #btnTeacherGiftAdvance { display: inline-flex !important; }
body.teacher-offline.teacher-session #lessonEndWrap.lesson-end-visible { display: block !important; }
.student-ask-screen-hint { display: none; }
.student-recite-screen-hint { display: none !important; }
`.trim();
}

function teacherBootstrapJs() {
  return `
/* Offline teacher backup bootstrap — no sockets, no API secrets */
(function () {
  'use strict';
  window.__OFFLINE_TEACHER_BACKUP__ = true;
  window.__CLASSROOM_ROLE__ = 'teacher';
  document.body.classList.add('teacher-session', 'teacher-offline');
  document.body.classList.remove('student-session', 'classroom-synced');
  window.__classroomBridge = {
    interactionGates: { ask: true, quiz: true, match: true, gift_card: true },
    askReleased: false,
    onPanelChange: function () {},
    onReleaseAsk: function () {
      window.__classroomBridge.askReleased = true;
      var btn = document.getElementById('btnTeacherReleaseAsk');
      if (btn) {
        btn.setAttribute('disabled', '');
        btn.textContent = '已開放學生作答';
      }
    },
    onImgStepChange: function () {},
    onAnalysisPatch: function () {},
    onStructureMapPatch: function () {},
    onQuizStageChange: function () {},
    onEndLesson: function () {
      if (typeof window.toast === 'function') {
        window.toast('離線備份：課堂演示結束（無伺服器同步）');
      }
    },
  };
  // Prevent accidental sessionStorage auth from a previous live session.
  try {
    sessionStorage.removeItem('classroom.teacherToken');
    sessionStorage.removeItem('classroom.studentToken');
    sessionStorage.removeItem('classroom.sessionId');
  } catch (_) {}
})();
`.trim();
}

async function fetchBuffer(url) {
  ensureDir(cacheDir);
  const key = createHash('sha1').update(url).digest('hex');
  const extGuess = url.includes('.mp4')
    ? '.mp4'
    : url.includes('.mp3')
      ? '.mp3'
      : url.includes('.webp')
        ? '.webp'
        : url.includes('f=JPEG') || url.includes('.jpg')
          ? '.jpg'
          : '.bin';
  const cachePath = path.join(cacheDir, key + extGuess);
  if (fs.existsSync(cachePath) && fs.statSync(cachePath).size > 0) {
    return { buf: fs.readFileSync(cachePath), cachePath, fromCache: true };
  }
  process.stdout.write(`  download ${url.slice(0, 90)}...\n`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to download ${url}: ${res.status}`);
  const ab = await res.arrayBuffer();
  const buf = Buffer.from(ab);
  fs.writeFileSync(cachePath, buf);
  return { buf, cachePath, fromCache: false };
}

function mimeForPathOrUrl(p, buf) {
  const ext = path.extname(p.split('?')[0]).toLowerCase();
  if (MIME[ext]) return MIME[ext];
  if (buf && buf.length >= 12) {
    if (buf[0] === 0xff && buf[1] === 0xd8) return 'image/jpeg';
    if (buf[0] === 0x89 && buf[1] === 0x50) return 'image/png';
    if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
      return 'image/webp';
    }
    if (buf.toString('ascii', 4, 8) === 'ftyp') return 'video/mp4';
    if (buf[0] === 0xff && (buf[1] === 0xfb || buf[1] === 0xf3 || buf[1] === 0xf2)) return 'audio/mpeg';
    if (buf.toString('ascii', 0, 3) === 'ID3') return 'audio/mpeg';
  }
  return 'application/octet-stream';
}

function toDataUri(mime, buf) {
  return `data:${mime};base64,${buf.toString('base64')}`;
}

function compressPngToWebp(srcPath) {
  ensureDir(cacheDir);
  const out = path.join(
    cacheDir,
    'webp-' + createHash('sha1').update(srcPath).digest('hex').slice(0, 12) + '.webp',
  );
  if (!fs.existsSync(out) || fs.statSync(out).size === 0) {
    const r = spawnSync(
      'ffmpeg',
      ['-y', '-i', srcPath, '-c:v', 'libwebp', '-q:v', '72', out],
      { encoding: 'utf8' },
    );
    if (r.status !== 0 || !fs.existsSync(out)) {
      console.warn('webp compress failed, using original PNG:', srcPath);
      return null;
    }
  }
  return out;
}

function collectLocalAssetPaths() {
  const paths = [];
  function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else paths.push(p);
    }
  }
  walk(assetsDir);
  return paths;
}

function buildTailwindCss(contentHtml) {
  ensureDir(buildDir);
  const clientDir = path.join(root, 'client');
  const contentPath = path.join(buildDir, 'content.html');
  fs.writeFileSync(contentPath, contentHtml, 'utf8');
  // Keep input CSS under client/ so `tailwindcss` resolves from client/node_modules
  const inputCss = path.join(clientDir, '.offline-input.css');
  const outCss = path.join(buildDir, 'tw.css');
  fs.writeFileSync(inputCss, '@import "tailwindcss";\n', 'utf8');
  const cli = path.join(clientDir, 'node_modules/@tailwindcss/cli/dist/index.mjs');
  let r;
  if (fs.existsSync(cli)) {
    r = spawnSync(process.execPath, [cli, '-i', inputCss, '-o', outCss, '--content', contentPath], {
      cwd: clientDir,
      encoding: 'utf8',
    });
  } else {
    r = spawnSync(
      'npx',
      ['--yes', '@tailwindcss/cli@4.3.5', '-i', inputCss, '-o', outCss, '--content', contentPath],
      { cwd: clientDir, encoding: 'utf8', shell: false },
    );
  }
  try {
    fs.unlinkSync(inputCss);
  } catch (_) {}
  if (r.status !== 0) {
    console.error(r.stdout || '');
    console.error(r.stderr || '');
    throw new Error('Tailwind CSS build failed');
  }
  return read(outCss);
}

function replaceAllExact(haystack, needle, replacement) {
  if (!needle) return haystack;
  return haystack.split(needle).join(replacement);
}

async function main() {
  console.log('Assembling teacher lesson markup from current panels…');
  const bodyHtml = assembleBodyHtml();

  console.log('Building Tailwind utilities…');
  const twCss = buildTailwindCss(bodyHtml + teacherOfflineCss());
  let classroomCss = read(path.join(legacyDir, 'classroom.css'));
  let css = [twCss, classroomCss, teacherOfflineCss()].join('\n\n');

  let appJs = read(path.join(legacyDir, 'app.js'));
  let presetJs = read(path.join(legacyDir, 'presetGiftArt.js'));

  // Sanity: PR #6 / #7 content on main
  if (!appJs.includes("m: '老朋友'") && !appJs.includes('m: "老朋友"')) {
    throw new Error('Expected 故人 meaning 「老朋友」 in app.js (PR #6)');
  }
  if (appJs.includes('comic-mean')) {
    throw new Error('Expected comic-mean removed from app.js (PR #7)');
  }

  // Preset gift URLs are built at runtime as BASE + filename — bake a map so BASE is unused offline.
  {
    const giftRoot = path.join(assetsDir, 'preset-gifts');
    const map = {};
    function walkGifts(dir, prefix) {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const abs = path.join(dir, ent.name);
        const rel = prefix ? `${prefix}/${ent.name}` : ent.name;
        if (ent.isDirectory()) walkGifts(abs, rel);
        else {
          const buf = fs.readFileSync(abs);
          map[rel] = toDataUri(mimeForPathOrUrl(abs, buf), buf);
        }
      }
    }
    walkGifts(giftRoot, '');
    const mapJson = JSON.stringify(map);
    presetJs = presetJs.replace(
      "var BASE = '/legacy/assets/preset-gifts/';",
      "var BASE = '';\n  var EMBEDDED_PRESET_URLS = " + mapJson + ';',
    );
    if (!presetJs.includes('EMBEDDED_PRESET_URLS')) {
      throw new Error('Failed to inject EMBEDDED_PRESET_URLS into presetGiftArt.js');
    }
    presetJs = presetJs.replace(
      'url: BASE + hit.filename',
      "url: (EMBEDDED_PRESET_URLS[hit.filename] || (BASE + hit.filename))",
    );
  }

  const urlSet = new Set();
  const urlRe = /https?:\/\/[^\s"'`<>]+/g;
  for (const text of [bodyHtml, css, appJs, presetJs]) {
    for (const m of text.matchAll(urlRe)) {
      const u = m[0].replace(/[),.;]+$/, '');
      if (u.includes('w3.org/2000/svg')) continue;
      if (u.includes('tailwindcss.com')) continue;
      urlSet.add(u);
    }
  }
  // Drop license URL noise from generated Tailwind banner
  css = css.replace(/\s*\|\s*https:\/\/tailwindcss\.com/g, '');

  const localPaths = collectLocalAssetPaths();
  const replacements = new Map(); // from -> dataUri

  console.log(`Embedding ${localPaths.length} local assets…`);
  for (const abs of localPaths) {
    const relUrl = '/legacy/assets/' + path.relative(assetsDir, abs).split(path.sep).join('/');
    let buf = fs.readFileSync(abs);
    let mime = mimeForPathOrUrl(abs, buf);
    // Compress huge imagery intro PNGs for the offline file only
    if (
      (abs.endsWith('imagery-intro-moon.png') || abs.endsWith('imagery-intro-bg.png')) &&
      mime === 'image/png'
    ) {
      const webpPath = compressPngToWebp(abs);
      if (webpPath) {
        buf = fs.readFileSync(webpPath);
        mime = 'image/webp';
        console.log(
          `  compressed ${path.basename(abs)} → webp (${(buf.length / 1024).toFixed(0)} KiB)`,
        );
      }
    }
    replacements.set(relUrl, toDataUri(mime, buf));
  }

  console.log(`Downloading/embedding ${urlSet.size} remote URLs…`);
  for (const url of [...urlSet].sort()) {
    try {
      const { buf } = await fetchBuffer(url);
      const mime = mimeForPathOrUrl(url, buf);
      replacements.set(url, toDataUri(mime, buf));
    } catch (err) {
      console.warn('  WARN skip', url, String(err.message || err));
    }
  }

  // Longest-first so nested paths replace correctly
  const keys = [...replacements.keys()].sort((a, b) => b.length - a.length);
  function applyReplacements(text) {
    let out = text;
    for (const k of keys) out = replaceAllExact(out, k, replacements.get(k));
    return out;
  }

  css = applyReplacements(css);
  appJs = applyReplacements(appJs);
  presetJs = applyReplacements(presetJs);
  let htmlBody = applyReplacements(bodyHtml);

  const remaining = new Set();
  for (const text of [htmlBody, css, appJs, presetJs]) {
    for (const m of text.matchAll(urlRe)) {
      const u = m[0].replace(/[),.;]+$/, '');
      if (u.startsWith('data:')) continue;
      if (u.includes('w3.org/2000/svg')) continue;
      remaining.add(u);
    }
  }
  // Also flag leftover /legacy/ paths (directory BASE alone is OK only if unused)
  for (const text of [htmlBody, css, appJs, presetJs]) {
    for (const m of text.matchAll(/\/legacy\/assets\/[^\s"'`<>]+/g)) remaining.add(m[0]);
  }
  remaining.delete('/legacy/assets/preset-gifts/');
  if ([...remaining].some((u) => u.includes('/legacy/'))) {
    throw new Error('Unembedded /legacy/ asset refs remain: ' + [...remaining].filter((u) => u.includes('/legacy/')).join(', '));
  }
  if (remaining.size) {
    console.warn('Remaining non-embedded refs:', [...remaining].slice(0, 20));
  }
  if (!presetJs.includes('EMBEDDED_PRESET_URLS') || presetJs.includes("var BASE = '/legacy/assets/preset-gifts/'")) {
    throw new Error('presetGiftArt offline embedding incomplete');
  }

  const html = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light" />
<title>送元二使安西 · 教師課堂離線備份</title>
<style>
${css}
</style>
</head>
<body class="bg-canvas paper-tex teacher-session teacher-offline">
<div class="session-status-bar session-status-bar--offline" role="status">
  <span>教師課堂 · 離線備份（單檔）· 無學生同步 / 無伺服器</span>
</div>
<div id="classroom-mount" class="bg-canvas paper-tex min-h-screen">
${htmlBody}
</div>
<script>
${teacherBootstrapJs()}
</script>
<script>
${presetJs}
</script>
<script>
${appJs}
</script>
</body>
</html>
`;

  ensureDir(outDir);
  const outPath = path.join(outDir, 'teacher-classroom-offline.html');
  fs.writeFileSync(outPath, html);
  const size = fs.statSync(outPath).size;
  console.log(`Wrote ${outPath} (${(size / 1024 / 1024).toFixed(2)} MiB)`);

  // Manifest for the report
  const manifest = {
    generatedAt: new Date().toISOString(),
    sourceCommit: spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim(),
    output: outPath,
    bytes: size,
    embeddedLocalAssets: localPaths.length,
    embeddedRemoteUrls: urlSet.size - remaining.size,
    remainingExternalRefs: [...remaining],
    kept: [
      '8 teaching panels (情境導入→全詩總結)',
      'Teacher nav / 下一關 / 重置課堂',
      'Digital-human intro + recite videos',
      'Word cards + 字詞問答',
      '看圖配詩 + 四格漫畫',
      '品析詩情 steps + imagery intro',
      '贈言創作 (local wall + preset gift art; AI polish/API disabled offline)',
      '全詩結構圖 / 結束課堂 (local)',
      'BGM 陽關三疊',
    ],
    dropped: [
      'LiveDashboard / student response feed / gate toggles (needs Socket.IO)',
      'GiftCardManager PDF/ZIP/server list (needs API)',
      'Teacher lobby / QR / session create',
      'Student device sync',
      'Admin gift export',
      'AI endpoints (/api/ai/*, /api/polish) — no keys; falls back locally where possible',
    ],
  };
  fs.writeFileSync(path.join(outDir, 'teacher-offline-manifest.json'), JSON.stringify(manifest, null, 2));

  if (artifactDir) {
    ensureDir(artifactDir);
    const artPath = path.join(artifactDir, 'teacher-classroom-offline.html');
    fs.copyFileSync(outPath, artPath);
    fs.copyFileSync(
      path.join(outDir, 'teacher-offline-manifest.json'),
      path.join(artifactDir, 'teacher-offline-manifest.json'),
    );
    console.log(`Copied artifact to ${artPath}`);
  }

  // Quick structural checks
  if (!html.includes('btnTeacherReleaseAsk')) throw new Error('Missing btnTeacherReleaseAsk');
  if (!html.includes('btnTeacherStartQuiz')) throw new Error('Missing btnTeacherStartQuiz');
  if (!html.includes("m: '老朋友'") && !html.includes('m: "老朋友"')) {
    throw new Error('Missing 老朋友 in output');
  }
  if (html.includes('comic-mean')) throw new Error('comic-mean still present');
  const headPart = html.split('<script>')[0];
  if (/<(textarea|audio|div|span|button|label|p|section|main)\b[^>]*\/>/i.test(headPart)) {
    throw new Error('Invalid self-closing non-void HTML tag remains in body');
  }
  if (/\s[a-zA-Z]+=\{[^}]+\}/.test(headPart)) {
    throw new Error('JSX attribute expression remains in body');
  }
  console.log('OK');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

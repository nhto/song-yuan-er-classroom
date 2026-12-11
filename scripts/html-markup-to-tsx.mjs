/**
 * Convert panels/markup/panel-N.html into PanelN.tsx (JSX).
 * Usage: node scripts/html-markup-to-tsx.mjs <panelIndex>
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const n = Number(process.argv[2]);
if (Number.isNaN(n) || n < 1 || n > 7) {
  console.error('Usage: node scripts/html-markup-to-tsx.mjs <1-7>');
  process.exit(1);
}

const titles = {
  1: '關卡二 · 全詩朗讀',
  2: '關卡三 · 詩題·背景',
  3: '關卡四 · 字詞·詩句',
  4: '關卡五 · 看圖配詩',
  5: '關卡六 · 品析詩情',
  6: '關卡七 · 贈言創作',
  7: '關卡八 · 全詩總結',
};

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const htmlPath = path.join(root, 'client', 'src', 'panels', 'markup', `panel-${n}.html`);
const tsxPath = path.join(root, 'client', 'src', 'panels', `Panel${n}.tsx`);

if (!fs.existsSync(htmlPath)) {
  console.error('Missing', htmlPath);
  process.exit(1);
}

let html = fs.readFileSync(htmlPath, 'utf8').trim();

function cssToStyleObject(css) {
  const style = {};
  for (const decl of css.split(';')) {
    const t = decl.trim();
    if (!t) continue;
    const i = t.indexOf(':');
    if (i < 0) continue;
    const prop = t.slice(0, i).trim();
    const val = t.slice(i + 1).trim();
    style[prop.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = val;
  }
  return style;
}

function styleObjectToJsx(obj) {
  const entries = Object.entries(obj)
    .map(([k, v]) => `${k}: '${v.replace(/'/g, "\\'")}'`)
    .join(', ');
  return `{ ${entries} }`;
}

function toJsx(fragment) {
  let s = fragment;
  s = s.replace(/<!--([\s\S]*?)-->/g, (_, c) => `{/* ${c.trim()} */}`);
  s = s.replace(/\sstyle="([^"]*)"/g, (_, css) => ` style={${styleObjectToJsx(cssToStyleObject(css))}}`);
  s = s.replace(/\sclass=/g, ' className=');
  s = s.replace(/\sfor=/g, ' htmlFor=');
  s = s.replace(/\stabindex=/g, ' tabIndex=');
  s = s.replace(/\sreadonly/g, ' readOnly');
  s = s.replace(/\smaxlength=/g, ' maxLength=');
  s = s.replace(/\splaysinline/g, ' playsInline');
  s = s.replace(/\bautoplay\b/g, 'autoPlay');
  s = s.replace(/<br\s*>/gi, '<br />');
  s = s.replace(/<(img|input|source|hr|meta|link)(\s[^>]*?)>/gi, '<$1$2 />');
  s = s.replace(/<br\s*\/?>/gi, '<br />');
  s = s.replace(/&quot;/g, '"');
  return s;
}

const jsx = toJsx(html);
const lines = jsx.split('\n').map((line) => `    ${line}`).join('\n');

const tsx = `/** ${titles[n]} */\nexport function Panel${n}() {\n  return (\n${lines}\n  );\n}\n`;

fs.writeFileSync(tsxPath, tsx, 'utf8');
fs.unlinkSync(htmlPath);
console.log('Wrote', tsxPath, 'and removed', htmlPath);
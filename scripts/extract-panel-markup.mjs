/**
 * Extract one panel section from body-panels-legacy.html into src/panels/markup/panel-N.html
 * Usage: node scripts/extract-panel-markup.mjs <panelIndex 0-7>
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const panelIndex = Number(process.argv[2]);
if (Number.isNaN(panelIndex) || panelIndex < 0 || panelIndex > 7) {
  console.error('Usage: node scripts/extract-panel-markup.mjs <0-7>');
  process.exit(1);
}

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const legacyPanels = path.join(root, 'client', 'public', 'legacy', 'body-panels-legacy.html');
const html = fs.readFileSync(legacyPanels, 'utf8');
const needle = `id="panel-${panelIndex}"`;
const idPos = html.indexOf(needle);
if (idPos < 0) {
  console.error(`Panel ${panelIndex} not found in body-panels-legacy.html`);
  process.exit(1);
}
const start = html.lastIndexOf('<section', idPos);
const end = html.indexOf('</section>', idPos);
if (start < 0 || end < 0) {
  console.error('Could not find section boundaries');
  process.exit(1);
}
const chunk = html.slice(start, end + '</section>'.length).trim() + '\n';

const markupDir = path.join(root, 'client', 'src', 'panels', 'markup');
fs.mkdirSync(markupDir, { recursive: true });
const outPath = path.join(markupDir, `panel-${panelIndex}.html`);
fs.writeFileSync(outPath, chunk);

const remaining = (html.slice(0, start) + html.slice(end + '</section>'.length)).replace(/\n{3,}/g, '\n\n').trim() + '\n';
fs.writeFileSync(legacyPanels, remaining);
console.log('Wrote', outPath);
console.log('Removed panel', panelIndex, 'from body-panels-legacy.html');
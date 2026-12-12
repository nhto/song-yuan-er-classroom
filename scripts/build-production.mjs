/**
 * Production build for Render/CI.
 * Re-runs extract only when the source monolithic HTML exists (local); on Render uses committed legacy/.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceHtml = path.join(root, '..', '送元二使安西_AI互動課堂_修正版.html');

function run(cmd) {
  execSync(cmd, { cwd: root, stdio: 'inherit', env: process.env });
}

if (process.env.RUN_LEGACY_EXTRACT === '1' && fs.existsSync(sourceHtml)) {
  console.log('RUN_LEGACY_EXTRACT=1 — refreshing public/legacy from source HTML');
  run('node scripts/extract-from-html.mjs');
} else {
  console.log('Using committed client/public/legacy (set RUN_LEGACY_EXTRACT=1 to re-extract locally)');
}

run('npm run build --prefix client');
console.log('Production client build complete.');
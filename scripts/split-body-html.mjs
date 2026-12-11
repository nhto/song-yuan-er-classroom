import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const legacyDir = path.join(root, 'client', 'public', 'legacy');
const bodyPath = path.join(legacyDir, 'body.html');
const lines = fs.readFileSync(bodyPath, 'utf8').split(/\r?\n/);
const mainClose = lines.findIndex((l) => l.trim() === '</main>');

const chrome = `${lines.slice(0, 69).join('\n')}\n`;
const panelsLegacy = `${lines.slice(128, mainClose).join('\n')}\n`;
const tail = `${lines.slice(mainClose + 1).join('\n')}`;

fs.writeFileSync(path.join(legacyDir, 'body-chrome.html'), chrome);
fs.writeFileSync(path.join(legacyDir, 'body-panels-legacy.html'), panelsLegacy);
fs.writeFileSync(path.join(legacyDir, 'body-tail.html'), tail);
console.log('Wrote body-chrome, body-panels-legacy, body-tail');
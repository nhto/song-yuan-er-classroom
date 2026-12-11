import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const panelsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'client', 'src', 'panels');

function cssToStyleObject(css) {
  const style = {};
  for (const decl of css.split(';')) {
    const t = decl.trim();
    if (!t) continue;
    const i = t.indexOf(':');
    if (i < 0) continue;
    const prop = t.slice(0, i).trim();
    const val = t.slice(i + 1).trim();
    const camel = prop.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    style[camel] = val;
  }
  return style;
}

function styleObjectToJsx(obj) {
  const entries = Object.entries(obj)
    .map(([k, v]) => `${k}: '${v.replace(/'/g, "\\'")}'`)
    .join(', ');
  return `{ ${entries} }`;
}

function fix(content) {
  let s = content;
  s = s.replace(/<!--([\s\S]*?)-->/g, (_, c) => `{/* ${c.trim()} */}`);
  s = s.replace(/\sstyle="([^"]*)"/g, (_, css) => ` style={${styleObjectToJsx(cssToStyleObject(css))}}`);
  return s;
}

for (const name of fs.readdirSync(panelsDir)) {
  if (!/^Panel\d+\.tsx$/.test(name)) continue;
  const file = path.join(panelsDir, name);
  const next = fix(fs.readFileSync(file, 'utf8'));
  if (next !== fs.readFileSync(file, 'utf8')) {
    fs.writeFileSync(file, next);
    console.log('Fixed', name);
  }
}
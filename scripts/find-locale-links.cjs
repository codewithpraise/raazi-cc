const fs = require('fs');
const path = require('path');

function walk(dir) {
  let res = [];
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) res = res.concat(walk(p));
    else if (f.name.endsWith('.tsx') || f.name.endsWith('.ts')) res.push(p);
  }
  return res;
}

const files = walk('d:/raazi/raazi-platform/src/app/[locale]');
const matches = [];

for (const f of files) {
  const content = fs.readFileSync(f, 'utf8');
  const lines = content.split('\n');
  lines.forEach((line, idx) => {
    // Check for `/${locale}/...` or `/${locale}`
    if (/`\/\$\{locale\}/.test(line)) {
      matches.push({
        file: path.relative('d:/raazi/raazi-platform/src/app/[locale]', f),
        line: idx + 1,
        text: line.trim()
      });
    }
  });
}

console.log(`Found ${matches.length} occurrences in app/[locale]:`);
matches.forEach(m => console.log(`${m.file}:${m.line} -> ${m.text}`));


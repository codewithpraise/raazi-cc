const fs = require('fs');
const c = fs.readFileSync('d:/raazi/raazi-platform/src/app/[locale]/news/page.tsx', 'utf8');
const m = c.match(/news\/[^\s"'`\}]+/g);
console.log('News page links:', Array.from(new Set(m)));

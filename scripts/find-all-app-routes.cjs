const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const localeDir = path.join(rootDir, 'src/app/[locale]');

function findPages(dir, currentPath = '') {
  let pages = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (entry.name.startsWith('(') && entry.name.endsWith(')')) {
        // route group
        pages = pages.concat(findPages(path.join(dir, entry.name), currentPath));
      } else {
        pages = pages.concat(findPages(path.join(dir, entry.name), `${currentPath}/${entry.name}`));
      }
    } else if (entry.name === 'page.tsx' || entry.name === 'page.jsx' || entry.name === 'page.js') {
      pages.push(currentPath === '' ? '/' : currentPath);
    }
  }
  return pages;
}

const allStaticPaths = findPages(localeDir);
console.log('All static path patterns in [locale]:', allStaticPaths);


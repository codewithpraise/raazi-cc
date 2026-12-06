const fs = require('fs');
const path = require('path');

function getFiles(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(getFiles(file));
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      results.push(file);
    }
  });
  return results;
}

const sectionFiles = getFiles('src/components/sections');

console.log('--- Scanning src/components/sections for image paths ---');
const imageCount = {};
const fileUsage = {};

sectionFiles.forEach(f => {
  const code = fs.readFileSync(f, 'utf-8');
  // Match paths like '/images/...' or '/media/...' or '/...'
  const matches = code.match(/['"](\/(?:images|media|photography|uploads|placeholders)[^'"]+\.(?:png|jpg|jpeg|webp))['"]/gi);
  if (matches) {
    const base = path.basename(f);
    matches.forEach(m => {
      const p = m.replace(/['"]/g, '');
      imageCount[p] = (imageCount[p] || 0) + 1;
      if (!fileUsage[p]) fileUsage[p] = [];
      fileUsage[p].push(base);
    });
  }
});

console.log('\n--- Image Usage Frequency Across Homepage Sections ---');
Object.entries(imageCount)
  .sort((a, b) => b[1] - a[1])
  .forEach(([img, count]) => {
    console.log(`${count}x: ${img} (used in: ${fileUsage[img].join(', ')})`);
  });

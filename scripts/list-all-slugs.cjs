const fs = require('fs');

function extractSlugs(file) {
  if (!fs.existsSync(file)) return [];
  const content = fs.readFileSync(file, 'utf8');
  const matches = content.match(/slug:\s*['"]([^'"]+)['"]/g) || [];
  return Array.from(new Set(matches.map(m => m.replace(/slug:\s*['"]|['"]/g, ''))));
}

console.log('Services:', extractSlugs('d:/raazi/raazi-platform/src/lib/data/services.ts'));
console.log('Departments:', extractSlugs('d:/raazi/raazi-platform/src/lib/data/departments.ts'));
console.log('Locations:', extractSlugs('d:/raazi/raazi-platform/src/lib/data/locations.ts'));
console.log('News:', extractSlugs('d:/raazi/raazi-platform/src/lib/data/news.ts'));


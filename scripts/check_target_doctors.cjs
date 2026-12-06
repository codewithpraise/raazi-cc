const fs = require('fs');
const content = fs.readFileSync('d:/raazi/raazi-platform/src/components/admin/dailyRosterTemplate.json', 'utf8');
const lines = content.split('\n');
lines.forEach((l, i) => {
  if (l.includes('"G.SURGEON MALE"') || l.includes('"PSYCHOLOGIST"') || l.includes('"RADIOLOGIST MALE"') || l.includes('"UROLOGIST"') || l.includes('DR WASEEM SAJJAD')) {
    console.log(i + 1, l);
  }
});

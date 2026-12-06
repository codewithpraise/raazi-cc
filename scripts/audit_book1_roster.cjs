const fs = require('fs');
const path = require('path');

// 1. Read dailyRosterTemplate.json
const templatePath = path.join(__dirname, '../src/components/admin/dailyRosterTemplate.json');
const template = JSON.parse(fs.readFileSync(templatePath, 'utf8'));

console.log('=== DAILY ROSTER TEMPLATE AUDIT ===');
let blockCount = template.length;
let deptCount = 0;
let docCount = 0;
const deptNames = [];
const docList = [];

template.forEach((block, bIdx) => {
  block.departments.forEach((dept, dIdx) => {
    deptCount++;
    deptNames.push(dept.name);
    dept.doctors.forEach((doc) => {
      docCount++;
      docList.push({
        block: block.blockNumber,
        column: block.column,
        dept: dept.name,
        name: doc.name,
        days: doc.days,
        timing: doc.timing,
        loc: doc.loc,
        slug: doc.slug,
        id: doc.id
      });
    });
  });
});

console.log(`Total Blocks: ${blockCount}`);
console.log(`Total Dept Entries: ${deptCount}`);
console.log(`Total Doctor Rows: ${docCount}`);

// Check unique department names
const uniqueDepts = new Set(deptNames);
console.log(`Unique Department Names (${uniqueDepts.size}):`);
console.log(Array.from(uniqueDepts));

// Check Gynae Specialist
const gynaeDocs = docList.filter(d => d.dept.includes('GYNAE SPECIALIST'));
console.log(`\nGynae Specialist Total Rows: ${gynaeDocs.length}`);
gynaeDocs.forEach((d, i) => {
  console.log(`  ${i+1}. [Block ${d.block}] ${d.name} | ${d.days} | ${d.timing} | ${d.loc}`);
});

// Check Nephrologist & Urologist
const nephroDocs = docList.filter(d => d.dept === 'NEPHROLOGIST');
console.log(`\nNephrologist Total Rows: ${nephroDocs.length}`);
nephroDocs.forEach((d, i) => {
  console.log(`  ${i+1}. [Block ${d.block}] ${d.name} | ${d.days} | ${d.timing} | ${d.loc}`);
});

const uroDocs = docList.filter(d => d.dept === 'UROLOGIST');
console.log(`\nUrologist Total Rows: ${uroDocs.length}`);
uroDocs.forEach((d, i) => {
  console.log(`  ${i+1}. [Block ${d.block}] ${d.name} | ${d.days} | ${d.timing} | ${d.loc}`);
});

// Check specific doctors mentioned in user's prompt
console.log('\n=== SPECIFIC DOCTOR CHECKS FROM USER PROMPT ===');
const checkNames = [
  'UMAIRA ASIM',
  'ABDUL MANAN',
  'HIDAYAT ULLAH',
  'MISBAH ASGHAR',
  'SAIMA ZAMAN',
  'RIZWAN AHMED',
  'NOSHABA AKRAM',
  'RAMLAH GHAZANFOR',
  'FOUZIA SAEED',
  'MASHROOF ABDULLAH',
  'SYED AHMED HUSSAIN SHAH SHIRAZI',
  'QURAT UL AIN'
];

checkNames.forEach(target => {
  const matches = docList.filter(d => d.name.toUpperCase().includes(target));
  console.log(`Target: "${target}" (${matches.length} matches):`);
  matches.forEach(m => {
    console.log(`   Dept: [${m.dept}], Name: "${m.name}", Days: "${m.days}", Timing: "${m.timing}", Loc: "${m.loc}"`);
  });
});

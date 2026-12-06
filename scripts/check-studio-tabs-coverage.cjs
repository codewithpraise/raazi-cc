const fs = require('fs');
const code = fs.readFileSync('src/components/admin/WebsiteContentStudio.tsx', 'utf8');

const startIdx = code.indexOf('const navItems = [');
const endIdx = code.indexOf(']', startIdx);
const slice = code.slice(startIdx, endIdx);

const ids = [];
const re = /id:\s*['"]([^'"]+)['"]/g;
let m;
while ((m = re.exec(slice)) !== null) {
  ids.push(m[1]);
}
console.log('Total navItems count:', ids.length);
console.log('Nav Item IDs:', ids);

const missingRender = ids.filter(id => !code.includes(`activeTab === '${id}'`));
console.log('Missing tab render blocks:', missingRender);

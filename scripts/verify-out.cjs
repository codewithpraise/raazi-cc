const fs = require('fs');

function checkFile(name, filePath) {
  if (!fs.existsSync(filePath)) {
    console.log(`[Missing] ${name} at ${filePath}`);
    return;
  }
  const content = fs.readFileSync(filePath, 'utf8');
  const nextImgs = content.match(/\/_next\/image\?[^"'\s]+/g) || [];
  const directImgs = content.match(/src="\/media\/[^"]+"/g) || [];
  console.log(`--- ${name} ---`);
  console.log(`  File size: ${fs.statSync(filePath).size} bytes`);
  console.log(`  Remaining /_next/image URLs: ${nextImgs.length}`);
  console.log(`  Direct /media/... image tags: ${directImgs.length}`);
  if (directImgs.length > 0) {
    console.log(`  Sample direct img: ${directImgs[0]}`);
  }
}

checkFile('Home (en)', 'out/index.html');
checkFile('Home (ur)', 'out/ur/index.html');
checkFile('Management (en)', 'out/management/index.html');
checkFile('Management (ur)', 'out/ur/management/index.html');
checkFile('Doctors (en)', 'out/doctors/index.html');
checkFile('Career (en)', 'out/career/index.html');
checkFile('About (en)', 'out/about/index.html');

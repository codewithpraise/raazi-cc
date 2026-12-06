const https = require('https');

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    https.get(url, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, data }));
    }).on('error', reject);
  });
}

async function verify() {
  console.log('Verifying /doctors/qurat-ul-ain-radiology...');
  const rad = await fetchUrl('https://alkhidmat-raazi.vercel.app/doctors/qurat-ul-ain-radiology');
  console.log('Status:', rad.status);
  const re = /<img[^>]+src=["']([^"']+)["']/g;
  let match;
  const radImgs = [];
  while ((match = re.exec(rad.data)) !== null) radImgs.push(match[1]);
  console.log('Radiology Images:', radImgs.filter(s => s.includes('qurat') || s.includes('demi') || s.includes('r2.dev')));

  console.log('\nVerifying /doctors/qurat-ul-ain-peads...');
  const pead = await fetchUrl('https://alkhidmat-raazi.vercel.app/doctors/qurat-ul-ain-peads');
  console.log('Status:', pead.status);
  const peadImgs = [];
  while ((match = re.exec(pead.data)) !== null) peadImgs.push(match[1]);
  console.log('Peads Images:', peadImgs.filter(s => s.includes('qurat') || s.includes('demi') || s.includes('r2.dev')));
}

verify().catch(console.error);

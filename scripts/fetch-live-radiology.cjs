const https = require('https');

https.get('https://alkhidmat-raazi.vercel.app/doctors/qurat-ul-ain-radiology', res => {
  console.log('Status:', res.statusCode);
  console.log('Cache-control:', res.headers['cache-control']);
  console.log('X-Vercel-Cache:', res.headers['x-vercel-cache']);
  console.log('Age:', res.headers['age']);
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const re = /<img[^>]+src=["']([^"']+)["']/g;
    let match;
    const imgs = [];
    while ((match = re.exec(data)) !== null) {
      imgs.push(match[1]);
    }
    console.log('Images:', imgs.filter(s => s.includes('demi') || s.includes('qurat') || s.includes('r2.dev')));
  });
});


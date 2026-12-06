const https = require('https');

https.get('https://alkhidmat-raazi.vercel.app/about', (res) => {
  console.log('Status:', res.statusCode);
  console.log('Headers:', res.headers);
  res.resume();
});


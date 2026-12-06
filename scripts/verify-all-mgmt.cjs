const https = require('https');

https.get('https://alkhidmat-raazi.vercel.app/management', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const names = [
      'Syed Arshad Farooq',
      'Zia Ullah Chohan',
      'Dr Hassaan Zia',
      'Brig. (Retd) Dr. Asif Nawaz',
      'Gulzar Abbasi',
      'Brig. (Retd) Dr. Faheem Ahmed Subhani',
      'Sheikh Masood Ahmed',
      'Dr. Abdul Ghani Waseem'
    ];
    names.forEach(name => {
      const idx = data.indexOf(name);
      if (idx !== -1) {
        const slice = data.substring(Math.max(0, idx - 450), idx + 200);
        const hasCircle = slice.includes('rounded-full');
        const imgMatch = slice.match(/srcSet="([^"]+)"/);
        console.log(`${name}: ${hasCircle ? 'CIRCLE FRAME' : 'RECTANGLE/SQUARE FRAME'}`);
      } else {
        console.log(`${name}: NOT FOUND`);
      }
    });
  });
}).on('error', err => console.error(err));


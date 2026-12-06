const https = require('https');

function fetchUrl(url) {
  https.get(url, (res) => {
    console.log(url, '-> Status:', res.statusCode, res.headers.location || '');
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
      const nextUrl = res.headers.location.startsWith('http') ? res.headers.location : 'https://alkhidmat-raazi.vercel.app' + res.headers.location;
      fetchUrl(nextUrl);
      return;
    }
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      const abbasiIdx = data.indexOf('Gulzar Abbasi');
      if (abbasiIdx !== -1) {
        const slice = data.substring(Math.max(0, abbasiIdx - 500), abbasiIdx + 500);
        console.log('Gulzar Abbasi card context:\n', slice);
      } else {
        console.log('Gulzar Abbasi not found in final HTML');
      }
    });
  }).on('error', err => console.error(err));
}

fetchUrl('https://alkhidmat-raazi.vercel.app/management');

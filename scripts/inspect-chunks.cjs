const https = require('https');

https.get('https://alkhidmatraazi.com', (res) => {
  let data = '';
  res.on('data', c => data += c);
  res.on('end', () => {
    const scriptMatches = data.match(/src="(\/_next\/static\/[^"]+)"/g) || [];
    console.log('Script matches found in HTML:', scriptMatches.length);
    scriptMatches.forEach(s => console.log('Script:', s));

    // Also look for dynamic chunk manifest or webpack chunks
    const chunkMatches = data.match(/[0-9a-f]{16,}\.js/g) || [];
    console.log('Chunk hashes found in HTML:', chunkMatches.slice(0, 10));
  });
}).on('error', e => console.error(e));


const https = require('https');

https.get('https://alkhidmatraazi.com', (res) => {
  let data = '';
  res.on('data', c => data += c);
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    const imgTags = data.match(/<img[^>]+>/g) || [];
    console.log(`Total <img> tags: ${imgTags.length}`);
    imgTags.slice(0, 10).forEach(t => console.log('IMG:', t));
    
    // Check if next/image optimizer routes are used
    const nextImages = data.match(/\/_next\/image\?[^"'\s]+/g) || [];
    console.log(`\nNext.js Image Optimizer URLs: ${nextImages.length}`);
    nextImages.slice(0, 5).forEach(u => console.log('NEXT_IMG:', u));
  });
}).on('error', e => console.error('Fetch error:', e));


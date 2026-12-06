const https = require('https');

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        let redirectUrl = res.headers.location;
        if (redirectUrl.startsWith('/')) {
          redirectUrl = 'https://alkhidmat-raazi.vercel.app' + redirectUrl;
        }
        console.log(`Following redirect (${res.statusCode}) to:`, redirectUrl);
        return resolve(fetchUrl(redirectUrl));
      }
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

async function verify() {
  console.log('Fetching https://alkhidmat-raazi.vercel.app/doctors ...');
  const html = await fetchUrl('https://alkhidmat-raazi.vercel.app/doctors');
  
  console.log('Page length:', html.length);
  
  // Check Section 1 header
  const hasConsultantsSection = html.includes('Consultants</h2>') || html.includes('>Consultants<');
  console.log('Has Section 1 (Consultants):', hasConsultantsSection);
  
  // Check Section 2 header
  const hasOtherConsultantsSection = html.includes('Other Consultants</h2>') || html.includes('>Other Consultants<');
  console.log('Has Section 2 (Other Consultants):', hasOtherConsultantsSection);

  // Check doctors
  for (const name of ['Dr Sadia Ahmed', 'Dr Shazia Tabassum', 'Dr Afia Ayub', 'Dr Waseem Sajjad', 'Dr Haroon Rashid']) {
    console.log(`Contains "${name}":`, html.includes(name));
  }

  // Check card images in HTML
  for (const card of [
    'dr-sadia-ahmed-card.jpg',
    'dr-shazia-tabassum-card.jpg',
    'dr-afia-ayub-card.jpg',
    'dr-waseem-sajjad-card.jpg'
  ]) {
    console.log(`Contains card image "${card}":`, html.includes(card));
  }

  // Check portrait of Dr Sadia Ahmed
  console.log('Contains portrait "dr-sadia-ahmed.webp":', html.includes('dr-sadia-ahmed.webp'));
}

verify().catch(console.error);

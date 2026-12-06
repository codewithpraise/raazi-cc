async function test() {
  const fetch = (await import('node-fetch')).default || globalThis.fetch;
  
  const rad = await fetch('https://alkhidmat-raazi.vercel.app/en/doctors/qurat-ul-ain-radiology');
  const radHtml = await rad.text();
  const radImgs = radHtml.match(/<img[^>]+src="([^">]+)"/g) || [];
  console.log('--- Radiology images on live site ---');
  radImgs.forEach(img => {
    if (img.includes('doctor') || img.includes('demi') || img.includes('qurat') || img.includes('portrait')) console.log(img);
  });

  const pead = await fetch('https://alkhidmat-raazi.vercel.app/en/doctors/qurat-ul-ain-peads');
  const peadHtml = await pead.text();
  const peadImgs = peadHtml.match(/<img[^>]+src="([^">]+)"/g) || [];
  console.log('--- Peads images on live site ---');
  peadImgs.forEach(img => {
    if (img.includes('doctor') || img.includes('demi') || img.includes('qurat') || img.includes('portrait')) console.log(img);
  });
}
test();


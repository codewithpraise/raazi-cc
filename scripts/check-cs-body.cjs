const BASE_URL = 'https://alkhidmat-raazi.vercel.app';

async function checkBody() {
  const r = await fetch(`${BASE_URL}/admin/content-studio`);
  const text = await r.text();
  console.log('Status:', r.status);
  console.log('HTML preview:', text.slice(0, 500));
}

checkBody();


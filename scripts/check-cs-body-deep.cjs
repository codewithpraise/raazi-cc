const BASE_URL = 'https://alkhidmat-raazi.vercel.app';

async function checkBody() {
  const r = await fetch(`${BASE_URL}/admin/content-studio`);
  const text = await r.text();
  console.log('Includes Website Content Studio:', text.includes('Website Content Studio'));
  console.log('Includes Doctor Schedule Manager:', text.includes('Doctor Schedule Manager'));
  console.log('Includes Dashboard:', text.includes('Dashboard'));
  console.log('Includes Collections:', text.includes('Collections'));
  console.log('Includes login form:', text.includes('Login') || text.includes('Sign In'));
}

checkBody();


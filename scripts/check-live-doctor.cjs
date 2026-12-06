async function test() {
  const r1 = await fetch('https://alkhidmat-raazi.vercel.app/doctors/qurat-ul-ain-radiology');
  const t1 = await r1.text();
  console.log('qurat-ul-ain-radiology status:', r1.status);
  const m1 = t1.match(/<img[^>]+src="([^">]+)"/g);
  console.log('Images on radiology doctor page:', m1?.slice(0, 8));

  const r2 = await fetch('https://alkhidmat-raazi.vercel.app/doctors/qurat-ul-ain-peads');
  const t2 = await r2.text();
  console.log('qurat-ul-ain-peads status:', r2.status);
  const m2 = t2.match(/<img[^>]+src="([^">]+)"/g);
  console.log('Images on peads doctor page:', m2?.slice(0, 8));

  const r3 = await fetch('https://alkhidmat-raazi.vercel.app/doctor-timings');
  const t3 = await r3.text();
  console.log('doctor-timings status:', r3.status);
  const quratMatches = [...t3.matchAll(/Qurat[^<]*/gi)].map(m => m[0]);
  console.log('Qurat in doctor-timings:', quratMatches);

  const r4 = await fetch('https://alkhidmat-raazi.vercel.app/api/admin/content-studio');
  const d4 = await r4.json().catch(() => null);
  console.log('CMS studio data doctorsList count:', d4?.doctorsList?.length);
  if (d4?.doctorsList) {
    const qDocs = d4.doctorsList.filter(d => (d.name || '').includes('Qurat') || (d.slug || '').includes('qurat'));
    console.log('Qurat in CMS studio data:', JSON.stringify(qDocs.map(d => ({ id: d.id, slug: d.slug, name: d.name, imageUrl: d.imageUrl, portraitUrl: d.portraitUrl, cardImageUrl: d.cardImageUrl })), null, 2));
  }
}
test().catch(console.error);

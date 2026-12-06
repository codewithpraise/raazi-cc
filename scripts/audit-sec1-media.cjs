const path = require('path');
const fs = require('fs');
const base = path.join(__dirname, '..');
const { DOCTORS_DATA } = require(path.join(base, 'src/lib/data/doctors.ts'));
const { hasDoctorPhoto, hasDoctorCardImage, DOCTOR_CARD_MAP } = require(path.join(base, 'src/lib/data/doctor-card-map.ts'));

console.log('Auditing all 110 photographed doctors for exact file existence:');

const sec1 = DOCTORS_DATA.filter(d => !d.isAdditionalConsultant && (hasDoctorPhoto(d) || hasDoctorCardImage(d)));
console.log('sec1 count:', sec1.length);

let missingPortraits = [];
let missingCards = [];

for (const d of sec1) {
  // Check portrait
  const p = d.portraitUrl || d.imageUrl;
  if (!p || p.includes('demi') || p.includes('avatar')) {
    missingPortraits.push({ slug: d.slug, name: d.name, portrait: p });
  } else {
    const filename = p.split('/').pop().replace(/\.(webp|png|jpg|jpeg)$/i, '.webp');
    const exists = fs.existsSync(path.join(base, 'public/media/doctors/portraits-normalized', filename)) ||
                   fs.existsSync(path.join(base, 'public/media/doctors/portraits', p.split('/').pop()));
    if (!exists) {
      missingPortraits.push({ slug: d.slug, name: d.name, portrait: p, reason: 'File does not exist on disk' });
    }
  }

  // Check card
  const c = d.cardImageUrl || DOCTOR_CARD_MAP[d.slug];
  if (!c) {
    missingCards.push({ slug: d.slug, name: d.name, reason: 'No card mapped' });
  } else {
    const filename = c.split('/').pop();
    const exists = fs.existsSync(path.join(base, 'public/media/doctors/cards', filename));
    if (!exists) {
      missingCards.push({ slug: d.slug, name: d.name, card: c, reason: 'File does not exist on disk' });
    }
  }
}

console.log('Missing portraits in sec1:', missingPortraits);
console.log('Missing cards in sec1:', missingCards);

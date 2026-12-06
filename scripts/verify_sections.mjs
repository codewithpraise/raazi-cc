import { DOCTORS_DATA } from '../src/lib/data/doctors.ts';
import { hasDoctorPhoto } from '../src/lib/data/doctor-card-map.ts';

console.log('Total Doctors:', DOCTORS_DATA.length);

const photographedDoctors = DOCTORS_DATA.filter(hasDoctorPhoto);
const hodsWithPhoto = photographedDoctors.filter(d => d.isHOD);
const nonHodsWithPhoto = photographedDoctors
  .filter(d => !d.isHOD)
  .sort((a, b) => a.displayNameEn.localeCompare(b.displayNameEn));

const homepage8 = [...hodsWithPhoto, ...nonHodsWithPhoto].slice(0, 8);

console.log('\n--- HOMEPAGE 8 CARDS ---');
homepage8.forEach((doc, idx) => {
  console.log(`${idx + 1}. ${doc.displayNameEn} (${doc.displaySpecialtyEn}) | isHOD: ${doc.isHOD} | portrait: ${doc.portraitUrl}`);
});

const section1 = photographedDoctors.sort((a, b) => a.displayNameEn.localeCompare(b.displayNameEn));
const section2 = DOCTORS_DATA.filter(d => !hasDoctorPhoto(d)).sort((a, b) => a.displayNameEn.localeCompare(b.displayNameEn));

console.log(`\nSection 1 (With real photo): ${section1.length}`);
console.log(`Section 2 (Silhouette / additional): ${section2.length}`);

const rukhsana = section2.find(d => d.slug.includes('rukhsana'));
console.log(`\nDr. Rukhsana Afridi in Section 2: ${Boolean(rukhsana)}`);
if (rukhsana) {
  console.log(`  Name: ${rukhsana.displayNameEn}`);
  console.log(`  Visiting Note: ${rukhsana.visitingNote}`);
  console.log(`  Portrait: ${rukhsana.portraitUrl}`);
}

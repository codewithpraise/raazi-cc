const { DOCTORS_DATA } = require('../src/lib/data/doctors.ts');

const radio = DOCTORS_DATA.find(d => d.slug === 'qurat-ul-ain-radiology');
console.log('Static Doctor Qurat Ul Ain Radiology in DOCTORS_DATA:', {
  slug: radio?.slug,
  name: radio?.name,
  gender: radio?.gender,
  hasImage: radio?.hasImage,
  imageUrl: radio?.imageUrl,
  portraitUrl: radio?.portraitUrl,
});

const peads = DOCTORS_DATA.find(d => d.slug === 'qurat-ul-ain-peads');
console.log('Static Doctor Qurat Ul Ain Peads in DOCTORS_DATA:', {
  slug: peads?.slug,
  name: peads?.name,
  gender: peads?.gender,
  hasImage: peads?.hasImage,
  imageUrl: peads?.imageUrl,
  portraitUrl: peads?.portraitUrl,
});


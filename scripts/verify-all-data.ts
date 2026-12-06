import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DOCTORS_DATA, getAllDoctors } from '../src/lib/data/doctors';
import { CAMPUS_BLOCKS } from '../src/lib/data/locations';

const errors: string[] = [];
const warnings: string[] = [];

function assert(condition: any, message: string) {
  if (!condition) {
    errors.push(message);
    console.error(`❌ FAIL: ${message}`);
  } else {
    console.log(`✅ PASS: ${message}`);
  }
}

console.log('\n======================================================');
console.log('1. VERIFYING DOCTOR COUNTS & UNIQUE IDENTIFIERS');
console.log('======================================================');

const totalDoctors = DOCTORS_DATA.length;
assert(totalDoctors === 153, `Doctor count must be exactly 153 (found: ${totalDoctors})`);

const idSet = new Set();
const duplicateIds = [];
for (const doc of DOCTORS_DATA) {
  if (idSet.has(doc.id)) {
    duplicateIds.push(doc.id);
  }
  idSet.add(doc.id);
}
assert(duplicateIds.length === 0, `No duplicate doctor IDs (duplicates: ${duplicateIds.join(', ')})`);

const slugSet = new Set();
const duplicateSlugs = [];
for (const doc of DOCTORS_DATA) {
  if (slugSet.has(doc.slug)) {
    duplicateSlugs.push(doc.slug);
  }
  slugSet.add(doc.slug);
}
assert(duplicateSlugs.length === 0, `No duplicate doctor slugs (duplicates: ${duplicateSlugs.join(', ')})`);

console.log('\n======================================================');
console.log('2. VERIFYING DUPLICATE-NAME DOCTORS HAVE UNIQUE RECORDS');
console.log('======================================================');

const abdulManans = DOCTORS_DATA.filter(d => d.displayNameEn.toLowerCase().includes('abdul manan'));
assert(abdulManans.length === 2, `Expected 2 Abdul Manan records (found ${abdulManans.length})`);
if (abdulManans.length === 2 && abdulManans[0] && abdulManans[1]) {
  assert(abdulManans[0].id !== abdulManans[1].id, 'Abdul Manan records have distinct IDs');
  assert(abdulManans[0].slug !== abdulManans[1].slug, 'Abdul Manan records have distinct slugs');
  assert(abdulManans[0].specialty !== abdulManans[1].specialty, 'Abdul Manan records have distinct specialties');
}

const quratUlAins = DOCTORS_DATA.filter(d => d.displayNameEn.toLowerCase().includes('qurat ul ain'));
assert(quratUlAins.length === 2, `Expected 2 Qurat Ul Ain records (found ${quratUlAins.length})`);
if (quratUlAins.length === 2 && quratUlAins[0] && quratUlAins[1]) {
  assert(quratUlAins[0].id !== quratUlAins[1].id, 'Qurat Ul Ain records have distinct IDs');
  assert(quratUlAins[0].slug !== quratUlAins[1].slug, 'Qurat Ul Ain records have distinct slugs');
  assert(quratUlAins[0].specialty !== quratUlAins[1].specialty, 'Qurat Ul Ain records have distinct specialties');
}

console.log('\n======================================================');
console.log('3. VERIFYING EXCLUDED DOCTORS (VISITING / LEFT)');
console.log('======================================================');

const rukhsana = DOCTORS_DATA.find(d => 
  d.id === 'doc-rukhsana-afridi' || 
  d.slug.includes('rukhsana-afridi') || 
  d.displayNameEn.toLowerCase().includes('rukhsana afridi')
);
assert(!rukhsana, 'Dr Rukhsana Afridi MUST NOT be in active doctors (Visiting surgeon)');

console.log('\n======================================================');
console.log('4. VERIFYING CLIENT-CONFIRMED PATCH A-F RESOLUTIONS');
console.log('======================================================');

// A.1 Dr Wasiq Hassan
const wasiq = DOCTORS_DATA.find(d => d.id === 'doc-wasiq-hassan');
assert(!!wasiq, 'Dr Wasiq Hassan must exist in active directory');
if (wasiq) {
  assert(wasiq.displayDaysEn === 'Mon to Fri', `Dr Wasiq Hassan days: expected 'Mon to Fri', got '${wasiq.displayDaysEn}'`);
  assert(wasiq.displayTimingsEn === '8:00 PM – 9:00 PM', `Dr Wasiq Hassan timings: expected '8:00 PM – 9:00 PM', got '${wasiq.displayTimingsEn}'`);
}

// A.2 Dr Waseem Sajjad
const waseem = DOCTORS_DATA.find(d => d.id === 'doc-waseem-sajjad');
assert(!!waseem, 'Dr Waseem Sajjad must exist in active directory');
if (waseem) {
  assert(waseem.displayDaysEn === 'Mon to Sat', `Dr Waseem Sajjad days: expected 'Mon to Sat', got '${waseem.displayDaysEn}'`);
  assert(waseem.displayTimingsEn === '6:00 PM – 8:00 PM', `Dr Waseem Sajjad timings: expected '6:00 PM – 8:00 PM', got '${waseem.displayTimingsEn}'`);
}

// A.3 Dr Bushra Shaheen
const bushra = DOCTORS_DATA.find(d => d.id === 'doc-bushra-shaheen');
assert(!!bushra, 'Dr Bushra Shaheen must exist in active directory');
if (bushra) {
  assert(bushra.displayDaysEn === 'Mon to Sat except Fri', `Dr Bushra Shaheen days: expected 'Mon to Sat except Fri', got '${bushra.displayDaysEn}'`);
  assert(bushra.displayTimingsEn === '2:00 PM – 5:00 PM', `Dr Bushra Shaheen timings: expected '2:00 PM – 5:00 PM', got '${bushra.displayTimingsEn}'`);
}

// A.4 Dr Lubna Meraj Chaudhary
const lubna = DOCTORS_DATA.find(d => d.id === 'doc-lubna-meraj-chaudhary');
assert(!!lubna, 'Dr Lubna Meraj Chaudhary must exist in active directory');
if (lubna) {
  assert(lubna.displayQualification === 'M.B.B.S, M.C.P.S (Medicine), F.C.P.S (Medicine)', `Dr Lubna qualifications: expected 'M.B.B.S, M.C.P.S (Medicine), F.C.P.S (Medicine)', got '${lubna.displayQualification}'`);
  assert(lubna.displayDaysEn === 'Mon to Fri', `Dr Lubna days: expected 'Mon to Fri', got '${lubna.displayDaysEn}'`);
  assert(lubna.displayTimingsEn === '2:00 PM – 4:00 PM', `Dr Lubna timings: expected '2:00 PM – 4:00 PM', got '${lubna.displayTimingsEn}'`);
  assert(lubna.displayLocationCode === 'R-9', `Dr Lubna location: expected 'R-9', got '${lubna.displayLocationCode}'`);
  assert(lubna.imageUrl === '/media/doctors/portraits/dr-lubna-miraj.webp', `Dr Lubna portrait image url: got '${lubna.imageUrl}'`);
  assert(lubna.cardImageUrl === '/media/doctors/cards/dr-lubna-meraj-card.jpg', `Dr Lubna card image url: got '${lubna.cardImageUrl}'`);
  assert(lubna.hasImage === true, 'Dr Lubna hasImage must be true');

  const portraitExists = lubna.imageUrl ? fs.existsSync(path.join('public', lubna.imageUrl)) : false;
  assert(portraitExists, `Dr Lubna portrait file exists on disk: public${lubna.imageUrl}`);
  const cardExists = lubna.cardImageUrl ? fs.existsSync(path.join('public', lubna.cardImageUrl)) : false;
  assert(cardExists, `Dr Lubna card file exists on disk: public${lubna.cardImageUrl}`);
}

// A.5 Dr Mudassira Zahid (Block R-10)
const mudassira = DOCTORS_DATA.find(d => d.id === 'doc-mudassira-zahid');
assert(!!mudassira, 'Dr Mudassira Zahid must exist in active directory');
if (mudassira) {
  assert(mudassira.displayDaysEn === 'Mon to Sat', `Dr Mudassira Zahid days: expected 'Mon to Sat', got '${mudassira.displayDaysEn}'`);
  assert(mudassira.displayTimingsEn === '2:00 PM – 4:00 PM', `Dr Mudassira Zahid timings: expected '2:00 PM – 4:00 PM', got '${mudassira.displayTimingsEn}'`);
  assert(mudassira.displayLocationCode === 'R-10', `Dr Mudassira Zahid location: expected 'R-10', got '${mudassira.displayLocationCode}'`);
  assert(typeof mudassira.mapUrl === 'string' && (mudassira.mapUrl.includes('google.com/maps') || mudassira.mapUrl.includes('maps.app.goo.gl')), 'Dr Mudassira Zahid mapUrl must be valid Google Maps URL');
}

// A.6 Dr Jais Kumar (Block R-10)
const jais = DOCTORS_DATA.find(d => d.id === 'doc-jais-kumar');
assert(!!jais, 'Dr Jais Kumar must exist in active directory');
if (jais) {
  assert(jais.displayDaysEn === 'Mon to Sat', `Dr Jais Kumar days: expected 'Mon to Sat', got '${jais.displayDaysEn}'`);
  assert(jais.displayTimingsEn === '9:00 PM – 10:00 PM', `Dr Jais Kumar timings: expected '9:00 PM – 10:00 PM', got '${jais.displayTimingsEn}'`);
  assert(jais.displayLocationCode === 'R-10', `Dr Jais Kumar location: expected 'R-10', got '${jais.displayLocationCode}'`);
  assert(typeof jais.mapUrl === 'string' && (jais.mapUrl.includes('google.com/maps') || jais.mapUrl.includes('maps.app.goo.gl')), 'Dr Jais Kumar mapUrl must be valid Google Maps URL');
}

// A.7 Dr Mudassar Murtaza Cheema (Block R-10)
const cheema = DOCTORS_DATA.find(d => d.id === 'doc-mudassar-murtaza-cheema');
assert(!!cheema, 'Dr Mudassar Murtaza Cheema must exist in active directory');
if (cheema) {
  assert(cheema.displayDaysEn === 'Thu & Sat', `Dr Mudassar Cheema days: expected 'Thu & Sat', got '${cheema.displayDaysEn}'`);
  assert(cheema.displayTimingsEn === '7:00 PM – 10:00 PM', `Dr Mudassar Cheema timings: expected '7:00 PM – 10:00 PM', got '${cheema.displayTimingsEn}'`);
  assert(cheema.displayLocationCode === 'R-10', `Dr Mudassar Cheema location: expected 'R-10', got '${cheema.displayLocationCode}'`);
  assert(typeof cheema.mapUrl === 'string' && (cheema.mapUrl.includes('google.com/maps') || cheema.mapUrl.includes('maps.app.goo.gl')), 'Dr Mudassar Cheema mapUrl must be valid Google Maps URL');
}

// A.8 Dr Naveed Sarwar (Block R-11, mapUrl null)
const naveed = DOCTORS_DATA.find(d => d.id === 'doc-naveed-sarwar');
assert(!!naveed, 'Dr Naveed Sarwar must exist in active directory');
if (naveed) {
  assert(naveed.displayDaysEn === 'Mon to Fri', `Dr Naveed Sarwar days: expected 'Mon to Fri', got '${naveed.displayDaysEn}'`);
  assert(naveed.displayTimingsEn === '4:00 PM – 6:00 PM', `Dr Naveed Sarwar timings: expected '4:00 PM – 6:00 PM', got '${naveed.displayTimingsEn}'`);
  assert(naveed.displayLocationCode === 'R-11', `Dr Naveed Sarwar location: expected 'R-11', got '${naveed.displayLocationCode}'`);
  assert(naveed.mapUrl === null, `Dr Naveed Sarwar mapUrl MUST be null for R-11 (got: ${naveed.mapUrl})`);
}

// Asif Rasheed Rana (Block R-11, mapUrl null)
const asif = DOCTORS_DATA.find(d => d.id === 'doc-asif-rasheed-rana');
assert(!!asif, 'Asif Rasheed Rana must exist in active directory');
if (asif) {
  assert(asif.displayLocationCode === 'R-11', `Asif Rasheed Rana location: expected 'R-11', got '${asif.displayLocationCode}'`);
  assert(asif.mapUrl === null, `Asif Rasheed Rana mapUrl MUST be null for R-11 (got: ${asif.mapUrl})`);
}

console.log('\n======================================================');
console.log('5. VERIFYING R-11 CONFIGURATION IN LOCATIONS');
console.log('======================================================');

const r11Location = CAMPUS_BLOCKS.find(l => l.id === 'block-r11');
assert(!!r11Location, 'Block R-11 exists in CAMPUS_BLOCKS');
if (r11Location) {
  assert(!r11Location.mapsUrl || r11Location.mapsUrl === '', `Block R-11 must have NO google maps link (got: '${r11Location.mapsUrl}')`);
}

console.log('\n======================================================');
console.log('6. VERIFYING FIELD COMPLETENESS FOR ALL 153 DOCTORS');
console.log('======================================================');

let incompleteCount = 0;
for (const doc of DOCTORS_DATA) {
  const missing = [];
  if (!doc.id) missing.push('id');
  if (!doc.slug) missing.push('slug');
  if (!doc.displayName || !doc.displayNameEn || !doc.displayNameUr) missing.push('displayName(s)');
  if (!doc.displaySpecialty || !doc.displaySpecialtyEn || !doc.displaySpecialtyUr) missing.push('displaySpecialty(s)');
  if (!doc.displayQualification) missing.push('displayQualification');
  if (!doc.displayDays || !doc.displayDaysEn || !doc.displayDaysUr) missing.push('displayDays(s)');
  if (!doc.displayTimings || !doc.displayTimingsEn || !doc.displayTimingsUr) missing.push('displayTimings(s)');
  if (!doc.displayLocationName || !doc.displayLocationNameUr) missing.push('locationName');
  if (doc.displayLocationCode === null && !doc.displayLocationName.includes('Location to be confirmed')) {
    missing.push('unassignedLocationFormatting');
  }
  if (!doc.imageUrl) missing.push('imageUrl');
  
  if (missing.length > 0) {
    incompleteCount++;
    errors.push(`Doctor ${doc.id} missing fields: ${missing.join(', ')}`);
  }
}
assert(incompleteCount === 0, `All 153 doctors have complete core fields (incomplete: ${incompleteCount})`);

console.log('\n======================================================');
console.log('7. VERIFYING IMAGE PATHS ON DISK FOR CUSTOM PORTRAITS');
console.log('======================================================');

let missingImages = 0;
for (const doc of DOCTORS_DATA) {
  if (doc.imageUrl && doc.imageUrl !== '/media/doctors/portraits/default-avatar.webp') {
    const filePath = path.join('public', doc.imageUrl);
    if (!fs.existsSync(filePath)) {
      missingImages++;
      errors.push(`Doctor ${doc.id} image not found on disk: ${filePath}`);
    }
  }
  if (doc.cardImageUrl) {
    const cardPath = path.join('public', doc.cardImageUrl);
    if (!fs.existsSync(cardPath)) {
      missingImages++;
      errors.push(`Doctor ${doc.id} card image not found on disk: ${cardPath}`);
    }
  }
}
assert(missingImages === 0, `All referenced custom portrait and card images exist on disk (missing: ${missingImages})`);

console.log('\n======================================================');
console.log('8. CODEBASE SCAN FOR FORBIDDEN / BANNED STRINGS & REDUNDANCIES');
console.log('======================================================');

function walkDir(dir: string, fileList: string[] = []): string[] {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (file === 'node_modules' || file === '.next' || file === '.git' || file === 'audit-temp') continue;
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      walkDir(fullPath, fileList);
    } else if (/\.(ts|tsx|js|jsx|json|md|html)$/.test(file)) {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

const allCodeFiles = walkDir('src');

// Check 1: Typos
let typoAnesthesiist = 0;
let typoRaziNaal = 0;
for (const f of allCodeFiles) {
  const content = fs.readFileSync(f, 'utf8');
  if (content.includes('Anesthesiist')) typoAnesthesiist++;
  if (content.includes('Razi Naal')) typoRaziNaal++;
}
assert(typoAnesthesiist === 0, `No 'Anesthesiist' typos in src/ (found in ${typoAnesthesiist} files)`);
assert(typoRaziNaal === 0, `No 'Razi Naal' typos in src/ (found in ${typoRaziNaal} files)`);

// Check 2: Banned account 0218-0101827411 (or 02180101827411)
let bannedAccountFound = 0;
for (const f of allCodeFiles) {
  const content = fs.readFileSync(f, 'utf8');
  if (content.includes('02180101827411') || content.includes('0218-0101827411')) {
    bannedAccountFound++;
    errors.push(`Banned account number found in file: ${f}`);
  }
}
assert(bannedAccountFound === 0, `No banned bank account numbers in src/ (found in ${bannedAccountFound} files)`);

// Check 3: Doctor count badges in UI
let doctorCountMentions = 0;
for (const f of allCodeFiles) {
  const content = fs.readFileSync(f, 'utf8');
  if (content.includes('153 Verified Consultants') || 
      content.includes('154 Verified Consultants') || 
      content.includes('153 Doctors') ||
      content.includes('154 Doctors') ||
      content.includes('153 Consultants') ||
      content.includes('154 Consultants')) {
    doctorCountMentions++;
    errors.push(`Hardcoded doctor count badge found in: ${f}`);
  }
}
assert(doctorCountMentions === 0, `No hardcoded doctor count badges in UI (found in ${doctorCountMentions} files)`);

console.log('\n======================================================');
console.log('9. VERIFYING CSV & REPORT AMBIGUITY REGISTERS');
console.log('======================================================');

const csvPath = path.resolve('../CLIENT_DATA_CONFIRMATION_REQUIRED.csv');
assert(fs.existsSync(csvPath), `CLIENT_DATA_CONFIRMATION_REQUIRED.csv exists at ${csvPath}`);
if (fs.existsSync(csvPath)) {
  const csvContent = fs.readFileSync(csvPath, 'utf8');
  const unresolvedInCsv = (csvContent.match(/Pending Hospital Confirmation/g) || []).length;
  assert(unresolvedInCsv === 0, `All items in CLIENT_DATA_CONFIRMATION_REQUIRED.csv are resolved (found ${unresolvedInCsv} pending)`);
}

const reportPath = path.resolve('REPORT.md');
assert(fs.existsSync(reportPath), `REPORT.md exists at ${reportPath}`);
if (fs.existsSync(reportPath)) {
  const reportContent = fs.readFileSync(reportPath, 'utf8');
  assert(reportContent.includes('153 active consultants'), 'REPORT.md reflects 153 active consultants');
  assert(reportContent.includes('386 static routes total'), 'REPORT.md reflects 386 static routes');
}

console.log('\n======================================================');
console.log('VERIFICATION SUMMARY');
console.log('======================================================');
console.log(`Total Errors: ${errors.length}`);
console.log(`Total Warnings: ${warnings.length}`);

if (errors.length > 0) {
  console.error('\nFAILURES DETECTED:');
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
} else {
  console.log('\n🎉 ALL DATA STRICTLY AND PERFECTLY VERIFIED. ZERO ERRORS FOUND!');
  process.exit(0);
}

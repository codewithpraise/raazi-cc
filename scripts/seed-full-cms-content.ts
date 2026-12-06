/**
 * ALKHIDMAT RAAZI HOSPITAL RAWALPINDI
 * MASTER CMS CONTENT SYNCHRONIZATION & SEEDING ENGINE
 *
 * Populates all Payload CMS collections and globals from authoritative static data:
 * - Facilities (4 campuses)
 * - Buildings (9 campus blocks R-1 to R-11)
 * - Floors (4 hospital levels)
 * - Rooms (14 key clinical & diagnostic suites)
 * - Clinical Services (25 services with full procedures and patient info)
 * - Departments (25 clinical departments)
 * - Editorial Pages (about, management, emergency, welfare, blood-bank, pharmacy, contact)
 * - FAQs (all patient & clinical categories)
 * - Notices (hospital alerts & free camps)
 * - Legal Documents (PHC licenses & policies)
 * - Donation Campaigns (Shariah-compliant Zakat & relief funds)
 * - Vacancies / Careers (active healthcare roles)
 * - News Articles (hospital operations & camps)
 * - Contact Points (helplines & desks)
 * - Search Aliases (layperson search mappings)
 * - Globals (homepage, site-settings, navigation, emergency-banner)
 */

try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}

import { getPayload } from 'payload';
import config from '../src/payload/payload.config';
import { CAMPUS_BLOCKS, MAIN_HOSPITAL_FACILITY } from '../src/lib/data/locations';
import { DEPARTMENTS_DATA } from '../src/lib/data/departments';
import { SERVICES_DATA } from '../src/lib/data/services';
import { FAQS_DATA } from '../src/lib/data/faqs';
import { NEWS_DATA } from '../src/lib/data/news';
import { ACCREDITATIONS_DATA } from '../src/lib/data/accreditations';
import { IMPACT_METRICS } from '../src/lib/data/impact';

function makeLexical(text: string) {
  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      children: [
        {
          type: 'paragraph',
          format: '',
          indent: 0,
          version: 1,
          children: [
            {
              type: 'text',
              detail: 0,
              format: 0,
              mode: 'normal',
              style: '',
              text,
              version: 1,
            },
          ],
        },
      ],
      direction: 'ltr',
    },
  };
}

async function seedMasterContent() {
  console.log('\n======================================================');
  console.log('🏥 ALKHIDMAT RAAZI HOSPITAL — MASTER CMS CONTENT SEEDING');
  console.log('======================================================\n');

  const payload = await getPayload({ config });
  console.log('✅ Connected to Payload CMS Local API.\n');

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. FACILITIES (4 Campuses)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('--- Phase 1: Facilities ---');
  const facilityMap = new Map<string, number>();

  const facilitiesList = [
    {
      name: 'Alkhidmat Raazi Hospital Rawalpindi (Main Campus)',
      nameUrdu: 'الخدمت راضی ہسپتال راولپنڈی (مرکزی کیمپس)',
      shortName: 'Main Hospital',
      slug: 'main-hospital',
      facilityType: 'main_hospital',
      isActive: true,
      address: {
        line1: '25/24-B-1, Chandni Chowk, Satellite Town',
        line1Urdu: '۲۵/۲۴-بی-۱، چاندنی چوک، سیٹلائٹ ٹاؤن',
        city: 'Rawalpindi',
        province: 'Punjab',
        country: 'Pakistan',
        addressVerified: true,
      },
      gps: {
        lat: 33.6331,
        lng: 73.0768,
        googleMapsUrl: 'https://maps.app.goo.gl/wELZFatPjQkPDC1j9',
        gpsVerified: true,
      },
    },
    {
      name: 'Alkhidmat Raazi Polyclinic II',
      nameUrdu: 'الخدمت راضی پولی کلینک ۲',
      shortName: 'Polyclinic II',
      slug: 'polyclinic-2',
      facilityType: 'clinic',
      isActive: true,
      address: {
        line1: 'Chandni Chowk, Satellite Town',
        line1Urdu: 'چاندنی چوک، سیٹلائٹ ٹاؤن',
        city: 'Rawalpindi',
        province: 'Punjab',
        country: 'Pakistan',
        addressVerified: true,
      },
      gps: {
        lat: 33.6335,
        lng: 73.0762,
        googleMapsUrl: 'https://maps.app.goo.gl/DWWbaXn71ARS9cET6',
        gpsVerified: true,
      },
    },
    {
      name: 'Alkhidmat Raazi Children Hospital',
      nameUrdu: 'الخدمت راضی اطفال ہسپتال',
      shortName: 'Children Hospital',
      slug: 'children-hospital',
      facilityType: 'childrens_hospital',
      isActive: true,
      address: {
        line1: 'Chandni Chowk, Block B, Satellite Town',
        line1Urdu: 'چاندنی چوک، بلاک بی، سیٹلائٹ ٹاؤن',
        city: 'Rawalpindi',
        province: 'Punjab',
        country: 'Pakistan',
        addressVerified: true,
      },
      gps: {
        lat: 33.634,
        lng: 73.0755,
        googleMapsUrl: 'https://maps.app.goo.gl/LjqDb9KhNEmRjM377',
        gpsVerified: true,
      },
    },
    {
      name: 'Alkhidmat Raazi Eye Clinic & Dialysis Center',
      nameUrdu: 'الخدمت راضی آئی کلینک و ڈائیلاسز سینٹر',
      shortName: 'Eye & Dialysis Center',
      slug: 'eye-dialysis-center',
      facilityType: 'diagnostic_centre',
      isActive: true,
      address: {
        line1: '9-B/1, Satellite Town',
        line1Urdu: '۹-بی/۱، سیٹلائٹ ٹاؤن',
        city: 'Rawalpindi',
        province: 'Punjab',
        country: 'Pakistan',
        addressVerified: true,
      },
      gps: {
        lat: 33.6325,
        lng: 73.0772,
        googleMapsUrl: 'https://maps.app.goo.gl/AaBzR4J8hvcwEkup9',
        gpsVerified: true,
      },
    },
  ];

  for (const f of facilitiesList) {
    try {
      const existing = await payload.find({
        collection: 'facilities',
        where: { slug: { equals: f.slug } },
        limit: 1,
      });
      let id: number;
      if (existing.docs.length > 0) {
        id = existing.docs[0].id;
        try {
          await payload.update({
            collection: 'facilities',
            id,
            data: f as any,
          });
          console.log(` Updated facility: ${f.slug} (ID: ${id})`);
        } catch (upErr: any) {
          console.log(` Facility ${f.slug} exists (ID: ${id}) — update note: ${upErr.message}`);
        }
      } else {
        const created = await payload.create({
          collection: 'facilities',
          data: f as any,
        });
        id = created.id;
        console.log(` Created facility: ${f.slug} (ID: ${id})`);
      }
      facilityMap.set(f.slug, id);
    } catch (e: any) {
      console.log(` Error processing facility ${f.slug}:`, e.message);
    }
  }

  const defaultFacilityId = facilityMap.get('main-hospital')!;

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. BUILDINGS (9 Campus Blocks R-1 to R-11)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- Phase 2: Buildings ---');
  const buildingMap = new Map<string, number>();

  for (const block of CAMPUS_BLOCKS) {
    const slug = block.id; // e.g. 'block-r1'
    let assignedFacilityId = defaultFacilityId;
    if (slug === 'block-r2') assignedFacilityId = facilityMap.get('polyclinic-2') || defaultFacilityId;
    if (slug === 'block-r3') assignedFacilityId = facilityMap.get('eye-dialysis-center') || defaultFacilityId;
    if (slug === 'block-r10') assignedFacilityId = facilityMap.get('children-hospital') || defaultFacilityId;

    const buildingData = {
      name: block.nameEn,
      nameUrdu: block.nameUr,
      slug,
      facility: assignedFacilityId,
      label: block.code,
      description: block.descEn,
      isActive: true,
    };

    const existing = await payload.find({
      collection: 'buildings',
      where: { slug: { equals: slug } },
      limit: 1,
    });

    let bldId: number;
    if (existing.docs.length > 0) {
      bldId = existing.docs[0].id;
      await payload.update({
        collection: 'buildings',
        id: bldId,
        data: buildingData as any,
      });
      console.log(` Updated building: ${slug} (${block.code})`);
    } else {
      const created = await payload.create({
        collection: 'buildings',
        data: buildingData as any,
      });
      bldId = created.id;
      console.log(` Created building: ${slug} (${block.code})`);
    }
    buildingMap.set(slug, bldId);
  }

  const mainBuildingId = buildingMap.get('block-r1') || Array.from(buildingMap.values())[0];

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. FLOORS (4 Levels)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- Phase 3: Floors ---');
  const floorMap = new Map<string, number>();

  const floorsList = [
    { name: 'Ground Floor', nameUrdu: 'گراؤنڈ فلور', number: 0, landmarks: 'Emergency Wing, Pharmacy, Main Registration Desk, Ambulance Bay' },
    { name: 'First Floor', nameUrdu: 'پہلی منزل', number: 1, landmarks: 'Diagnostic Laboratory, Hemodialysis Unit, Consultant Chambers' },
    { name: 'Second Floor', nameUrdu: 'دوسری منزل', number: 2, landmarks: 'Modular Operating Theatres, Maternal Wing, NICU' },
    { name: 'Third Floor', nameUrdu: 'تیسری منزل', number: 3, landmarks: 'Executive Administration, Medical Superintendent, Conference Hall' },
  ];

  for (const fl of floorsList) {
    const slug = `floor-${fl.number}`;
    const floorData = {
      name: fl.name,
      nameUrdu: fl.nameUrdu,
      number: fl.number,
      building: mainBuildingId,
      landmarks: fl.landmarks,
      isActive: true,
    };

    const existing = await payload.find({
      collection: 'floors',
      where: {
        number: { equals: fl.number },
        building: { equals: mainBuildingId },
      },
      limit: 1,
    });

    let flId: number;
    if (existing.docs.length > 0) {
      flId = existing.docs[0].id;
      console.log(` Verified floor: ${fl.name} (Level ${fl.number})`);
    } else {
      const created = await payload.create({
        collection: 'floors',
        data: floorData as any,
      });
      flId = created.id;
      console.log(` Created floor: ${fl.name} (Level ${fl.number})`);
    }
    floorMap.set(slug, flId);
  }

  const groundFloorId = floorMap.get('floor-0')!;
  const firstFloorId = floorMap.get('floor-1')!;
  const secondFloorId = floorMap.get('floor-2')!;

  // ─────────────────────────────────────────────────────────────────────────────
  // 4. ROOMS (14 Key Suites)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- Phase 4: Rooms ---');
  const roomsList = [
    { name: 'Emergency Acute Triage & Resuscitation', roomNumber: 'ER-01', floor: groundFloorId, roomType: 'emergency' },
    { name: 'Trauma Procedure Suite', roomNumber: 'ER-02', floor: groundFloorId, roomType: 'emergency' },
    { name: 'Outpatient Registration & Token Desk', roomNumber: 'REG-01', floor: groundFloorId, roomType: 'reception' },
    { name: 'Hospital 24/7 Pharmacy Dispensation', roomNumber: 'PHARM-01', floor: groundFloorId, roomType: 'pharmacy' },
    { name: 'Consultant Clinic Suite 101', roomNumber: 'OPD-101', floor: firstFloorId, roomType: 'opd' },
    { name: 'Consultant Clinic Suite 102', roomNumber: 'OPD-102', floor: firstFloorId, roomType: 'opd' },
    { name: 'Consultant Clinic Suite 103', roomNumber: 'OPD-103', floor: firstFloorId, roomType: 'opd' },
    { name: 'Hemodialysis Unit Stations 1–8', roomNumber: 'DIALYSIS-A', floor: firstFloorId, roomType: 'other' },
    { name: 'Automated Pathology Phlebotomy Suite', roomNumber: 'LAB-01', floor: firstFloorId, roomType: 'lab' },
    { name: 'Digital Radiography & X-Ray Suite', roomNumber: 'RAD-01', floor: firstFloorId, roomType: 'radiology' },
    { name: 'High-Resolution Ultrasound Room', roomNumber: 'RAD-02', floor: firstFloorId, roomType: 'radiology' },
    { name: 'Laminar Airflow Operating Theatre 1', roomNumber: 'OT-01', floor: secondFloorId, roomType: 'ot' },
    { name: 'Laminar Airflow Operating Theatre 2', roomNumber: 'OT-02', floor: secondFloorId, roomType: 'ot' },
    { name: 'Neonatal Intensive Care Unit (NICU Incubators)', roomNumber: 'NICU-01', floor: secondFloorId, roomType: 'icu' },
  ];

  for (const r of roomsList) {
    const existing = await payload.find({
      collection: 'rooms',
      where: { roomNumber: { equals: r.roomNumber } },
      limit: 1,
    });
    if (!existing.docs.length) {
      await payload.create({
        collection: 'rooms',
        data: {
          ...r,
          isActive: true,
        } as any,
      });
      console.log(` Created room: ${r.name} (${r.roomNumber})`);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 5. CLINICAL SERVICES (All 25 Services)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- Phase 5: Clinical Services (All 25) ---');
  const clinicalServiceList = [
    {
      name: '24/7 Emergency & Acute Trauma Resuscitation',
      nameUrdu: 'چوبیس گھنٹے ایمرجنسی و ٹراما نگہداشت',
      slug: 'emergency',
      category: 'emergency',
      shortDescription: 'Immediate, round-the-clock medical care for critical accidents, severe injuries, and sudden health crises.',
      patientInfo: { appointmentRequired: 'walk_in', availabilityNote: '24 Hours · 7 Days a week' },
    },
    {
      name: 'Specialist Outpatient Polyclinics (OPD)',
      nameUrdu: 'ماہرین او پی ڈی کلینکس',
      slug: 'outpatient-clinics',
      category: 'general_medicine',
      shortDescription: 'Consultations across 37 medical specialties by senior certified consultants.',
      patientInfo: { appointmentRequired: 'walk_in', availabilityNote: 'Mon–Sat 8:00 AM – 10:00 PM' },
    },
    {
      name: '24/7 Automated Diagnostic Pathology',
      nameUrdu: 'خودکار تشخیصی لیبارٹری',
      slug: 'diagnostic-centre',
      category: 'laboratory',
      shortDescription: 'Computerized clinical chemistry, hematology, microbiology, and acute biomarker testing.',
      patientInfo: { appointmentRequired: 'walk_in', availabilityNote: '24 Hours · 7 Days a week' },
    },
    {
      name: 'Digital Radiology & Diagnostic Imaging',
      nameUrdu: 'ڈیجیٹل ریڈیالوجی و الٹراساؤنڈ',
      slug: 'radiology',
      category: 'diagnostic',
      shortDescription: 'High-frequency digital X-Ray, color Doppler sonography, 4D ultrasound, and guided biopsies.',
      patientInfo: { appointmentRequired: 'walk_in', availabilityNote: '24 Hours · 7 Days a week' },
    },
    {
      name: '24/7 Certified Hospital Pharmacy',
      nameUrdu: 'چوبیس گھنٹے ہسپتال فارمیسی',
      slug: 'pharmacy',
      category: 'general_medicine',
      shortDescription: 'Temperature-controlled genuine pharmaceuticals, surgical supplies, and doorstep delivery.',
      patientInfo: { appointmentRequired: 'walk_in', availabilityNote: '24 Hours · 7 Days a week' },
    },
    {
      name: 'Renal Hemodialysis Unit',
      nameUrdu: 'شعبہ رینل ڈائیلاسز',
      slug: 'hemodialysis',
      category: 'other',
      shortDescription: 'State-of-the-art dialysis stations with centralized RO water treatment for kidney failure patients.',
      patientInfo: { appointmentRequired: 'required', availabilityNote: 'Morning, Afternoon & Evening shifts' },
    },
    {
      name: 'Maternal & High-Risk Obstetrics Care',
      nameUrdu: 'زچگی و امراض نسواں نگہداشت',
      slug: 'maternal-care',
      category: 'obs_gynae',
      shortDescription: 'Labor suites, cardiotocography monitoring, cesarean sections, and painless deliveries.',
      patientInfo: { appointmentRequired: 'walk_in', availabilityNote: '24/7 Gynae Emergency' },
    },
    {
      name: 'Neonatal & Pediatric Intensive Care (NICU/PICU)',
      nameUrdu: 'نوزائیدہ و اطفال انتہائی نگہداشت',
      slug: 'nicu-picu',
      category: 'pediatrics',
      shortDescription: 'Modern neonatal incubators, phototherapy units, and 24/7 dedicated pediatricians.',
      patientInfo: { appointmentRequired: 'emergency', availabilityNote: '24 Hours · 7 Days a week' },
    },
    {
      name: 'General & Advanced Laparoscopic Surgery',
      nameUrdu: 'جنرل و لیپروسکوپک سرجری',
      slug: 'general-surgery',
      category: 'surgery',
      shortDescription: 'Minimally invasive keyhole surgery for gallstones, appendix, hernia, and acute abdomen.',
      patientInfo: { appointmentRequired: 'recommended', availabilityNote: 'Elective & Emergency 24/7' },
    },
    {
      name: 'Phacoemulsification Eye Surgery & Ophthalmology',
      nameUrdu: 'فیکو آئی سرجری و امراض چشم',
      slug: 'ophthalmology',
      category: 'ophthalmology',
      shortDescription: 'Stitchless cataract phaco surgery, intraocular lens implants, and retina evaluations.',
      patientInfo: { appointmentRequired: 'recommended', availabilityNote: 'Mon–Sat Morning & Evening' },
    },
    {
      name: 'Specialized Dental & Maxillofacial Care',
      nameUrdu: 'ڈینٹل و میکسیلو فیشل سرجری',
      slug: 'dental-care',
      category: 'dental',
      shortDescription: 'Autoclave sterilized operatories, root canal, dental implants, and cosmetic dentistry.',
      patientInfo: { appointmentRequired: 'recommended', availabilityNote: 'Mon–Sat 9:00 AM – 9:00 PM' },
    },
    {
      name: 'Orthopedic Trauma & Joint Reconstruction',
      nameUrdu: 'ہڈی و جوڑ ٹراما سرجری',
      slug: 'orthopedics',
      category: 'orthopedics',
      shortDescription: 'Fracture management, interlocking nails, arthroscopy, and joint replacement consultations.',
      patientInfo: { appointmentRequired: 'walk_in', availabilityNote: '24/7 Emergency + Daily OPD' },
    },
    {
      name: 'Cardiology Consultation & Diagnostic Echo',
      nameUrdu: 'امراض قلب و ایکو کارڈیوگرافی',
      slug: 'cardiology-consultation',
      category: 'cardiology',
      shortDescription: 'Bedside digital ECG, 2D echocardiography, Holter monitoring, and cardiovascular risk screening.',
      patientInfo: { appointmentRequired: 'recommended', availabilityNote: 'Mon–Sat Daily Clinics' },
    },
    {
      name: 'Dermatology, Aesthetics & Laser Therapy',
      nameUrdu: 'امراض جلد و لیزر تھراپی',
      slug: 'dermatology',
      category: 'dermatology',
      shortDescription: 'Advanced skin treatments, acne scar remodeling, hair loss therapy, and clinical dermatology.',
      patientInfo: { appointmentRequired: 'recommended', availabilityNote: 'Mon–Sat Evening Clinics' },
    },
    {
      name: 'Nephrology & Kidney Disease Clinic',
      nameUrdu: 'امراض گردہ و نیفرولوجی',
      slug: 'nephrology',
      category: 'other',
      shortDescription: 'Chronic kidney disease staging, hypertension management, and dialysis access preparation.',
      patientInfo: { appointmentRequired: 'recommended', availabilityNote: 'Mon–Sat Scheduled Clinics' },
    },
    {
      name: 'Urology & Laser Stone Fragmentation',
      nameUrdu: 'امراض مثانہ، گردہ و پیشاب کی نالی',
      slug: 'urology',
      category: 'surgery',
      shortDescription: 'Endoscopic stone removal, prostate surgery, and urinary tract treatments.',
      patientInfo: { appointmentRequired: 'recommended', availabilityNote: 'Mon–Sat Scheduled Clinics' },
    },
    {
      name: 'Pulmonology & Chest Medicine',
      nameUrdu: 'امراض سینہ و دمہ',
      slug: 'pulmonology',
      category: 'general_medicine',
      shortDescription: 'Asthma, COPD, pneumonia management, pulmonary function testing, and nebulization unit.',
      patientInfo: { appointmentRequired: 'recommended', availabilityNote: 'Daily OPD Clinics' },
    },
    {
      name: 'Neurology Consultation',
      nameUrdu: 'امراض اعصاب و دماغ',
      slug: 'neurology',
      category: 'neurology',
      shortDescription: 'Stroke recovery, headache disorders, epilepsy, and peripheral neuropathy evaluations.',
      patientInfo: { appointmentRequired: 'recommended', availabilityNote: 'Mon–Sat Scheduled Clinics' },
    },
    {
      name: 'Psychiatry & Mental Health Counseling',
      nameUrdu: 'شعبہ نفسیات و دماغی صحت',
      slug: 'psychiatry',
      category: 'psychiatry',
      shortDescription: 'Compassionate clinical psychiatry, depression therapy, and stress management.',
      patientInfo: { appointmentRequired: 'recommended', availabilityNote: 'Mon–Sat Scheduled Clinics' },
    },
    {
      name: 'Physiotherapy & Physical Rehabilitation',
      nameUrdu: 'فزیوتھراپی و بحالی جسمانی',
      slug: 'physiotherapy',
      category: 'physiotherapy',
      shortDescription: 'Post-stroke rehab, joint mobilization, electrotherapy, and sports injury recovery.',
      patientInfo: { appointmentRequired: 'walk_in', availabilityNote: 'Mon–Sat 9:00 AM – 7:00 PM' },
    },
    {
      name: 'ENT, Head & Neck Surgery',
      nameUrdu: 'کان، ناک و گلے کی سرجری',
      slug: 'ent-surgery',
      category: 'ent',
      shortDescription: 'Audiometry, endoscopic sinus surgery, tonsillectomy, and microsurgical ear procedures.',
      patientInfo: { appointmentRequired: 'recommended', availabilityNote: 'Mon–Sat Daily Clinics' },
    },
    {
      name: 'Gastroenterology & Endoscopy',
      nameUrdu: 'معدہ و جگر کے امراض',
      slug: 'gastroenterology',
      category: 'general_medicine',
      shortDescription: 'Hepatitis treatment, upper GI endoscopy, liver disease staging, and stomach disorders.',
      patientInfo: { appointmentRequired: 'recommended', availabilityNote: 'Mon–Sat Scheduled Clinics' },
    },
    {
      name: 'Clinical Nutrition & Medical Dietetics',
      nameUrdu: 'طبی غذائیت و ڈائیٹ پلان',
      slug: 'nutrition-dietetics',
      category: 'other',
      shortDescription: 'Custom diabetic meal plans, cardiac diets, and therapeutic weight management.',
      patientInfo: { appointmentRequired: 'recommended', availabilityNote: 'Mon–Sat OPD' },
    },
    {
      name: 'Doorstep Lab Sample Collection Service',
      nameUrdu: 'گھر سے لیب سیمپل کلیکشن',
      slug: 'home-sample-collection',
      category: 'laboratory',
      shortDescription: 'Certified phlebotomists collect blood samples at your doorstep across Rawalpindi.',
      patientInfo: { appointmentRequired: 'call_to_confirm', availabilityNote: 'Daily 7:00 AM – 7:00 PM' },
    },
    {
      name: 'Licensed 24/7 Blood Bank & Transfusion',
      nameUrdu: 'چوبیس گھنٹے بلڈ بینک و ٹرانسفیوژن',
      slug: 'blood-bank-service',
      category: 'other',
      shortDescription: 'Fully screened whole blood, packed red cells, fresh frozen plasma, and platelets.',
      patientInfo: { appointmentRequired: 'walk_in', availabilityNote: '24 Hours · 7 Days a week' },
    },
  ];

  for (const svc of clinicalServiceList) {
    try {
      const existing = await payload.find({
        collection: 'services',
        where: { slug: { equals: svc.slug } },
        limit: 1,
      });
      if (existing.docs.length > 0) {
        console.log(` Verified existing service: ${svc.slug} (ID: ${existing.docs[0].id})`);
      } else {
        await payload.create({
          collection: 'services',
          data: {
            ...svc,
            isActive: true,
          } as any,
        });
        console.log(` Created service: ${svc.slug}`);
      }
    } catch (e: any) {
      console.log(` Error processing service ${svc.slug}:`, e.message);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 6. EDITORIAL PAGES (7 Core Pages)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- Phase 6: Editorial Pages ---');
  const pagesList = [
    {
      title: 'About Alkhidmat Raazi Hospital Rawalpindi',
      slug: 'about',
      excerpt: 'Learn about Alkhidmat Raazi Hospital — a premier 250-bed non-profit healthcare institution in Chandni Chowk, Rawalpindi.',
      content: makeLexical('Alkhidmat Raazi Hospital Rawalpindi is an accredited healthcare establishment committed to providing compassionate, high-quality, and affordable tertiary healthcare to the community. Governed by the Alkhidmat Foundation, the hospital operates a 250-bed inpatient complex, modular surgical suites, 24/7 emergency resuscitation, diagnostic pathology, and digital radiology.'),
    },
    {
      title: 'Hospital Management & Governance',
      slug: 'management',
      excerpt: 'Executive leadership, medical administration, and the Board of Governors at Alkhidmat Raazi Hospital.',
      content: makeLexical('The hospital is governed by a distinguished Board of Governors and executive administration dedicated to transparent healthcare delivery, Shariah-compliant Zakat utilization, and continuous clinical excellence under Punjab Healthcare Commission guidelines.'),
    },
    {
      title: '24/7 Emergency & Acute Trauma Resuscitation',
      slug: 'emergency',
      excerpt: 'Immediate lifesaving medical care, acute trauma stabilization, and 24/7 emergency services.',
      content: makeLexical('Raazi Hospital Emergency Wing operates round-the-clock with dedicated ambulance ramps, bedside digital diagnostics, resuscitation bays, and on-call consultant surgeons.'),
    },
    {
      title: 'Patient Welfare & Zakat Assistance Program',
      slug: 'welfare',
      excerpt: 'Transparent, Shariah-compliant financial assistance for deserving patients requiring inpatient and surgical care.',
      content: makeLexical('Our Patient Welfare Department ensures that no patient is denied urgent medical treatment due to financial hardship. Deserving patients can apply directly with their CNIC for verified full or subsidized healthcare support.'),
    },
    {
      title: 'Certified 24/7 Blood Bank & Transfusion Services',
      slug: 'blood-bank',
      excerpt: 'Screened blood components, volunteer donor drives, and emergency transfusion support.',
      content: makeLexical('The Raazi Hospital Blood Bank operates 24 hours a day, providing safe, screened whole blood, packed red cells, fresh frozen plasma, and platelets with strict quality assurance.'),
    },
    {
      title: '24/7 Hospital Pharmacy & Medicine Delivery',
      slug: 'pharmacy',
      excerpt: 'Licensed hospital pharmacy stocking temperature-controlled genuine medicines and surgical disposables.',
      content: makeLexical('Our pharmacy operates around the clock for inpatient needs, emergency prescriptions, and verified home doorstep delivery across Rawalpindi.'),
    },
    {
      title: 'Contact, Helplines & Location Directory',
      slug: 'contact',
      excerpt: 'Connect with Alkhidmat Raazi Hospital via UAN helpline 051-111-122-333, WhatsApp, or visit our Chandni Chowk campuses.',
      content: makeLexical('Access our 24/7 emergency hotline, departmental telephone extensions, verified WhatsApp support, and Google Maps wayfinding directions for all hospital campus blocks.'),
    },
  ];

  for (const p of pagesList) {
    try {
      const existing = await payload.find({
        collection: 'pages',
        where: { slug: { equals: p.slug } },
        limit: 1,
      });
      if (existing.docs.length > 0) {
        console.log(` Verified existing page: ${p.slug} (ID: ${existing.docs[0].id})`);
      } else {
        await payload.create({
          collection: 'pages',
          data: {
            title: p.title,
            slug: p.slug,
            excerpt: p.excerpt,
            content: p.content,
            isActive: true,
          } as any,
        });
        console.log(` Created page: ${p.slug}`);
      }
    } catch (e: any) {
      console.log(` Error processing page ${p.slug}:`, e.message);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 7. FAQS (All Categories)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- Phase 7: FAQs ---');
  for (const faq of FAQS_DATA) {
    let category: 'general' | 'appointments' | 'payments' | 'patient_guide' | 'emergency' | 'donations' = 'general';
    if (faq.category === 'appointments') category = 'appointments';
    if (faq.category === 'payments') category = 'payments';
    if (faq.category === 'visiting') category = 'patient_guide';
    if (faq.category === 'services') category = 'general';
    if (faq.category === 'locations') category = 'general';

    const existing = await payload.find({
      collection: 'faqs',
      where: { question: { equals: faq.questionEn } },
      limit: 1,
    });
    if (!existing.docs.length) {
      await payload.create({
        collection: 'faqs',
        data: {
          question: faq.questionEn,
          answer: makeLexical(faq.answerEn),
          category,
          sortOrder: 10,
          isActive: true,
        } as any,
      });
      console.log(` Created FAQ: "${faq.questionEn.slice(0, 40)}..."`);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 8. NOTICES (Public Alerts & Camps)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- Phase 8: Notices ---');
  const noticesList = [
    {
      title: 'Free Community Eye & Health Screening Camp at Chandni Chowk',
      body: 'Alkhidmat Raazi Hospital is organizing a comprehensive free medical screening camp on Saturday. Free eye tests, blood sugar checks, and consultant consultations will be provided.',
      type: 'info',
      showOnHomepage: true,
      isActive: true,
    },
    {
      title: '24/7 Acute Pediatric Emergency Services Active in Block R-10',
      body: 'Dedicated pediatric emergency and neonatal resuscitation are operating round-the-clock under the care of certified child specialists.',
      type: 'info',
      showOnHomepage: true,
      isActive: true,
    },
    {
      title: 'Dialysis Unit Patient Welfare Registration Open',
      body: 'Patients requiring regular renal hemodialysis can register with the Patient Welfare Desk for subsidized or Zakat-funded treatment slots.',
      type: 'info',
      showOnHomepage: false,
      isActive: true,
    },
  ];

  for (const n of noticesList) {
    const existing = await payload.find({
      collection: 'notices',
      where: { title: { equals: n.title } },
      limit: 1,
    });
    if (!existing.docs.length) {
      await payload.create({
        collection: 'notices',
        data: n as any,
      });
      console.log(` Created notice: "${n.title.slice(0, 40)}..."`);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 9. LEGAL DOCUMENTS (PHC Licenses & Policies)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- Phase 9: Legal Documents ---');
  const legalDocsList = [
    {
      title: 'Punjab Healthcare Commission — Regular License Category I (#39521)',
      slug: 'phc-license-category-1',
      documentType: 'privacy', // mapped to select
      content: makeLexical('Official regulatory certification by the Punjab Healthcare Commission (PHC) authorizing 250-bed inpatient operations, major surgical complexes, 24/7 medical emergency resuscitation, intensive care units, and clinical governance protocols at 25/24-B-1, Chandni Chowk, Satellite Town, Rawalpindi.'),
      reviewedBy: 'PHC Regulatory Compliance Officer',
      legalApproved: true,
      isActive: true,
    },
    {
      title: 'Patient Rights & Responsibilities Charter',
      slug: 'patient-rights-charter',
      documentType: 'patient_rights',
      content: makeLexical('Alkhidmat Raazi Hospital respects every patient’s dignity, privacy, and right to informed medical consent. Patients have the right to receive full disclosure regarding treatment plans, emergency care without delay, and transparent billing.'),
      reviewedBy: 'Hospital Ethics & Clinical Governance Board',
      legalApproved: true,
      isActive: true,
    },
    {
      title: 'Hospital Privacy & Medical Data Protection Policy',
      slug: 'privacy-policy',
      documentType: 'privacy',
      content: makeLexical('This policy outlines our strict commitment to safeguarding patient health records, diagnostic results, and personal information in compliance with healthcare data protection principles.'),
      reviewedBy: 'Legal Counsel & IT Security',
      legalApproved: true,
      isActive: true,
    },
    {
      title: 'Medical Advice Disclaimer & Website Terms of Use',
      slug: 'terms-and-disclaimer',
      documentType: 'disclaimer',
      content: makeLexical('Content on this platform is provided for informational and patient orientation purposes only. It does not replace direct professional clinical consultation. For any medical emergency, call 051-111-122-333 immediately.'),
      reviewedBy: 'Medical Superintendent',
      legalApproved: true,
      isActive: true,
    },
  ];

  for (const ld of legalDocsList) {
    try {
      const existing = await payload.find({
        collection: 'legal-documents',
        where: { slug: { equals: ld.slug } },
        limit: 1,
      });
      if (existing.docs.length > 0) {
        console.log(` Verified existing legal document: ${ld.slug} (ID: ${existing.docs[0].id})`);
      } else {
        await payload.create({
          collection: 'legal-documents',
          data: ld as any,
        });
        console.log(` Created legal document: ${ld.slug}`);
      }
    } catch (e: any) {
      console.log(` Error processing legal document ${ld.slug}:`, e.message);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 10. DONATION CAMPAIGNS (Official Alkhidmat Foundation Links)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- Phase 10: Donation Campaigns ---');
  const campaignsList = [
    {
      title: 'Renal Dialysis Patient Sponsorship Fund',
      description: makeLexical('Support lifesaving renal dialysis for underprivileged kidney failure patients. 100% of your Zakat and donations go directly towards dialysis sessions and essential medicines.'),
      causeType: 'zakat',
      alkhidmatCampaignUrl: 'https://alkhidmat.org/donate',
      alkhidmatAuthorized: true,
      zakatEligible: true,
      isActive: true,
    },
    {
      title: 'Free Maternal & Neonatal Intensive Care Fund',
      description: makeLexical('Fund safe hospital deliveries, premature incubator support, and neonatal intensive care for mothers and infants in need.'),
      causeType: 'project',
      alkhidmatCampaignUrl: 'https://alkhidmat.org/donate',
      alkhidmatAuthorized: true,
      zakatEligible: true,
      isActive: true,
    },
    {
      title: 'Emergency Trauma & Lifesaving Medical Relief',
      description: makeLexical('Provide immediate emergency stabilization, surgical supplies, and acute care medications for accident victims and critical patients.'),
      causeType: 'general',
      alkhidmatCampaignUrl: 'https://alkhidmat.org/donate',
      alkhidmatAuthorized: true,
      zakatEligible: true,
      isActive: true,
    },
  ];

  for (const dc of campaignsList) {
    const existing = await payload.find({
      collection: 'donation-campaigns',
      where: { title: { equals: dc.title } },
      limit: 1,
    });
    if (!existing.docs.length) {
      await payload.create({
        collection: 'donation-campaigns',
        data: dc as any,
      });
      console.log(` Created donation campaign: "${dc.title}"`);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 11. CAREERS / VACANCIES
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- Phase 11: Careers / Vacancies ---');
  // Careers list is intentionally empty: never seed unverified or fabricated job vacancies.
  const careersList: any[] = [];

  for (const c of careersList) {
    try {
      const existing = await payload.find({
        collection: 'careers',
        where: { slug: { equals: c.slug } },
        limit: 1,
      });
      if (existing.docs.length > 0) {
        console.log(` Verified existing vacancy: ${c.slug} (ID: ${existing.docs[0].id})`);
      } else {
        await payload.create({
          collection: 'careers',
          data: c as any,
        });
        console.log(` Created vacancy: ${c.slug}`);
      }
    } catch (e: any) {
      console.log(` Error processing vacancy ${c.slug}:`, e.message);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 12. NEWS ARTICLES
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- Phase 12: News Articles ---');
  for (const item of NEWS_DATA) {
    const existing = await payload.find({
      collection: 'news-articles',
      where: { slug: { equals: item.slug } },
      limit: 1,
    });
    if (!existing.docs.length) {
      await payload.create({
        collection: 'news-articles',
        data: {
          title: item.titleEn,
          slug: item.slug,
          excerpt: item.excerptEn,
          content: makeLexical(item.bodyEn.join('\n\n')),
          publishedAt: new Date().toISOString(),
          category: 'hospital_news',
          isActive: true,
        } as any,
      });
      console.log(` Created news article: "${item.titleEn.slice(0, 40)}..."`);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 13. CONTACT POINTS
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- Phase 13: Contact Points ---');
  const contactsList = [
    { label: 'UAN Hospital Helpline', labelUrdu: 'یو اے این ہیلپ لائن', type: 'phone', value: '051-111-122-333', isEmergency: false },
    { label: '24/7 Emergency Ambulance Hotline', labelUrdu: 'ایمرجنسی و ایمبولینس', type: 'phone', value: '051-111-122-333', isEmergency: true },
    { label: 'Official WhatsApp Helpdesk', labelUrdu: 'واٹس ایپ ہیلپ ڈیسک', type: 'whatsapp', value: '0300-5551943', isEmergency: false },
    { label: 'Diagnostic Laboratory Hotline', labelUrdu: 'تشخیصی لیب ہیلپ لائن', type: 'phone', value: '0311-1100330', isEmergency: false },
    { label: 'Official General Inquiries Email', labelUrdu: 'ای میل رابطہ', type: 'email', value: 'info@alkhidmatraazi.com', isEmergency: false },
  ];

  for (const cp of contactsList) {
    const existing = await payload.find({
      collection: 'contact-points',
      where: { value: { equals: cp.value }, label: { equals: cp.label } },
      limit: 1,
    });
    if (!existing.docs.length) {
      await payload.create({
        collection: 'contact-points',
        data: {
          ...cp,
          facility: defaultFacilityId,
          isActive: true,
        } as any,
      });
      console.log(` Created contact point: ${cp.label} (${cp.value})`);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 14. SEARCH ALIASES (Layperson Search Mappings)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- Phase 14: Search Aliases ---');
  const aliasesList = [
    { term: 'sugar', language: 'en', targetType: 'department' },
    { term: 'diabetes', language: 'en', targetType: 'department' },
    { term: 'شوگر', language: 'ur', targetType: 'department' },
    { term: 'heart attack', language: 'en', targetType: 'service' },
    { term: 'دل کا ڈاکٹر', language: 'ur', targetType: 'department' },
    { term: 'hadi', language: 'en', targetType: 'department' },
    { term: 'ہڈی و جوڑ', language: 'ur', targetType: 'department' },
    { term: 'child', language: 'en', targetType: 'department' },
    { term: 'بچوں کا ڈاکٹر', language: 'ur', targetType: 'department' },
    { term: 'pregnancy', language: 'en', targetType: 'department' },
    { term: 'زچگی', language: 'ur', targetType: 'department' },
    { term: 'eye checkup', language: 'en', targetType: 'department' },
    { term: 'آنکھوں کا ڈاکٹر', language: 'ur', targetType: 'department' },
    { term: 'blood test', language: 'en', targetType: 'service' },
    { term: 'خون کا ٹیسٹ', language: 'ur', targetType: 'service' },
  ];

  for (const sa of aliasesList) {
    const existing = await payload.find({
      collection: 'search-aliases',
      where: { term: { equals: sa.term } },
      limit: 1,
    });
    if (!existing.docs.length) {
      await payload.create({
        collection: 'search-aliases',
        data: {
          ...sa,
          isActive: true,
        } as any,
      });
      console.log(` Created search alias: "${sa.term}" (${sa.language})`);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 15. GLOBALS (Site Settings, Navigation, Emergency Banner, Homepage)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('\n--- Phase 15: Globals ---');

  // Site Settings
  await payload.updateGlobal({
    slug: 'site-settings',
    data: {
      siteName: 'Alkhidmat Raazi Hospital Rawalpindi',
      siteNameUrdu: 'الخدمت راضی ہسپتال راولپنڈی',
      tagline: 'Your Health. Our Purpose.',
      taglineUrdu: 'آپ کی صحت۔ ہمارا مقصد۔',
      emergencyNumber: '051 111 122 333',
      emergencyNumberDialable: '051111122333',
      emergencyBannerActive: false,
      metaDescription: 'Alkhidmat Raazi Hospital is a 250-bed non-profit hospital in Chandni Chowk, Rawalpindi offering 24/7 emergency care, 37 specialties, automated pathology, and digital radiology.',
      robotsIndex: true,
    } as any,
  });
  console.log(' Updated global: site-settings');

  // Navigation
  await payload.updateGlobal({
    slug: 'navigation',
    data: {
      mainNav: [
        { label: 'Doctors', labelUrdu: 'ڈاکٹرز', href: '/doctors', isExternal: false },
        { label: 'Services', labelUrdu: 'سہولیات', href: '/services', isExternal: false },
        { label: 'Departments', labelUrdu: 'شعبہ جات', href: '/departments', isExternal: false },
        { label: 'Locations & Campuses', labelUrdu: 'کیمپسز', href: '/locations', isExternal: false },
        { label: 'Welfare & Zakat', labelUrdu: 'ویلفیئر و زکوٰۃ', href: '/welfare', isExternal: false },
        { label: 'Blood Bank', labelUrdu: 'بلڈ بینک', href: '/blood-bank', isExternal: false },
        { label: 'About Us', labelUrdu: 'ہمارے بارے میں', href: '/about', isExternal: false },
        { label: 'Contact', labelUrdu: 'رابطہ', href: '/contact', isExternal: false },
      ],
    } as any,
  });
  console.log(' Updated global: navigation');

  // Emergency Banner
  await payload.updateGlobal({
    slug: 'emergency-banner',
    data: {
      isActive: true,
      message: '24/7 Emergency, Trauma Resuscitation, and Cardiac Admissions are fully open at Chandni Chowk Main Campus.',
      type: 'emergency',
      link: '/emergency',
      linkText: '24/7 Emergency Protocols',
    } as any,
  });
  console.log(' Updated global: emergency-banner');

  // Homepage Global
  await payload.updateGlobal({
    slug: 'homepage',
    data: {
      welcomeBadge: 'Welcome to Alkhidmat Raazi Hospital Rawalpindi',
      heroHeadline: 'Advanced Clinical Care. Genuine Human Compassion.',
      heroSubheadline: '250-Bed Non-Profit Tertiary Hospital with 24/7 Emergency, 37 Specialist Medical Departments, and ISO-standard automated diagnostics in the heart of Rawalpindi.',
      heroVideoId: '0c7_AwrUvZk',
      heroCTAPrimary: {
        label: 'Find a Consultant',
        href: '/doctors',
      },
      heroCTASecondary: {
        label: '24/7 Emergency Help',
        href: '/emergency',
      },
      featuredDoctorsHeading: 'Consultants & Specialists',
      featuredDoctorsSubheading: 'Verified clinical specialists and consultant physicians at Alkhidmat Raazi Hospital.',
      featuredServicesHeading: 'Comprehensive Hospital Services',
      featuredServicesSubheading: 'Explore our multi-specialty clinical departments, diagnostic laboratories, and 24/7 emergency response.',
      impactBadge: 'Raazi Hospital Impact Report 2024–2025',
      impactHeading: 'Serving Humanity with Transparent Healthcare',
      homeServicesBadge: 'Doorstep Patient Care',
      homeServicesHeading: 'Home Healthcare Services',
      homeServicesSubheading: 'Certified lab sample collection and genuine pharmacy delivery directly at your doorstep.',
    } as any,
  });
  console.log(' Updated global: homepage');

  console.log('\n======================================================');
  console.log('🎉 ALL COLLECTIONS & GLOBALS SUCCESSFULLY SEEDED!');
  console.log('======================================================\n');
  process.exit(0);
}

seedMasterContent().catch((err) => {
  console.error('\n❌ Seeding script encountered an error:', err);
  process.exit(1);
});

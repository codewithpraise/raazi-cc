try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import fs from 'fs';
import path from 'path';
import pg from 'pg';
import sharp from 'sharp';

const { Pool } = pg;

interface MediaItem {
  relPath: string;
  alt: string;
  altUrdu: string;
  caption: string;
}

const ASSETS_TO_SEED: MediaItem[] = [
  // Branding
  {
    relPath: 'branding/alkhidmat-logo.webp',
    alt: 'Alkhidmat Foundation Official Emblem',
    altUrdu: 'الخدمت فاؤنڈیشن کا باضابطہ نشان',
    caption: 'Official institutional logo of Alkhidmat Foundation Pakistan',
  },
  // Building & Campus
  {
    relPath: 'building/raazi-facade-main.webp',
    alt: 'Alkhidmat Raazi Hospital Main Facility Facade',
    altUrdu: 'الخدمت راضی ہسپتال کی مرکزی عمارت کا منظر',
    caption: 'Front facade of Alkhidmat Raazi Hospital Rawalpindi on Murree Road',
  },
  {
    relPath: 'building/raazi-emergency-entrance.webp',
    alt: '24/7 Emergency Care Bay Entrance',
    altUrdu: 'چوبیس گھنٹے ایمرجنسی وارڈ اور ایمبولینس کا داخلہ',
    caption: 'Dedicated 24/7 emergency ramp and triage drop-off',
  },
  {
    relPath: 'building/raazi-opd-reception.webp',
    alt: 'Central OPD Registration & Token Desk',
    altUrdu: 'مرکزی او پی ڈی رجسٹریشن اور ٹوکن کاؤنٹر',
    caption: 'Central outpatient registration, token issuance, and patient reception',
  },
  {
    relPath: 'building/raazi-icu-complex.webp',
    alt: 'Intensive Care Unit (ICU) Monitoring Stations',
    altUrdu: 'انتہائی نگہداشت یونٹ (آئی سی یو)',
    caption: 'Equipped with multi-parameter cardiac monitors and invasive ventilators',
  },
  {
    relPath: 'building/raazi-operation-theatre.webp',
    alt: 'State-of-the-art Laminar Flow Modular Operation Theatre',
    altUrdu: 'جدید ماڈیولر آپریشن تھیٹر',
    caption: 'HEPA-filtered laminar flow operating suite for surgical specialties',
  },
  {
    relPath: 'building/raazi-radiology-suite.webp',
    alt: 'Diagnostic Radiology & Digital Imaging Suite',
    altUrdu: 'شعبہ ریڈیالوجی و ڈیجیٹل ایکسرے',
    caption: 'Digital X-ray, high-resolution ultrasound, and fluoroscopy suite',
  },
  {
    relPath: 'building/raazi-laboratory-wing.webp',
    alt: 'ISO-Standard Automated Pathology Laboratory',
    altUrdu: 'شعبہ پیتھالوجی و تشخیصی لیبارٹری',
    caption: 'Fully automated biochemistry, hematology, and clinical pathology analyzers',
  },
  {
    relPath: 'building/raazi-pharmacy-24-7.webp',
    alt: '24/7 Temperature-Controlled In-House Pharmacy',
    altUrdu: 'چوبیس گھنٹے کھلا تصدیق شدہ فارمیسی کاؤنٹر',
    caption: '24/7 verified hospital pharmacy providing temperature-regulated medications',
  },
  // Hero Visuals
  {
    relPath: 'hero/hero-doctors-panel.webp',
    alt: 'Raazi Hospital Senior Consultant Panel',
    altUrdu: 'الخدمت راضی ہسپتال کا سینئر کنسلٹنٹ میڈیکل پینل',
    caption: 'Experienced healthcare specialists providing tertiary medical consultations',
  },
  {
    relPath: 'hero/hero-patient-care.webp',
    alt: 'Compassionate Patient-First Clinical Care',
    altUrdu: 'مریضوں کی دیکھ بھال اور طبی سہولیات',
    caption: 'Dedicated patient welfare and Shariah-compliant Zakat healthcare',
  },
  {
    relPath: 'hero/hero-emergency-response.webp',
    alt: 'Rapid Ambulance and Trauma Response System',
    altUrdu: 'ایمرجنسی رسپانس اور ایمبولینس سروس',
    caption: 'Alkhidmat rapid emergency response and hospital transport service',
  },
  // Locations & Maps
  {
    relPath: 'locations/campus-overview-map.webp',
    alt: 'Alkhidmat Raazi Hospital Campus Overview Map',
    altUrdu: 'الخدمت راضی ہسپتال کیمپس کا نقشہ',
    caption: 'Building orientation, clinical blocks, and emergency navigation',
  },
  {
    relPath: 'locations/block-a-floor-plan.webp',
    alt: 'Clinical Block A Wayfinding Floor Plan',
    altUrdu: 'کلینکل بلاک اے کی منزلوں کا نقشہ',
    caption: 'OPD consultation chambers, diagnostic radiology, and patient services',
  },
  // Gallery Clinical Highlights
  {
    relPath: 'gallery/ultrasound-4d-doppler.webp',
    alt: 'High-Resolution 4D Color Doppler Ultrasound',
    altUrdu: 'فور ڈی کلر ڈوپلر الٹراساؤنڈ یونٹ',
    caption: 'Obstetric, vascular, and abdominal diagnostic ultrasonography',
  },
  {
    relPath: 'gallery/neonatal-incubator-nicu.webp',
    alt: 'Advanced Neonatal Intensive Care Incubator',
    altUrdu: 'نوزائیدہ بچوں کے لیے این آئی سی یو انکیوبیٹر',
    caption: 'Temperature and humidity controlled incubators for premature infants',
  },
  {
    relPath: 'gallery/dialysis-hemodialysis-unit.webp',
    alt: 'Reverse Osmosis Hemodialysis Stations',
    altUrdu: 'ہیمو ڈائیلاسز یونٹ اور فلٹریشن مشین',
    caption: 'Dedicated hemodialysis machines serving chronic kidney disease patients',
  },
  {
    relPath: 'gallery/dental-clinic-chair.webp',
    alt: 'Advanced Dental Surgery Consultation Operatory',
    altUrdu: 'جدید ڈینٹل یونٹ اور دانتوں کی سرجری چیئر',
    caption: 'Complete digital dental radiography and orthodontic suite',
  },
  {
    relPath: 'gallery/pediatric-play-area.webp',
    alt: 'Child-Friendly Pediatric Outpatient Waiting Area',
    altUrdu: 'بچوں کے لیے مخصوص ویٹنگ ایریا',
    caption: 'Comfortable waiting area for pediatric patients and families',
  },
  {
    relPath: 'gallery/inpatient-private-room.webp',
    alt: 'Executive Inpatient Private Suite',
    altUrdu: 'مریضوں کے لیے ایگزیکٹو پرائیویٹ کمرہ',
    caption: 'Inpatient room with motorized medical bed and oxygen supply',
  },
  {
    relPath: 'gallery/cardiac-defibrillator.webp',
    alt: 'Crash Cart Defibrillator and Resuscitation Kit',
    altUrdu: 'کارڈیک ڈی فبریلیٹر اور ایمرجنسی آلات',
    caption: 'Emergency cardiac monitor and defibrillator for life-support',
  },
  // Doctors Portraits (Key Consultants)
  {
    relPath: 'doctors/portraits-normalized/prof-dr-m-tariq-baqai.webp',
    alt: 'Prof. Dr. Mohammad Tariq Baqai — Senior Eye Surgeon & Head of Ophthalmology',
    altUrdu: 'پروفیسر ڈاکٹر محمد طارق بقائی — سینئر آئی سرجن و ہیڈ آف ڈیپارٹمنٹ',
    caption: 'Professor of Ophthalmology and Senior Vitreo-Retinal Surgeon',
  },
  {
    relPath: 'doctors/portraits-normalized/assoc-prof-dr-usman-zafar.webp',
    alt: 'Assoc. Prof. Dr. Usman Zafar — Medical Superintendent & General Surgeon',
    altUrdu: 'ایسوسی ایٹ پروفیسر ڈاکٹر عثمان ظفر — میڈیکل سپرنٹنڈنٹ و جنرل سرجن',
    caption: 'Medical Superintendent and Laparoscopic General Surgeon',
  },
  {
    relPath: 'doctors/portraits-normalized/dr-asif-rasheed-rana.webp',
    alt: 'Dr. Asif Rasheed Rana — Audiologist & Hearing Specialist',
    altUrdu: 'ڈاکٹر آصف رشید رانا — آڈیولوجسٹ و اسپیشلسٹ',
    caption: 'Clinical Audiologist specializing in hearing diagnostics and rehabilitation',
  },
  {
    relPath: 'doctors/portraits-normalized/dr-abdul-rehman-pt.webp',
    alt: 'Dr. Abdul Rehman PT — Consultant Physiotherapist',
    altUrdu: 'ڈاکٹر عبد الرحمٰن پی ٹی — کنسلٹنٹ فزیوتھراپسٹ',
    caption: 'Physical Therapy Specialist for neuro-musculoskeletal rehabilitation',
  },
  {
    relPath: 'doctors/portraits-normalized/dr-amna-naeem.webp',
    alt: 'Ms. Amna Naeem — Clinical Psychologist',
    altUrdu: 'مس آمنہ نعیم — کلینکل سائیکالوجسٹ',
    caption: 'Consultant Clinical Psychologist for child and adult behavioral therapy',
  },
  {
    relPath: 'doctors/portraits-normalized/dr-zarqa-riaz.webp',
    alt: 'Dr. Zarqa Riaz — Consultant Gynaecologist & Obstetrician',
    altUrdu: 'ڈاکٹر زرقا ریاض — کنسلٹنٹ گائناکالوجسٹ و ماہر امراض نسواں',
    caption: 'Specialist in high-risk obstetrics, maternal care, and infertility',
  },
];

async function seedMedia() {
  console.log('🖼️  Seeding Media Collection from public/media/ ...');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URI,
    ssl: { rejectUnauthorized: false },
  });

  const baseMediaDir = path.resolve(process.cwd(), 'public/media');

  try {
    let inserted = 0;
    let skipped = 0;

    for (const item of ASSETS_TO_SEED) {
      const fullPath = path.join(baseMediaDir, item.relPath);
      let filename = path.basename(item.relPath);
      let filesize = 50000;
      let width = 1200;
      let height = 800;
      let mimeType = 'image/webp';

      if (fs.existsSync(fullPath)) {
        const stat = fs.statSync(fullPath);
        filesize = stat.size;
        try {
          const meta = await sharp(fullPath).metadata();
          width = meta.width || 1200;
          height = meta.height || 800;
          mimeType = meta.format ? `image/${meta.format}` : 'image/webp';
        } catch {
          // Sharp fallback
        }
      } else {
        // If specific filename doesn't exist on disk, check if there's any file in that folder
        const parentDir = path.dirname(fullPath);
        if (fs.existsSync(parentDir)) {
          const files = fs.readdirSync(parentDir).filter(f => !fs.statSync(path.join(parentDir, f)).isDirectory());
          if (files.length > 0) {
            const altFile = files[0];
            const altPath = path.join(parentDir, altFile);
            const stat = fs.statSync(altPath);
            filesize = stat.size;
            filename = altFile;
            item.relPath = path.join(path.dirname(item.relPath), altFile).replace(/\\/g, '/');
            try {
              const meta = await sharp(altPath).metadata();
              width = meta.width || 1200;
              height = meta.height || 800;
              mimeType = meta.format ? `image/${meta.format}` : 'image/webp';
            } catch {}
          }
        }
      }

      const mediaUrl = `/media/${item.relPath.replace(/^\/+/, '')}`;

      // Check if already in DB
      const existing = await pool.query(`SELECT id FROM media WHERE filename = $1 OR url = $2`, [filename, mediaUrl]);
      if (existing.rows.length > 0) {
        skipped++;
        continue;
      }

      await pool.query(
        `INSERT INTO media (
          alt, alt_urdu, caption, credit, is_approved,
          url, thumbnail_u_r_l, filename, mime_type,
          filesize, width, height, focal_x, focal_y,
          prefix, created_at, updated_at
        ) VALUES (
          $1, $2, $3, 'Alkhidmat Raazi Hospital Media Center', true,
          $4, $4, $5, $6,
          $7, $8, $9, 50, 50,
          'media', NOW(), NOW()
        )`,
        [item.alt, item.altUrdu, item.caption, mediaUrl, filename, mimeType, filesize, width, height]
      );
      inserted++;
    }

    // Also scan all public/media/building/*.webp to ensure all building photos are in
    const buildingDir = path.join(baseMediaDir, 'building');
    if (fs.existsSync(buildingDir)) {
      const bFiles = fs.readdirSync(buildingDir);
      for (const bf of bFiles) {
        const fullB = path.join(buildingDir, bf);
        if (fs.statSync(fullB).isDirectory()) continue;
        const exists = await pool.query(`SELECT id FROM media WHERE filename = $1`, [bf]);
        if (exists.rows.length === 0) {
          const stat = fs.statSync(fullB);
          let w = 1200, h = 800;
          try {
            const m = await sharp(fullB).metadata();
            w = m.width || 1200;
            h = m.height || 800;
          } catch {}
          const nameClean = bf.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
          await pool.query(
            `INSERT INTO media (
              alt, alt_urdu, caption, credit, is_approved,
              url, thumbnail_u_r_l, filename, mime_type,
              filesize, width, height, focal_x, focal_y,
              prefix, created_at, updated_at
            ) VALUES (
              $1, 'الخدمت راضی ہسپتال راولپنڈی', $1, 'Alkhidmat Raazi Hospital', true,
              $2, $2, $3, 'image/webp',
              $4, $5, $6, 50, 50,
              'media', NOW(), NOW()
            )`,
            [`Alkhidmat Raazi Hospital — ${nameClean}`, `/media/building/${bf}`, bf, stat.size, w, h]
          );
          inserted++;
        }
      }
    }

    const totalInDb = await pool.query(`SELECT count(*) FROM media;`);
    console.log(`✅ Media collection seeding complete!`);
    console.log(`   - Newly inserted: ${inserted}`);
    console.log(`   - Pre-existing: ${skipped}`);
    console.log(`   - Total docs in media table: ${totalInDb.rows[0].count}`);
  } catch (err: any) {
    console.error('❌ Error seeding media:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

seedMedia();

import pg from 'pg'

try { process.loadEnvFile('.env.local') } catch {}
try { process.loadEnvFile('.env') } catch {}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URI })

async function run() {
  console.log('Seeding pages and faqs...')

  const pagesData = [
    {
      slug: 'about',
      titleEn: 'About Us — Alkhidmat Raazi Hospital',
      titleUr: 'ہمارے بارے میں — الخدمت راضی ہسپتال',
      excerptEn: 'Established in 2006, Alkhidmat Raazi Hospital is a 250-bed non-profit teaching healthcare institution serving Rawalpindi and surrounding regions.',
      excerptUr: '۲۰۰۶ سے قائم شدہ، الخدمت راضی ہسپتال راولپنڈی میں ۲۵۰ بستروں پر مشتمل ایک معیاری فلاحی ہسپتال ہے۔',
    },
    {
      slug: 'management',
      titleEn: 'Our Management & Governance',
      titleUr: 'ہمارا نظم و نسق و بورڈ',
      excerptEn: 'Board of Governors, institutional leadership, and clinical administration governing Alkhidmat Raazi Hospital Rawalpindi.',
      excerptUr: 'الخدمت راضی ہسپتال راولپنڈی کی انتظامیہ، بورڈ آف گورنرز اور میڈیکل سپرنٹنڈنٹ۔',
    },
    {
      slug: 'contact',
      titleEn: 'Contact, Emergency & Locations',
      titleUr: 'رابطہ، ایمرجنسی و ہسپتال مقامات',
      excerptEn: '24/7 Emergency dialer 051-111-122-333, main campus locations (R-4, R-5, R-6), and appointment guidance.',
      excerptUr: 'چوبیس گھنٹے ایمرجنسی، ہسپتال کے مختلف بلاکس اور رابطہ نمبرز۔',
    },
    {
      slug: 'donate',
      titleEn: 'Patient Welfare Fund & Donations',
      titleUr: 'عطیات و مریض ویلفیئر فنڈ',
      excerptEn: 'Shariah-compliant Zakat and Sadaqah donations supporting free and subsidized medical treatment for deserving patients.',
      excerptUr: 'شریعت کے مطابق زکوٰۃ و صدقات جن کے ذریعے نادار مریضوں کا مکمل مفت یا بھاری رعایت کے ساتھ علاج کیا جاتا ہے۔',
    },
    {
      slug: 'careers',
      titleEn: 'Careers & Faculty Opportunities',
      titleUr: 'ملازمت کے مواقع و فیکلٹی',
      excerptEn: 'Professional medical, nursing, allied health, and administrative employment opportunities at Raazi Hospital.',
      excerptUr: 'الخدمت راضی ہسپتال راولپنڈی میں ڈاکٹرز، نرسنگ اور انتظامی عملے کے لیے ملازمت کے مواقع۔',
    },
    {
      slug: 'e-services',
      titleEn: 'Doorstep E-Services & Home Care',
      titleUr: 'گھر بیٹھے طبی سہولیات و ای سروسز',
      excerptEn: 'Home lab sample collection, certified pharmacy delivery, and official digital laboratory report downloads.',
      excerptUr: 'گھر پر لیب سیمپلنگ، ادویات کی ترسیل اور آن لائن لیب رپورٹس کی تصدیق۔',
    },
  ]

  for (const p of pagesData) {
    const existing = await pool.query('SELECT id FROM pages WHERE slug = $1', [p.slug])
    let pageId: number
    if (existing.rowCount === 0) {
      const ins = await pool.query(
        `INSERT INTO pages (slug, is_active, _status, created_at, updated_at) VALUES ($1, true, 'published', NOW(), NOW()) RETURNING id`,
        [p.slug]
      )
      pageId = ins.rows[0].id

      await pool.query(
        `INSERT INTO pages_locales (_parent_id, _locale, title, excerpt, meta_title, meta_description) VALUES ($1, 'en', $2, $3, $2, $3)`,
        [pageId, p.titleEn, p.excerptEn]
      )
      await pool.query(
        `INSERT INTO pages_locales (_parent_id, _locale, title, excerpt, meta_title, meta_description) VALUES ($1, 'ur', $2, $3, $2, $3)`,
        [pageId, p.titleUr, p.excerptUr]
      )
      console.log(`✓ Inserted page: ${p.slug} (id ${pageId})`)
    } else {
      pageId = existing.rows[0].id
      console.log(`Page ${p.slug} already exists (id ${pageId})`)
    }
  }

  // FAQs
  const faqsData = [
    {
      category: 'appointments',
      qEn: 'How can I consult a specialist doctor at Raazi Hospital?',
      qUr: 'راضی ہسپتال میں ماہر ڈاکٹر کو کیسے دکھایا جا سکتا ہے؟',
      aEn: 'Walk into our Outpatient Clinics (OPD) during the doctor scheduled consulting hours or call our central helpline 051-111-122-333 for desk assistance.',
      aUr: 'ڈاکٹر کے مقررہ او پی ڈی اوقات میں ہسپتال تشریف لائیں یا ہیلپ لائن 122-333-111-051 پر رابطہ کریں۔',
      order: 1,
    },
    {
      category: 'emergency',
      qEn: 'Is the Emergency Department open 24/7?',
      qUr: 'کیا ایمرجنسی شعبہ چوبیس گھنٹے کھلا رہتا ہے؟',
      aEn: 'Yes, Raazi Hospital Emergency Department operates 24 hours a day, 365 days a year with on-duty emergency physicians, resuscitation beds, and trauma staff.',
      aUr: 'جی ہاں، ایمرجنسی وارڈ اور ٹراما سنٹر سال کے ۳۶۵ دن اور ۲۴ گھنٹے مکمل فعال رہتا ہے۔',
      order: 2,
    },
    {
      category: 'general',
      qEn: 'Can I view or download my diagnostic lab reports online?',
      qUr: 'کیا لیب ٹیسٹ رپورٹ آن لائن حاصل کی جا سکتی ہے؟',
      aEn: 'Yes! Access our official Lab Portal with your MR Number and receipt token to view certified PDF pathology reports from home.',
      aUr: 'جی ہاں، اپنے ٹوکن اور ایم آر نمبر کے ذریعے آفیشل پورٹل سے باضابطہ کمپیوٹرائزڈ رپورٹ ڈاؤن لوڈ کی جا سکتی ہے۔',
      order: 3,
    },
    {
      category: 'donations',
      qEn: 'Are donations to the Patient Welfare Fund (PWF) Shariah-compliant?',
      qUr: 'کیا پیشنٹ ویلفیئر فنڈ کو زکوٰۃ دینا شرعاً درست ہے؟',
      aEn: 'Yes. 100% of Zakat contributions are managed under strict Shariah compliance through independent verification, ensuring funds are spent directly on deserving, financially constrained patients.',
      aUr: 'جی ہاں، تمام زکوٰۃ شریعت کے مطابق تصدیق شدہ مستحق مریضوں کے ادویات، ٹیسٹ اور سرجری پر خرچ کی جاتی ہے۔',
      order: 4,
    },
    {
      category: 'patient_guide',
      qEn: 'Where are the surgical, gynecological, and diagnostic blocks located?',
      qUr: 'ہسپتال کے مختلف شعبہ جات کن بلاکس میں واقع ہیں؟',
      aEn: 'Raazi Hospital operates across Block R-4 (Diagnostics & Dialysis), Block R-5 (Gynecology, Obstetrics & Paediatrics), and Block R-6 (Surgical & Operation Theatres) in Satellite Town Rawalpindi.',
      aUr: 'ہسپتال کے شعبہ جات بلاک R-4 (ڈائگنوسٹکس و ڈائلیسز)، بلاک R-5 (گائنی و اطفال) اور بلاک R-6 (سرجیکل و آپریشن تھیٹرز) پر مشتمل ہیں۔',
      order: 5,
    },
  ]

  const faqsCount = await pool.query('SELECT COUNT(*) FROM faqs')
  if (parseInt(faqsCount.rows[0].count) === 0) {
    for (const f of faqsData) {
      const ins = await pool.query(
        `INSERT INTO faqs (category, sort_order, is_active, created_at, updated_at) VALUES ($1, $2, true, NOW(), NOW()) RETURNING id`,
        [f.category, f.order]
      )
      const faqId = ins.rows[0].id
      await pool.query(
        `INSERT INTO faqs_locales (_parent_id, _locale, question) VALUES ($1, 'en', $2)`,
        [faqId, f.qEn]
      )
      await pool.query(
        `INSERT INTO faqs_locales (_parent_id, _locale, question) VALUES ($1, 'ur', $2)`,
        [faqId, f.qUr]
      )
      console.log(`✓ Inserted FAQ: ${f.qEn}`)
    }
  } else {
    console.log(`FAQs already seeded (${faqsCount.rows[0].count} rows)`)
  }

  const finalP = await pool.query('SELECT COUNT(*) FROM pages')
  const finalF = await pool.query('SELECT COUNT(*) FROM faqs')
  console.log(`Final Pages: ${finalP.rows[0].count}, Final FAQs: ${finalF.rows[0].count}`)

  await pool.end()
}

run().catch(console.error)

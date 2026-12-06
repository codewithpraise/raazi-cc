try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import pg from 'pg'
const { Pool } = pg

const ALL_PAGES = [
  {
    slug: 'home',
    titleEn: 'Alkhidmat Raazi Hospital — Central Healthcare Portal',
    titleUr: 'الخدمت راضی ہسپتال — مرکزی ہیلتھ کیئر پورٹل',
    excerptEn: 'Alkhidmat Raazi Hospital Rawalpindi is a 250-bed non-profit general teaching hospital providing 24/7 emergency, specialized OPD clinics, and diagnostic care.',
    excerptUr: 'الخدمت راضی ہسپتال راولپنڈی ۲۵۰ بستروں پر مشتمل فلاحی تدریسی ہسپتال ہے جو ۲۴ گھنٹے ایمرجنسی، ماہرین کلینکس اور جدید تشخیصی سہولیات فراہم کرتا ہے۔',
  },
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
  {
    slug: 'emergency',
    titleEn: '24/7 Emergency & Acute Trauma Care',
    titleUr: 'چوبیس گھنٹے ایمرجنسی و ٹراما سینٹر',
    excerptEn: 'Immediate lifesaving medical care, acute trauma stabilization, resuscitation, and 24/7 emergency response.',
    excerptUr: 'ہنگامی طبی امداد، ٹراما کیئر اور چوبیس گھنٹے ایمرجنسی وارڈ کی فوری سہولیات۔',
  },
  {
    slug: 'welfare',
    titleEn: 'Patient Welfare & Zakat Assistance Program',
    titleUr: 'مریض ویلفیئر و زکوٰۃ اسسٹنس پروگرام',
    excerptEn: 'Transparent, Shariah-compliant financial assistance for deserving patients requiring inpatient and surgical care.',
    excerptUr: 'نادار اور مستحق مریضوں کے لیے شریعت کے مطابق مالی معاونت اور ویلفیئر فنڈ۔',
  },
  {
    slug: 'blood-bank',
    titleEn: 'Alkhidmat Raazi Diagnostic & Blood Bank',
    titleUr: 'الخدمت راضی تشخیصی لیبارٹری و بلڈ بینک',
    excerptEn: 'Certified 24/7 Blood Bank, screened blood components, volunteer donor drives, and automated pathology.',
    excerptUr: 'چوبیس گھنٹے تصدیق شدہ بلڈ بینک، بلڈ سکریننگ اور خون کی فوری دستیابی۔',
  },
  {
    slug: 'pharmacy',
    titleEn: '24/7 Hospital Pharmacy & Medicine Delivery',
    titleUr: 'چوبیس گھنٹے ہسپتال فارمیسی',
    excerptEn: 'Licensed hospital pharmacy stocking temperature-controlled genuine medicines and surgical disposables.',
    excerptUr: 'مستند اور معیاری ادویات کی چوبیس گھنٹے فراہمی کے ساتھ ہسپتال فارمیسی۔',
  },
  {
    slug: 'licenses',
    titleEn: 'Healthcare Licensure & Regulatory Accreditations',
    titleUr: 'ہیلتھ کیئر لائسنس و منظوری کے سرٹیفکیٹس',
    excerptEn: 'Punjab Healthcare Commission (PHC) certified standards, PM&DC faculty recognitions, and legal compliance.',
    excerptUr: 'پنجاب ہیلتھ کیئر کمیشن سے باقاعدہ لائسنس یافتہ اور تسلیم شدہ فلاحی ہسپتال۔',
  },
  {
    slug: 'patient-guide',
    titleEn: 'Patient & Visitor Orientation Guide',
    titleUr: 'مریض و تیماردار رہنمائی گائیڈ',
    excerptEn: 'Step-by-step visitor instructions: OPD token acquisition, consulting rooms, lab sample collection, and pharmacy.',
    excerptUr: 'ہسپتال آمد، او پی ڈی پرچی کا حصول، ڈاکٹر سے معائنہ اور لیب ٹیسٹ کروانے کا مکمل طریقہ کار۔',
  },
  {
    slug: 'locations',
    titleEn: 'Campus Blocks R-1 to R-10 Directory & Maps',
    titleUr: 'کیمپس بلاکس R-1 تا R-10 ڈائریکٹری اور نقشہ جات',
    excerptEn: 'Chandni Chowk main campus facility directory with GPS navigation, wayfinding floor maps, and block index.',
    excerptUr: 'چاندنی چوک راولپنڈی میں ہسپتال کے تمام بلاکس، شعبہ جات اور فلور ڈائریکٹری۔',
  },
  {
    slug: 'services',
    titleEn: 'Clinical Services & Diagnostic Facilities Overview',
    titleUr: 'طبی سہولیات و تشخیصی شعبہ جات',
    excerptEn: 'Comprehensive range of 25 specialized clinical services from Inpatient Wards and Dialysis to NICU and Laparoscopy.',
    excerptUr: 'الخدمت راضی ہسپتال کی تمام ۲۵ بنیادی اور خصوصی طبی سہولیات کی تفصیلات۔',
  },
  {
    slug: 'doctors',
    titleEn: 'Medical Specialists & Consultant Faculty',
    titleUr: 'ماہر معالجین و کنسلٹنٹس فیکلٹی',
    excerptEn: '159 verified PM&DC specialist doctors, professors, and surgeons across 25 medical disciplines.',
    excerptUr: 'الخدمت راضی ہسپتال کے ۱۵۹ مستند کنسلٹنٹس، پروفیسر صاحبان اور سرجنز کی فہرست۔',
  },
]

function makeLexicalContent(textEn: string) {
  return {
    root: {
      type: 'root',
      format: '',
      indent: 0,
      version: 1,
      direction: 'ltr',
      children: [
        {
          type: 'paragraph',
          format: '',
          indent: 0,
          version: 1,
          direction: 'ltr',
          children: [
            {
              type: 'text',
              detail: 0,
              format: 0,
              mode: 'normal',
              style: '',
              text: textEn,
              version: 1,
            },
          ],
        },
      ],
    },
  }
}

async function seedAndSyncPages() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URI,
    ssl: { rejectUnauthorized: false },
  })

  try {
    console.log('Synchronizing all 16 hospital pages in PostgreSQL...')

    for (const page of ALL_PAGES) {
      const now = new Date()

      // 1. Check if page exists in `pages`
      const existingRes = await pool.query(`SELECT id FROM pages WHERE slug = $1`, [page.slug])
      let pageId: number

      if (existingRes.rows.length === 0) {
        const insertRes = await pool.query(
          `INSERT INTO pages (slug, is_active, updated_at, created_at, _status)
           VALUES ($1, true, $2, $3, 'published')
           RETURNING id`,
          [page.slug, now, now]
        )
        pageId = insertRes.rows[0].id
        console.log(`+ Created page [${page.slug}] with ID: ${pageId}`)
      } else {
        pageId = existingRes.rows[0].id
        await pool.query(
          `UPDATE pages SET is_active = true, _status = 'published', updated_at = $1 WHERE id = $2`,
          [now, pageId]
        )
        console.log(`= Verified page [${page.slug}] with ID: ${pageId}`)
      }

      // 2. Insert or update English locale in `pages_locales`
      await pool.query(
        `DELETE FROM pages_locales WHERE _parent_id = $1 AND _locale = 'en'`,
        [pageId]
      )
      await pool.query(
        `INSERT INTO pages_locales (_parent_id, _locale, title, excerpt, content, meta_title, meta_description)
         VALUES ($1, 'en', $2, $3, $4, $5, $6)`,
        [
          pageId,
          page.titleEn,
          page.excerptEn,
          JSON.stringify(makeLexicalContent(page.excerptEn)),
          `${page.titleEn} | Raazi Hospital`,
          page.excerptEn,
        ]
      )

      // 3. Insert or update Urdu locale in `pages_locales`
      await pool.query(
        `DELETE FROM pages_locales WHERE _parent_id = $1 AND _locale = 'ur'`,
        [pageId]
      )
      await pool.query(
        `INSERT INTO pages_locales (_parent_id, _locale, title, excerpt, content, meta_title, meta_description)
         VALUES ($1, 'ur', $2, $3, $4, $5, $6)`,
        [
          pageId,
          page.titleUr,
          page.excerptUr,
          JSON.stringify(makeLexicalContent(page.excerptUr)),
          `${page.titleUr} | الخدمت راضی ہسپتال`,
          page.excerptUr,
        ]
      )

      // 4. Ensure version entry in `_pages_v`
      const vExisting = await pool.query(
        `SELECT id FROM _pages_v WHERE parent_id = $1 AND latest = true`,
        [pageId]
      )

      let vId: number
      if (vExisting.rows.length === 0) {
        const vInsert = await pool.query(
          `INSERT INTO _pages_v (parent_id, version_slug, version_is_active, version_updated_at, version_created_at, version__status, created_at, updated_at, latest)
           VALUES ($1, $2, true, $3, $4, 'published', $5, $6, true)
           RETURNING id`,
          [pageId, page.slug, now, now, now, now]
        )
        vId = vInsert.rows[0].id
      } else {
        vId = vExisting.rows[0].id
        await pool.query(
          `UPDATE _pages_v SET version_slug = $1, version_is_active = true, version__status = 'published', updated_at = $2 WHERE id = $3`,
          [page.slug, now, vId]
        )
      }

      // 5. Ensure `_pages_v_locales` has both 'en' and 'ur'
      await pool.query(
        `DELETE FROM _pages_v_locales WHERE _parent_id = $1`,
        [vId]
      )

      await pool.query(
        `INSERT INTO _pages_v_locales (_parent_id, _locale, version_title, version_excerpt, version_content, version_meta_title, version_meta_description)
         VALUES ($1, 'en', $2, $3, $4, $5, $6),
                ($1, 'ur', $7, $8, $9, $10, $11)`,
        [
          vId,
          page.titleEn,
          page.excerptEn,
          JSON.stringify(makeLexicalContent(page.excerptEn)),
          `${page.titleEn} | Raazi Hospital`,
          page.excerptEn,
          page.titleUr,
          page.excerptUr,
          JSON.stringify(makeLexicalContent(page.excerptUr)),
          `${page.titleUr} | الخدمت راضی ہسپتال`,
          page.excerptUr,
        ]
      )
    }

    const totalPages = await pool.query(`SELECT COUNT(*) FROM pages`)
    const totalVersions = await pool.query(`SELECT COUNT(*) FROM _pages_v WHERE latest = true`)
    console.log(`\n🎉 Success! Total published pages: ${totalPages.rows[0].count}`)
    console.log(`🎉 Total active version docs: ${totalVersions.rows[0].count}`)
  } catch (err: any) {
    console.error('Error in seedAndSyncPages:', err.message)
    process.exit(1)
  } finally {
    await pool.end()
  }
}

seedAndSyncPages()

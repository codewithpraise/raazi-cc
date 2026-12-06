import pg from 'pg'

try { process.loadEnvFile('.env.local') } catch {}
try { process.loadEnvFile('.env') } catch {}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URI })

async function run() {
  console.log('Seeding CMS globals in database...')

  // 1. Homepage Global
  const homepageCheck = await pool.query('SELECT COUNT(*) FROM homepage')
  if (parseInt(homepageCheck.rows[0].count) === 0) {
    console.log('Inserting homepage row...')
    await pool.query(`
      INSERT INTO homepage (
        id, hero_c_t_a_primary_href, hero_c_t_a_secondary_href, hero_video_id,
        banner_active, banner_type, updated_at, created_at
      ) VALUES (
        1, '#homepage-consultants', '/emergency', '0c7_AwrUvZk',
        false, 'info', NOW(), NOW()
      ) ON CONFLICT (id) DO NOTHING
    `)

    // Sync sequences
    await pool.query(`
      SELECT setval(pg_get_serial_sequence('homepage_locales', 'id'), COALESCE((SELECT MAX(id) FROM homepage_locales), 1))
    `).catch(() => {})

    console.log('Inserting homepage English locale...')
    await pool.query(`
      INSERT INTO homepage_locales (
        _locale, _parent_id, hero_headline, hero_subheadline,
        hero_c_t_a_primary_label, hero_c_t_a_secondary_label,
        featured_doctors_heading, featured_services_heading, impact_heading
      ) VALUES (
        'en', 1,
        'To provide quality healthcare services at an affordable cost (not for profit)',
        'A Hospital with excellent professional services to community in accordance with the principles of Islam.',
        'Find a Consultant', '24/7 Emergency Care',
        'Specialist Consultants & Faculty', 'Clinical Services & Diagnostics',
        '20 Years of Compassion & Tangible Lifesaving Impact'
      )
    `)

    console.log('Inserting homepage Urdu locale...')
    await pool.query(`
      INSERT INTO homepage_locales (
        _locale, _parent_id, hero_headline, hero_subheadline,
        hero_c_t_a_primary_label, hero_c_t_a_secondary_label,
        featured_doctors_heading, featured_services_heading, impact_heading
      ) VALUES (
        'ur', 1,
        'معیاری طبی خدمات مناسب اور بلا منافع لاگت پر فراہم کرنا',
        'اصولِ اسلام کے عین مطابق معاشرے کو بہترین پیشہ ورانہ طبی سہولیات فراہم کرنے والا ہسپتال۔',
        'کنسلٹنٹ تلاش کریں', '۲۴/۷ ایمرجنسی خدمات',
        'ماہر کنسلٹنٹس و فیکلٹی', 'کلینیکل سہولیات و ڈائگنوسٹکس',
        '۲۰ سالہ شاندار فلاحی و کلینیکل سفر'
      )
    `)
    console.log('✓ Homepage global seeded.')
  } else {
    console.log('Homepage global already exists, checking locales...')
    const localesCount = await pool.query('SELECT COUNT(*) FROM homepage_locales')
    console.log('Homepage locales count:', localesCount.rows[0].count)
  }

  // 2. Site Settings Global
  const settingsCheck = await pool.query('SELECT COUNT(*) FROM site_settings')
  if (parseInt(settingsCheck.rows[0].count) === 0) {
    console.log('Inserting site_settings row...')
    await pool.query(`
      INSERT INTO site_settings (
        id, site_name, site_name_urdu, tagline, tagline_urdu,
        emergency_number, emergency_number_dialable, emergency_banner_active,
        robots_index, updated_at, created_at
      ) VALUES (
        1, 'Alkhidmat Raazi Hospital', 'الخدمت راضی ہسپتال',
        'Your Health. Our Purpose.', 'آپ کی صحت۔ ہمارا مقصد۔',
        '051 111 122 333', '051111122333', false,
        true, NOW(), NOW()
      ) ON CONFLICT (id) DO NOTHING
    `)

    await pool.query(`
      SELECT setval(pg_get_serial_sequence('site_settings_locales', 'id'), COALESCE((SELECT MAX(id) FROM site_settings_locales), 1))
    `).catch(() => {})

    console.log('Inserting site_settings English locale...')
    await pool.query(`
      INSERT INTO site_settings_locales (
        _locale, _parent_id, meta_description, emergency_banner_text
      ) VALUES (
        'en', 1,
        'Alkhidmat Raazi Hospital Rawalpindi — 24/7 Emergency, Specialist Outpatient Clinics, Dialysis, Diagnostic Laboratory, and Inpatient Care.',
        '24/7 Emergency & Acute Trauma Resuscitation is Active.'
      )
    `)

    console.log('Inserting site_settings Urdu locale...')
    await pool.query(`
      INSERT INTO site_settings_locales (
        _locale, _parent_id, meta_description, emergency_banner_text
      ) VALUES (
        'ur', 1,
        'الخدمت راضی ہسپتال راولپنڈی — چوبیس گھنٹے ایمرجنسی، ماہر کنسلٹنٹس او پی ڈی، ڈائلیسز، تشخیصی لیبارٹری اور ان ڈور سہولیات۔',
        '۲۴ گھنٹے ایمرجنسی اور حادثاتی شعبہ مکمل فعال ہے۔'
      )
    `)
    console.log('✓ Site settings global seeded.')
  } else {
    console.log('Site settings global already exists.')
  }

  // 3. Emergency Banner Global
  const bannerCheck = await pool.query('SELECT COUNT(*) FROM emergency_banner')
  if (parseInt(bannerCheck.rows[0].count) === 0) {
    console.log('Inserting emergency_banner row...')
    await pool.query(`
      INSERT INTO emergency_banner (
        id, is_active, type, link, updated_at, created_at
      ) VALUES (
        1, false, 'info', '/emergency', NOW(), NOW()
      ) ON CONFLICT (id) DO NOTHING
    `)

    await pool.query(`
      SELECT setval(pg_get_serial_sequence('emergency_banner_locales', 'id'), COALESCE((SELECT MAX(id) FROM emergency_banner_locales), 1))
    `).catch(() => {})

    console.log('Inserting emergency_banner English locale...')
    await pool.query(`
      INSERT INTO emergency_banner_locales (
        _locale, _parent_id, message, link_text
      ) VALUES (
        'en', 1,
        '24/7 Emergency & Trauma Center is fully operational.',
        'Emergency Care'
      )
    `)

    console.log('Inserting emergency_banner Urdu locale...')
    await pool.query(`
      INSERT INTO emergency_banner_locales (
        _locale, _parent_id, message, link_text
      ) VALUES (
        'ur', 1,
        'ایمرجنسی و حادثاتی شعبہ چوبیس گھنٹے فعال ہے۔',
        'ایمرجنسی رہنمائی'
      )
    `)
    console.log('✓ Emergency banner global seeded.')
  } else {
    console.log('Emergency banner global already exists.')
  }

  // Verification counts
  const finalH = await pool.query('SELECT * FROM homepage')
  const finalHL = await pool.query('SELECT id, _locale, hero_headline FROM homepage_locales')
  const finalS = await pool.query('SELECT * FROM site_settings')
  const finalB = await pool.query('SELECT * FROM emergency_banner')

  console.log('\n--- VERIFICATION RESULT ---')
  console.log('homepage rows:', finalH.rowCount)
  console.log('homepage_locales rows:', finalHL.rows)
  console.log('site_settings rows:', finalS.rowCount)
  console.log('emergency_banner rows:', finalB.rowCount)

  await pool.end()
}

run().catch(console.error)

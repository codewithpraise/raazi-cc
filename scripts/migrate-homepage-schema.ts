import pg from 'pg'

try { process.loadEnvFile('.env.local') } catch {}
try { process.loadEnvFile('.env') } catch {}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URI })

async function run() {
  console.log('Running schema migration on homepage_locales...')
  
  await pool.query(`
    ALTER TABLE homepage_locales 
    ADD COLUMN IF NOT EXISTS welcome_badge varchar,
    ADD COLUMN IF NOT EXISTS featured_doctors_subheading varchar,
    ADD COLUMN IF NOT EXISTS featured_services_subheading varchar,
    ADD COLUMN IF NOT EXISTS impact_badge varchar,
    ADD COLUMN IF NOT EXISTS home_services_badge varchar,
    ADD COLUMN IF NOT EXISTS home_services_heading varchar,
    ADD COLUMN IF NOT EXISTS home_services_subheading varchar;
  `)
  console.log('✓ Columns added successfully.')

  // Update English locale with default texts
  await pool.query(`
    UPDATE homepage_locales SET
      welcome_badge = 'Welcome to Alkhidmat Raazi Hospital Rawalpindi',
      featured_doctors_subheading = 'Verified clinical specialists and consultant physicians at Alkhidmat Raazi Hospital.',
      featured_services_subheading = 'Comprehensive emergency, outpatient, inpatient and specialized healthcare.',
      impact_badge = 'Raazi Hospital Impact Report 2024–2025',
      home_services_badge = 'Certified Doorstep Healthcare',
      home_services_heading = 'Home Services',
      home_services_subheading = 'Direct hospital home services: certified lab sample collection, verified pharmacy delivery, and diagnostic assistance.'
    WHERE _locale = 'en';
  `)

  // Update Urdu locale with default texts
  await pool.query(`
    UPDATE homepage_locales SET
      welcome_badge = 'الخدمت راضی ہسپتال راولپنڈی میں خوش آمدید',
      featured_doctors_subheading = 'الخدمت راضی ہسپتال راولپنڈی کے مستند کنسلٹنٹس و ماہر معالجین',
      featured_services_subheading = 'چوبیس گھنٹے ایمرجنسی، ماہرین او پی ڈی، ڈائگنوسٹکس اور ان ڈور علاج کی سہولیات۔',
      impact_badge = 'راضی امپیکٹ رپورٹ ۲۰۲۴-۲۰۲۵',
      home_services_badge = 'طبی سہولیات آپ کی دہلیز پر',
      home_services_heading = 'ہوم سروسز',
      home_services_subheading = 'گھر بیٹھے لیب ٹیسٹ سیمپلنگ، مستند ادویات کی فراہمی اور تشخیصی رہنمائی کی سہولت'
    WHERE _locale = 'ur';
  `)

  console.log('✓ Default texts updated for locales.')

  const check = await pool.query(`SELECT _locale, welcome_badge, featured_doctors_heading, featured_doctors_subheading FROM homepage_locales`)
  console.log('Current rows:', check.rows)

  await pool.end()
}

run().catch(console.error)

try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}

import pg from 'pg';
const { Pool } = pg;

async function main() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URI,
    ssl: { rejectUnauthorized: false }
  });

  console.log('=== PUBLISHING ALL CMS CONTENT COLLECTIONS ===');

  // 1. Pages
  console.log('\n--- 1. Pages ---');
  const pagesBefore = await pool.query(`SELECT id, slug, _status, is_active FROM pages;`);
  console.log('Pages Before:', pagesBefore.rows);

  await pool.query(`UPDATE pages SET _status = 'published', is_active = true;`);
  try {
    await pool.query(`UPDATE _pages_v SET version__status = 'published', version_is_active = true;`);
  } catch (e: any) {
    console.log('Note on _pages_v:', e.message);
  }
  const pagesAfter = await pool.query(`SELECT id, slug, _status, is_active FROM pages;`);
  console.log('Pages After:', pagesAfter.rows);

  // 2. News Articles
  console.log('\n--- 2. News Articles ---');
  await pool.query(`UPDATE news_articles SET _status = 'published', is_active = true;`);
  try {
    await pool.query(`UPDATE _news_articles_v SET version__status = 'published', version_is_active = true;`);
  } catch (e: any) {
    console.log('Note on _news_articles_v:', e.message);
  }
  const newsAfter = await pool.query(`SELECT id, slug, _status, is_active FROM news_articles;`);
  console.log('News Articles After:', newsAfter.rows);

  // 3. Careers
  console.log('\n--- 3. Careers ---');
  await pool.query(`UPDATE careers SET _status = 'published', is_active = true;`);
  try {
    await pool.query(`UPDATE _careers_v SET version__status = 'published', version_is_active = true;`);
  } catch (e: any) {
    console.log('Note on _careers_v:', e.message);
  }
  const careersAfter = await pool.query(`SELECT id, slug, _status, is_active FROM careers;`);
  console.log('Careers After:', careersAfter.rows);

  // 4. Legal Documents
  console.log('\n--- 4. Legal Documents ---');
  await pool.query(`UPDATE legal_documents SET _status = 'published', is_active = true, legal_approved = true;`);
  try {
    await pool.query(`UPDATE _legal_documents_v SET version__status = 'published', version_is_active = true, version_legal_approved = true;`);
  } catch (e: any) {
    console.log('Note on _legal_documents_v:', e.message);
  }
  const legalAfter = await pool.query(`SELECT id, slug, _status, is_active, legal_approved FROM legal_documents;`);
  console.log('Legal Documents After:', legalAfter.rows);

  // 5. Donation Campaigns
  console.log('\n--- 5. Donation Campaigns ---');
  await pool.query(`UPDATE donation_campaigns SET is_active = true, alkhidmat_authorized = true, zakat_eligible = true;`);
  const donationsAfter = await pool.query(`SELECT id, is_active, alkhidmat_authorized FROM donation_campaigns;`);
  console.log('Donations After:', donationsAfter.rows);

  await pool.end();
  console.log('\nAll CMS collections successfully published and activated.');
}

main().catch(e => {
  console.error('Fatal error during content publishing:', e);
  process.exit(1);
});

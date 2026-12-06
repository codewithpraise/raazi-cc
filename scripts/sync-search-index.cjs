const fs = require('fs');
const env = fs.readFileSync('.env.local', 'utf8');
const match = env.match(/^DATABASE_URI=([^\r\n]+)/m);
const stagingUri = match ? match[1].trim() : process.env.DATABASE_URI;
const prodUri = (process.env.DATABASE_URI || '');
const { Pool } = require('pg');

async function syncDb(uri, label) {
  console.log(`\n==================================================`);
  console.log(`--- Syncing & Backfilling Search Index for ${label} ---`);
  console.log(`==================================================`);
  const pool = new Pool({ connectionString: uri });

  try {
    // 1. Fetch all doctors and their names
    const allDocsQuery = `
      SELECT 
        d.id as doc_id,
        d.title as doc_prefix,
        dl.name as doc_name,
        dl._locale
      FROM doctors d
      JOIN doctors_locales dl ON dl._parent_id = d.id
      WHERE d._status = 'published';
    `;
    const allDocs = await pool.query(allDocsQuery);
    console.log(`Authoritative active doctors in DB: ${allDocs.rows.length}`);

    let doctorSyncCount = 0;
    for (const doc of allDocs.rows) {
      let finalTitle = doc.doc_name?.trim() || '';
      const prefix = doc.doc_prefix?.trim() || 'Dr.';

      if (finalTitle) {
        if (!finalTitle.startsWith('Dr') && !finalTitle.startsWith('Prof') && !finalTitle.startsWith(prefix)) {
          finalTitle = `${prefix} ${finalTitle}`.trim();
        }
      } else {
        finalTitle = `${prefix} Consultant #${doc.doc_id}`;
      }

      // Check if search_rels already links this doctor
      const relCheck = await pool.query(
        `SELECT parent_id FROM search_rels WHERE doctors_id = $1 LIMIT 1`,
        [doc.doc_id]
      );

      let searchId;
      if (relCheck.rows.length > 0) {
        searchId = relCheck.rows[0].parent_id;
        // Update search priority
        await pool.query(`UPDATE search SET priority = 20, updated_at = NOW() WHERE id = $1`, [searchId]);
      } else {
        // Create new search item
        const sRes = await pool.query(
          `INSERT INTO search (priority, created_at, updated_at) VALUES (20, NOW(), NOW()) RETURNING id`
        );
        searchId = sRes.rows[0].id;

        // Create relation
        await pool.query(
          `INSERT INTO search_rels (parent_id, path, doctors_id) VALUES ($1, 'doc', $2)`,
          [searchId, doc.doc_id]
        );
      }

      // Upsert localized search title in search_locales
      const locCheck = await pool.query(
        `SELECT id FROM search_locales WHERE _parent_id = $1 AND _locale = $2`,
        [searchId, doc._locale]
      );

      if (locCheck.rows.length > 0) {
        await pool.query(
          `UPDATE search_locales SET title = $1 WHERE _parent_id = $2 AND _locale = $3`,
          [finalTitle, searchId, doc._locale]
        );
      } else {
        await pool.query(
          `INSERT INTO search_locales (_parent_id, _locale, title) VALUES ($1, $2, $3)`,
          [searchId, doc._locale, finalTitle]
        );
      }
      doctorSyncCount++;
    }
    console.log(`Synchronized & verified ${doctorSyncCount} doctor search records`);

    // 2. Sync departments
    const deptQuery = `
      SELECT 
        d.id as dept_id,
        dl.name as dept_name,
        dl._locale
      FROM departments d
      JOIN departments_locales dl ON dl._parent_id = d.id
      WHERE d._status = 'published';
    `;
    const depts = await pool.query(deptQuery);
    for (const dept of depts.rows) {
      const relCheck = await pool.query(
        `SELECT parent_id FROM search_rels WHERE departments_id = $1 LIMIT 1`,
        [dept.dept_id]
      );

      let searchId;
      if (relCheck.rows.length > 0) {
        searchId = relCheck.rows[0].parent_id;
      } else {
        const sRes = await pool.query(
          `INSERT INTO search (priority, created_at, updated_at) VALUES (15, NOW(), NOW()) RETURNING id`
        );
        searchId = sRes.rows[0].id;
        await pool.query(
          `INSERT INTO search_rels (parent_id, path, departments_id) VALUES ($1, 'doc', $2)`,
          [searchId, dept.dept_id]
        );
      }

      const locCheck = await pool.query(
        `SELECT id FROM search_locales WHERE _parent_id = $1 AND _locale = $2`,
        [searchId, dept._locale]
      );
      if (locCheck.rows.length > 0) {
        await pool.query(
          `UPDATE search_locales SET title = $1 WHERE _parent_id = $2 AND _locale = $3`,
          [dept.dept_name, searchId, dept._locale]
        );
      } else {
        await pool.query(
          `INSERT INTO search_locales (_parent_id, _locale, title) VALUES ($1, $2, $3)`,
          [searchId, dept._locale, dept.dept_name]
        );
      }
    }
    console.log(`Synchronized ${depts.rows.length} department search records`);

    // 3. Sync services
    const servQuery = `
      SELECT 
        s.id as serv_id,
        sl.name as serv_name,
        sl._locale
      FROM services s
      JOIN services_locales sl ON sl._parent_id = s.id
      WHERE s._status = 'published';
    `;
    const servs = await pool.query(servQuery);
    for (const serv of servs.rows) {
      const relCheck = await pool.query(
        `SELECT parent_id FROM search_rels WHERE services_id = $1 LIMIT 1`,
        [serv.serv_id]
      );

      let searchId;
      if (relCheck.rows.length > 0) {
        searchId = relCheck.rows[0].parent_id;
      } else {
        const sRes = await pool.query(
          `INSERT INTO search (priority, created_at, updated_at) VALUES (15, NOW(), NOW()) RETURNING id`
        );
        searchId = sRes.rows[0].id;
        await pool.query(
          `INSERT INTO search_rels (parent_id, path, services_id) VALUES ($1, 'doc', $2)`,
          [searchId, serv.serv_id]
        );
      }

      const locCheck = await pool.query(
        `SELECT id FROM search_locales WHERE _parent_id = $1 AND _locale = $2`,
        [searchId, serv._locale]
      );
      if (locCheck.rows.length > 0) {
        await pool.query(
          `UPDATE search_locales SET title = $1 WHERE _parent_id = $2 AND _locale = $3`,
          [serv.serv_name, searchId, serv._locale]
        );
      } else {
        await pool.query(
          `INSERT INTO search_locales (_parent_id, _locale, title) VALUES ($1, $2, $3)`,
          [searchId, serv._locale, serv.serv_name]
        );
      }
    }
    console.log(`Synchronized ${servs.rows.length} service search records`);

    // 4. Quality Audit: Count remaining truncated "Dr." titles
    const badDrCount = await pool.query(`SELECT count(1) as cnt FROM search_locales WHERE title = 'Dr.' OR title = 'Dr'`);
    console.log(`Audit: Remaining truncated 'Dr.' entries in ${label}: ${badDrCount.rows[0].cnt}`);

    const totalSearch = await pool.query(`SELECT count(1) as cnt FROM search`);
    console.log(`Audit: Total search index records in ${label}: ${totalSearch.rows[0].cnt}`);

    // Print top sample
    const sample = await pool.query(`
      SELECT s.id, sl.title, sl._locale 
      FROM search s 
      JOIN search_locales sl ON sl._parent_id = s.id 
      WHERE sl.title LIKE '%Dr%'
      ORDER BY s.id ASC LIMIT 5
    `);
    console.log(`Audit: Sample doctor search rows:`, sample.rows);
  } finally {
    await pool.end();
  }
}

async function main() {
  console.log('Staging URI:', stagingUri ? stagingUri.replace(/:[^:@]+@/, ':***@') : 'UNDEFINED');
  console.log('Prod URI:   ', prodUri ? prodUri.replace(/:[^:@]+@/, ':***@') : 'UNDEFINED');

  await syncDb(stagingUri, 'raazi_staging');
  await syncDb(prodUri, 'neondb production');
}

main().catch(console.error);

const { Pool } = require('pg');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const dbUrl = envFile.match(/^DATABASE_URI=(.*)/m)[1].trim().replace(/^['"]|['"]$/g, '');
const pool = new Pool({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

async function check() {
  const articles = await pool.query(`
    SELECT na.id, na.slug, na.category, na.published_at, nal.title, nal.excerpt, na.is_active
    FROM news_articles na 
    LEFT JOIN news_articles_locales nal ON nal._parent_id = na.id AND nal._locale = 'en'
    ORDER BY na.published_at DESC
  `);
  console.log('News Articles in DB count:', articles.rows.length);
  console.log('News Articles:', articles.rows);

  const kv = await pool.query(`SELECT data FROM payload_kv WHERE key = 'website_content_studio_data'`);
  if (kv.rows.length > 0) {
    const data = kv.rows[0].data;
    console.log('Studio newsSections count:', (data.newsSections || []).length);
    console.log('Studio newsSections:', JSON.stringify(data.newsSections, null, 2));
    console.log('Studio newsArticles exists?', Boolean(data.newsArticles));
  }
  await pool.end();
}
check();


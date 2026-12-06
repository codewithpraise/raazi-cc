try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import pg from 'pg';
const { Pool } = pg;

async function syncPagesImagesTables() {
  console.log('Synchronizing PostgreSQL schema for pages_images and pages_images_locales...');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URI,
    ssl: { rejectUnauthorized: false },
  });

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS pages_images (
        _order integer NOT NULL,
        _parent_id integer NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
        id character varying PRIMARY KEY,
        image_id integer REFERENCES media(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS pages_images_locales (
        caption character varying,
        _locale character varying NOT NULL,
        _parent_id character varying NOT NULL REFERENCES pages_images(id) ON DELETE CASCADE,
        id serial PRIMARY KEY
      );

      CREATE INDEX IF NOT EXISTS pages_images_order_idx ON pages_images (_order);
      CREATE INDEX IF NOT EXISTS pages_images_parent_id_idx ON pages_images (_parent_id);
      CREATE INDEX IF NOT EXISTS pages_images_image_id_idx ON pages_images (image_id);
      CREATE INDEX IF NOT EXISTS pages_images_locales_parent_id_idx ON pages_images_locales (_parent_id);
      CREATE INDEX IF NOT EXISTS pages_images_locales_locale_idx ON pages_images_locales (_locale);
    `);
    console.log('✅ Tables pages_images and pages_images_locales successfully created/verified in PostgreSQL!');
  } catch (err: any) {
    console.error('❌ Failed to create tables:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

syncPagesImagesTables();

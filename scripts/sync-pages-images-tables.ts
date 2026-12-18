try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import pg from 'pg';
const { Pool } = pg;

async function syncPagesAndNewsMediaTables() {
  console.log('Synchronizing PostgreSQL schema for pages/news galleries and image placement columns...');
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

      ALTER TABLE pages ADD COLUMN IF NOT EXISTS image_position character varying DEFAULT 'bottom';
      ALTER TABLE pages ADD COLUMN IF NOT EXISTS image_size character varying DEFAULT 'balanced';
      ALTER TABLE _pages_v ADD COLUMN IF NOT EXISTS version_image_position character varying DEFAULT 'bottom';
      ALTER TABLE _pages_v ADD COLUMN IF NOT EXISTS version_image_size character varying DEFAULT 'balanced';

      CREATE TABLE IF NOT EXISTS news_articles_images (
        _order integer NOT NULL,
        _parent_id integer NOT NULL REFERENCES news_articles(id) ON DELETE CASCADE,
        id character varying PRIMARY KEY,
        image_id integer REFERENCES media(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS news_articles_images_locales (
        caption character varying,
        _locale character varying NOT NULL,
        _parent_id character varying NOT NULL REFERENCES news_articles_images(id) ON DELETE CASCADE,
        id serial PRIMARY KEY
      );

      CREATE TABLE IF NOT EXISTS _news_articles_v_version_images (
        _order integer NOT NULL,
        _parent_id integer NOT NULL REFERENCES _news_articles_v(id) ON DELETE CASCADE,
        id serial PRIMARY KEY,
        image_id integer REFERENCES media(id) ON DELETE SET NULL,
        _uuid character varying
      );

      CREATE TABLE IF NOT EXISTS _news_articles_v_version_images_locales (
        caption character varying,
        _locale character varying NOT NULL,
        _parent_id integer NOT NULL REFERENCES _news_articles_v_version_images(id) ON DELETE CASCADE,
        id serial PRIMARY KEY
      );

      CREATE INDEX IF NOT EXISTS news_articles_images_order_idx ON news_articles_images (_order);
      CREATE INDEX IF NOT EXISTS news_articles_images_parent_id_idx ON news_articles_images (_parent_id);
      CREATE INDEX IF NOT EXISTS news_articles_images_image_id_idx ON news_articles_images (image_id);
      CREATE INDEX IF NOT EXISTS news_articles_images_locales_parent_id_idx ON news_articles_images_locales (_parent_id);
      CREATE INDEX IF NOT EXISTS news_articles_images_locales_locale_idx ON news_articles_images_locales (_locale);

      ALTER TABLE news_articles ADD COLUMN IF NOT EXISTS image_position character varying DEFAULT 'bottom';
      ALTER TABLE news_articles ADD COLUMN IF NOT EXISTS image_size character varying DEFAULT 'balanced';
      ALTER TABLE _news_articles_v ADD COLUMN IF NOT EXISTS version_image_position character varying DEFAULT 'bottom';
      ALTER TABLE _news_articles_v ADD COLUMN IF NOT EXISTS version_image_size character varying DEFAULT 'balanced';
    `);
    console.log('✅ All pages & news_articles image gallery + placement columns verified in PostgreSQL!');
  } catch (err: any) {
    console.error('❌ Failed to synchronize tables:', err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

syncPagesAndNewsMediaTables();

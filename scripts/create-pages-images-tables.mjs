import pg from 'pg';
const { Pool } = pg;

const dbs = [
  (process.env.DATABASE_URI || ''),
  (process.env.DATABASE_URI || '')
];

for (const uri of dbs) {
  const pool = new Pool({ connectionString: uri, ssl: { rejectUnauthorized: false } });
  await pool.query(`
    CREATE TABLE IF NOT EXISTS pages_images (
      _order integer NOT NULL,
      _parent_id integer NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
      id character varying PRIMARY KEY,
      image_id integer REFERENCES media(id) ON DELETE SET NULL,
      caption character varying
    );
    CREATE INDEX IF NOT EXISTS pages_images_order_idx ON pages_images(_order);
    CREATE INDEX IF NOT EXISTS pages_images_parent_id_idx ON pages_images(_parent_id);
    CREATE INDEX IF NOT EXISTS pages_images_image_idx ON pages_images(image_id);

    CREATE TABLE IF NOT EXISTS _pages_v_version_images (
      _order integer NOT NULL,
      _parent_id integer NOT NULL REFERENCES _pages_v(id) ON DELETE CASCADE,
      id serial PRIMARY KEY,
      image_id integer REFERENCES media(id) ON DELETE SET NULL,
      caption character varying,
      _uuid character varying
    );
    CREATE INDEX IF NOT EXISTS _pages_v_version_images_order_idx ON _pages_v_version_images(_order);
    CREATE INDEX IF NOT EXISTS _pages_v_version_images_parent_id_idx ON _pages_v_version_images(_parent_id);
    CREATE INDEX IF NOT EXISTS _pages_v_version_images_image_idx ON _pages_v_version_images(image_id);
  `);
  console.log('Done for:', uri.split('/').pop());
  await pool.end();
}

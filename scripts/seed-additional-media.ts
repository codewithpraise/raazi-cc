try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}
import fs from 'fs';
import path from 'path';
import pg from 'pg';
import sharp from 'sharp';

const { Pool } = pg;

async function seedMore() {
  console.log('🖼️ Seeding additional hero, gallery, and portrait assets...');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URI,
    ssl: { rejectUnauthorized: false },
  });

  const baseMedia = path.resolve(process.cwd(), 'public/media');
  const folders = [
    { dir: 'hero', prefix: 'hero', label: 'Hospital Hero Visual' },
    { dir: 'gallery', prefix: 'gallery', label: 'Clinical Facilities & Diagnostic Units' },
    { dir: 'doctors/portraits-normalized', prefix: 'doctors', label: 'Medical Staff Consultant' },
  ];

  let added = 0;
  for (const { dir, prefix, label } of folders) {
    const fullDir = path.join(baseMedia, dir);
    if (!fs.existsSync(fullDir)) continue;

    const files = fs.readdirSync(fullDir).filter(f => f.endsWith('.webp') || f.endsWith('.jpg') || f.endsWith('.png'));
    for (const f of files.slice(0, 15)) {
      const filePath = path.join(fullDir, f);
      const stat = fs.statSync(filePath);
      const exists = await pool.query(`SELECT id FROM media WHERE filename = $1`, [f]);
      if (exists.rows.length > 0) continue;

      let w = 1200, h = 800;
      try {
        const m = await sharp(filePath).metadata();
        w = m.width || 1200;
        h = m.height || 800;
      } catch {}

      const cleanName = f.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      const url = `/media/${dir}/${f}`;
      const mime = f.endsWith('.png') ? 'image/png' : f.endsWith('.jpg') ? 'image/jpeg' : 'image/webp';

      await pool.query(
        `INSERT INTO media (
          alt, alt_urdu, caption, credit, is_approved,
          url, thumbnail_u_r_l, filename, mime_type,
          filesize, width, height, focal_x, focal_y,
          prefix, created_at, updated_at
        ) VALUES (
          $1, 'الخدمت راضی ہسپتال راولپنڈی', $2, 'Alkhidmat Raazi Hospital Media Center', true,
          $3, $3, $4, $5,
          $6, $7, $8, 50, 50,
          'media', NOW(), NOW()
        )`,
        [`${label} — ${cleanName}`, `${label} documentation at Alkhidmat Raazi Hospital`, url, f, mime, stat.size, w, h]
      );
      added++;
    }
  }

  const finalCount = await pool.query(`SELECT count(*) FROM media;`);
  console.log(`✅ Added ${added} additional media files. Total in DB: ${finalCount.rows[0].count}`);
  await pool.end();
}

seedMore().catch(console.error);

try { process.loadEnvFile?.('.env.local'); } catch {}
try { process.loadEnvFile?.('.env'); } catch {}

import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import pg from 'pg';
const { Pool } = pg;

function walkDir(dir: string, fileList: string[] = []): string[] {
  if (!fs.existsSync(dir)) return fileList;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      walkDir(fullPath, fileList);
    } else {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

function cleanTitle(filename: string): string {
  const base = path.parse(filename).name;
  return base
    .replace(/^raazi-/, '')
    .replace(/^dr-/, 'Dr. ')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, l => l.toUpperCase());
}

async function main() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URI,
    ssl: { rejectUnauthorized: false }
  });

  console.log('=== SEEDING COMPLETE MEDIA LIBRARY (644 ASSETS) ===');
  const mediaRoot = path.resolve('public/media');
  const allFiles = walkDir(mediaRoot);
  console.log(`Found ${allFiles.length} files in public/media.`);

  const validExts = ['.jpg', '.jpeg', '.png', '.webp', '.avif', '.pdf'];
  const mediaFiles = allFiles.filter(f => validExts.includes(path.extname(f).toLowerCase()));
  console.log(`Valid media files: ${mediaFiles.length}`);

  // Deduplicate files by filename (preferring canonical root files over subfolder variants)
  const filesByFilename = new Map<string, string>();
  for (const filePath of mediaFiles) {
    const filename = path.basename(filePath);
    // If we haven't seen this filename yet, or if this path is in a primary folder, set it
    if (!filesByFilename.has(filename)) {
      filesByFilename.set(filename, filePath);
    } else {
      // If previous was in a deep subfolder like 'portraits-normalized' but this one is in root, prefer the better one
      const prev = filesByFilename.get(filename)!;
      if (prev.includes('portraits-normalized') && !filePath.includes('portraits-normalized')) {
        filesByFilename.set(filename, filePath);
      }
    }
  }
  console.log(`Unique filenames to process: ${filesByFilename.size}`);

  let upserted = 0;

  for (const [filename, filePath] of filesByFilename.entries()) {
    const relPath = path.relative(path.resolve('public'), filePath).replace(/\\/g, '/');
    const url = `/${relPath}`;
    const ext = path.extname(filePath).toLowerCase();

    let mimeType = 'image/jpeg';
    if (ext === '.webp') mimeType = 'image/webp';
    else if (ext === '.png') mimeType = 'image/png';
    else if (ext === '.avif') mimeType = 'image/avif';
    else if (ext === '.pdf') mimeType = 'application/pdf';

    const stat = fs.statSync(filePath);
    const filesize = stat.size;

    let width: number | null = null;
    let height: number | null = null;

    if (ext !== '.pdf') {
      try {
        const metadata = await sharp(filePath).metadata();
        width = metadata.width || null;
        height = metadata.height || null;
      } catch {
        // Fallback for non-image or corrupted headers
      }
    }

    const folder = path.relative(mediaRoot, path.dirname(filePath)).split(path.sep)[0] || 'general';
    const title = cleanTitle(filename);
    const alt = `Alkhidmat Raazi Hospital — ${folder.toUpperCase()} — ${title}`;
    const altUrdu = `الخدمت راضی ہسپتال — ${title}`;

    await pool.query(
      `INSERT INTO media (
        alt, alt_urdu, caption, credit, is_approved,
        url, thumbnail_u_r_l, filename, mime_type, filesize,
        width, height, focal_x, focal_y, prefix, _objectkey,
        created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, true,
        $5, $5, $6, $7, $8,
        $9, $10, 50, 50, 'media', $6,
        NOW(), NOW()
      )
      ON CONFLICT (filename) DO UPDATE SET
        alt = EXCLUDED.alt,
        alt_urdu = EXCLUDED.alt_urdu,
        caption = EXCLUDED.caption,
        is_approved = true,
        url = EXCLUDED.url,
        thumbnail_u_r_l = EXCLUDED.thumbnail_u_r_l,
        mime_type = EXCLUDED.mime_type,
        filesize = EXCLUDED.filesize,
        width = EXCLUDED.width,
        height = EXCLUDED.height,
        updated_at = NOW();`,
      [
        alt,
        altUrdu,
        title,
        'Alkhidmat Raazi Hospital Rawalpindi',
        url,
        filename,
        mimeType,
        filesize,
        width,
        height
      ]
    );
    upserted++;
  }

  const finalRes = await pool.query(`SELECT count(*) FROM media;`);
  console.log(`\n=== SEEDING RESULT ===`);
  console.log(`Upserted media files: ${upserted}`);
  console.log(`Total Media in DB now: ${finalRes.rows[0].count}`);

  // Link doctor cards to their media IDs where possible
  console.log('\n=== LINKING DOCTOR PHOTOS TO MEDIA COLLECTION ===');
  const mediaLookup = await pool.query(`SELECT id, filename FROM media;`);
  const mediaByFilename = new Map<string, number>();
  for (const row of mediaLookup.rows) {
    mediaByFilename.set(row.filename.toLowerCase(), row.id);
  }

  const doctorsRes = await pool.query(`SELECT id, slug, photo_id FROM doctors;`);
  let linked = 0;
  for (const doc of doctorsRes.rows) {
    if (!doc.photo_id && doc.slug) {
      const candidate1 = `${doc.slug}.webp`;
      const candidate2 = `dr-${doc.slug}.webp`;
      const candidate3 = `${doc.slug}.jpg`;
      const candidate4 = `dr-${doc.slug}.jpg`;
      const candidate5 = `${doc.slug}.png`;
      const matchId = mediaByFilename.get(candidate1) ||
                      mediaByFilename.get(candidate2) ||
                      mediaByFilename.get(candidate3) ||
                      mediaByFilename.get(candidate4) ||
                      mediaByFilename.get(candidate5);

      if (matchId) {
        await pool.query(`UPDATE doctors SET photo_id = $1 WHERE id = $2;`, [matchId, doc.id]);
        linked++;
      }
    }
  }
  console.log(`Linked ${linked} doctor records directly to media collection assets.`);

  await pool.end();
  console.log('Media seeding completed successfully.');
}

main().catch(e => {
  console.error('Fatal error during media seeding:', e);
  process.exit(1);
});

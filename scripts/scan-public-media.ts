import fs from 'fs';
import path from 'path';

function walkDir(dir: string, fileList: string[] = []): string[] {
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

const mediaDir = path.resolve('public/media');
if (fs.existsSync(mediaDir)) {
  const allFiles = walkDir(mediaDir);
  console.log(`Total files in public/media: ${allFiles.length}`);
  const extensions: Record<string, number> = {};
  const subdirs: Record<string, number> = {};
  
  for (const f of allFiles) {
    const ext = path.extname(f).toLowerCase();
    extensions[ext] = (extensions[ext] || 0) + 1;
    const rel = path.relative(mediaDir, f);
    const sub = rel.split(path.sep)[0];
    subdirs[sub] = (subdirs[sub] || 0) + 1;
  }
  console.log('Extensions:', extensions);
  console.log('Top folders in public/media:', subdirs);
} else {
  console.log('public/media does not exist');
}

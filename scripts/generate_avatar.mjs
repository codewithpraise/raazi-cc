import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const width = 600;
const height = 750;

// High-end medical consultant silhouette with clinical navy, subtle stethoscope curve, and clean studio lighting
const svg = `
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <!-- Background Gradient: Clinical Navy & Slate Studio Backdrop -->
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0f172a" />
      <stop offset="50%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#0b3b75" />
    </linearGradient>

    <!-- Radial Glow behind Doctor Head -->
    <radialGradient id="glow" cx="50%" cy="38%" r="45%">
      <stop offset="0%" stop-color="#1e40af" stop-opacity="0.5" />
      <stop offset="70%" stop-color="#0f172a" stop-opacity="0" />
    </radialGradient>

    <!-- Coat Gradient -->
    <linearGradient id="coatGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#f8fafc" />
      <stop offset="100%" stop-color="#e2e8f0" />
    </linearGradient>

    <!-- Scrub/Tie Inner Gradient -->
    <linearGradient id="innerGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0B4F9E" />
      <stop offset="100%" stop-color="#072d5b" />
    </linearGradient>

    <!-- Silhouette Skin Tone Subtle Tone -->
    <linearGradient id="silhouetteGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#cbd5e1" />
      <stop offset="100%" stop-color="#94a3b8" />
    </linearGradient>
  </defs>

  <!-- Studio Background -->
  <rect width="${width}" height="${height}" fill="url(#bgGrad)" />
  <circle cx="300" cy="290" r="240" fill="url(#glow)" />

  <!-- Subtle Ambient Vignette Border -->
  <rect width="${width}" height="${height}" fill="none" stroke="#334155" stroke-width="2" opacity="0.3" />

  <!-- Doctor Body / Shoulders -->
  <!-- Inner shirt / scrub collar -->
  <polygon points="260,370 340,370 325,480 275,480" fill="url(#innerGrad)" />
  <!-- Tie line / scrub V -->
  <polygon points="285,370 315,370 305,450 295,450" fill="#0B4F9E" opacity="0.8" />

  <!-- White Lab Coat / Lapels -->
  <!-- Left Lapel -->
  <path d="M 120 750 C 130 540 180 430 260 380 L 290 530 L 230 750 Z" fill="url(#coatGrad)" />
  <!-- Right Lapel -->
  <path d="M 480 750 C 470 540 420 430 340 380 L 310 530 L 370 750 Z" fill="url(#coatGrad)" />
  <!-- Coat Outer Shoulders -->
  <path d="M 80 750 C 90 560 170 420 260 380 L 340 380 C 430 420 510 560 520 750 Z" fill="url(#coatGrad)" opacity="0.95" />

  <!-- Stethoscope Details -->
  <!-- Stethoscope Tubing around neck -->
  <path d="M 230 430 C 215 500 240 570 265 600 C 275 612 290 615 295 590" fill="none" stroke="#0B4F9E" stroke-width="8" stroke-linecap="round" />
  <path d="M 370 430 C 385 500 360 570 335 600 C 325 612 310 615 305 590" fill="none" stroke="#0B4F9E" stroke-width="8" stroke-linecap="round" />
  <!-- Chest piece / Bell -->
  <circle cx="295" cy="605" r="14" fill="#94a3b8" stroke="#0B4F9E" stroke-width="4" />
  <circle cx="295" cy="605" r="7" fill="#0B4F9E" />

  <!-- Doctor Head & Neck Silhouette -->
  <!-- Neck -->
  <path d="M 270 310 L 270 390 L 330 390 L 330 310 Z" fill="url(#silhouetteGrad)" />
  <!-- Head Oval -->
  <ellipse cx="300" cy="240" rx="72" ry="92" fill="url(#silhouetteGrad)" />

  <!-- Professional Hair Silhouette Contour -->
  <path d="M 226 230 C 226 150 260 140 300 140 C 340 140 374 150 374 230 C 365 195 345 170 300 170 C 255 170 235 195 226 230 Z" fill="#475569" />

  <!-- Subtle Stethoscope Earpieces going behind neck -->
  <path d="M 252 340 C 240 370 232 400 230 430" fill="none" stroke="#64748b" stroke-width="5" stroke-linecap="round" />
  <path d="M 348 340 C 360 370 368 400 370 430" fill="none" stroke="#64748b" stroke-width="5" stroke-linecap="round" />

  <!-- Raazi Verified Shield Badge (Discreet bottom right badge) -->
  <g transform="translate(460, 640)" opacity="0.9">
    <circle cx="36" cy="36" r="32" fill="#0B4F9E" stroke="#ffffff" stroke-width="3" />
    <path d="M 28 36 L 34 42 L 46 28" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
  </g>
</svg>
`;

async function generateAvatar() {
  const targetDir = 'd:/raazi/raazi-platform/public/media/doctors/portraits';
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const outPath = path.join(targetDir, 'consultant-avatar.webp');
  await sharp(Buffer.from(svg))
    .webp({ quality: 90 })
    .toFile(outPath);

  console.log('✓ Successfully created consultant-avatar.webp at:', outPath);
  const stat = fs.statSync(outPath);
  console.log(`  Size: ${(stat.size / 1024).toFixed(1)} KB`);
}

generateAvatar();

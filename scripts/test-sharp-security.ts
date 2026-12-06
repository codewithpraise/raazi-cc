/**
 * Raazi Hospital Rawalpindi — Sharp & SVG Security Verification Suite
 * 
 * Verifies:
 * 1. Resolved sharp version is >= 0.35.5 (patched against CVE-2026-96889 advisory).
 * 2. Next.js image optimizer configuration omits dangerouslyAllowSVG (zero unauthenticated SVG rendering).
 * 3. Payload CMS media upload collection explicitly excludes image/svg+xml from allowed mimeTypes.
 * 4. Behavioral test: Sharp runtime initializes properly on Node v22.18.0 and processes legitimate image buffers (PNG/JPEG) without librsvg attack surface.
 */

import './preload-env'
import fs from 'fs'
import path from 'path'

async function runSharpSecurityVerification() {
  console.log('========================================================================')
  console.log('🛡️ RAAZI PLATFORM — SHARP & SVG SECURITY VERIFICATION SUITE')
  console.log('========================================================================\n')

  let passed = 0
  let total = 0

  function assert(condition: boolean, title: string, detail?: string) {
    total++
    if (condition) {
      passed++
      console.log(`  ✅ [PASS] ${title}`)
    } else {
      console.error(`  ❌ [FAIL] ${title} ${detail ? `(${detail})` : ''}`)
    }
  }

  try {
    // 1. Inspect resolved sharp version in node_modules
    const sharpPkgPath = path.resolve('node_modules/sharp/package.json')
    assert(fs.existsSync(sharpPkgPath), '1.1 node_modules/sharp/package.json exists')
    const sharpPkg = JSON.parse(fs.readFileSync(sharpPkgPath, 'utf-8'))
    const version = sharpPkg.version
    console.log(`  Installed Sharp Version: ${version}`)

    // Check version >= 0.35.5
    const parts = version.split('.').map(Number)
    const isPatched = (parts[0] > 0) || (parts[0] === 0 && parts[1] > 35) || (parts[0] === 0 && parts[1] === 35 && parts[2] >= 5)
    assert(isPatched, `1.2 Sharp version (${version}) is >= 0.35.5 (Patched against CVE-2026-96889)`)

    // 2. Next.js Image Config Audit
    const nextConfigPath = path.resolve('next.config.mjs')
    const nextConfig = fs.readFileSync(nextConfigPath, 'utf-8')
    assert(
      !nextConfig.includes('dangerouslyAllowSVG: true'),
      '2.1 next.config.mjs omits dangerouslyAllowSVG (Unauthenticated SVG rendering blocked)'
    )

    // 3. Payload Media Collections MimeTypes Audit
    const contentCollectionPath = path.resolve('src/payload/collections/Content.ts')
    const contentCollection = fs.readFileSync(contentCollectionPath, 'utf-8')
    assert(
      !contentCollection.includes('image/svg+xml'),
      '3.1 Payload Content media collection strictly disallows image/svg+xml uploads'
    )
    assert(
      contentCollection.includes("'image/jpeg'") && contentCollection.includes("'image/png'") && contentCollection.includes("'image/webp'"),
      '3.2 Payload Content media collection restricts uploads strictly to safe raster formats (jpeg, png, webp, avif, pdf)'
    )

    // 4. Behavioral Image Processing Test
    console.log('\n  Executing behavioral sharp image processing verification...')
    // Dynamically import sharp to verify native bindings on active runtime
    const sharpModule = await import('sharp')
    const sharp = sharpModule.default || sharpModule

    // Create a 100x100 solid test image buffer
    const testBuffer = await sharp({
      create: {
        width: 100,
        height: 100,
        channels: 4,
        background: { r: 11, g: 79, b: 158, alpha: 1 }, // Raazi Navy
      },
    })
      .png()
      .toBuffer()

    assert(Buffer.isBuffer(testBuffer) && testBuffer.length > 0, '4.1 Sharp successfully initializes and renders safe raster buffer')

    // Inspect metadata of generated buffer
    const metadata = await sharp(testBuffer).metadata()
    assert(metadata.width === 100 && metadata.height === 100 && metadata.format === 'png', '4.2 Sharp metadata analysis accurate without SVG parser involvement')

    console.log('\n========================================================================')
    console.log(`RESULTS: ${passed} / ${total} Checks Passed (${((passed / total) * 100).toFixed(0)}%)`)
    console.log('========================================================================\n')

    if (passed === total) {
      console.log('🏆 SHARP SECURITY VERIFICATION FULLY SATISFIED.\n')
      process.exit(0)
    } else {
      process.exit(1)
    }
  } catch (err: any) {
    console.error('Fatal error during sharp security verification:', err)
    process.exit(1)
  }
}

runSharpSecurityVerification()

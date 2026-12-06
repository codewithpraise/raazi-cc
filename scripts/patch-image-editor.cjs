const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../src/components/admin/StudioImageEditor.tsx');
let content = fs.readFileSync(filePath, 'utf8');
const isCRLF = content.includes('\r\n');

function replaceBlock(str, target, repl) {
  const normStr = str.replace(/\r\n/g, '\n');
  const normT = target.replace(/\r\n/g, '\n');
  const normR = repl.replace(/\r\n/g, '\n');
  if (!normStr.includes(normT)) {
    throw new Error('Target block not found: ' + target.slice(0, 80));
  }
  const updated = normStr.replace(normT, normR);
  return isCRLF ? updated.replace(/\n/g, '\r\n') : updated;
}

// 1. Update cropImageToCanvas to take naturalW and naturalH and match exact WYSIWYG
const targetCrop = `async function cropImageToCanvas({
  imageUrl,
  shape,
  zoom,
  pan,
  frameWidth,
  frameHeight,
}: {
  imageUrl: string
  shape: 'square' | 'circle'
  zoom: number
  pan: { x: number; y: number }
  frameWidth: number
  frameHeight: number
}): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new window.Image()
    img.crossOrigin = 'anonymous'

    img.onload = () => {
      try {
        const targetResolution = 600
        const scaleFactor = targetResolution / frameWidth
        const canvas = document.createElement('canvas')
        canvas.width = targetResolution
        canvas.height = Math.round(frameHeight * scaleFactor)
        const ctx = canvas.getContext('2d')

        if (!ctx) {
          resolve(null)
          return
        }

        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'

        // Apply circular clip path if circular frame was chosen
        if (shape === 'circle') {
          ctx.beginPath()
          const radius = Math.min(canvas.width, canvas.height) / 2
          ctx.arc(canvas.width / 2, canvas.height / 2, radius, 0, Math.PI * 2)
          ctx.closePath()
          ctx.clip()
        }

        const natW = img.naturalWidth || img.width
        const natH = img.naturalHeight || img.height
        const baseCoverScale = Math.max(frameWidth / natW, frameHeight / natH)

        const renderedW = natW * baseCoverScale * zoom
        const renderedH = natH * baseCoverScale * zoom

        const renderedX = (frameWidth - renderedW) / 2 + pan.x
        const renderedY = (frameHeight - renderedH) / 2 + pan.y

        const canvasX = renderedX * scaleFactor
        const canvasY = renderedY * scaleFactor
        const canvasW = renderedW * scaleFactor
        const canvasH = renderedH * scaleFactor

        ctx.drawImage(img, canvasX, canvasY, canvasW, canvasH)

        if (shape === 'circle') {
          // Export as PNG to preserve transparent background outside the circle
          resolve(canvas.toDataURL('image/png'))
        } else {
          resolve(canvas.toDataURL('image/webp', 0.92))
        }
      } catch (err) {
        console.warn('[StudioImageEditor] Canvas crop failed:', err)
        resolve(null)
      }
    }

    img.onerror = () => {
      console.warn('[StudioImageEditor] Image load error during canvas crop')
      resolve(null)
    }

    img.src = imageUrl
  })
}`;

const replCrop = `async function cropImageToCanvas({
  imageUrl,
  shape,
  zoom,
  pan,
  frameWidth,
  frameHeight,
  naturalW,
  naturalH,
}: {
  imageUrl: string
  shape: 'square' | 'circle'
  zoom: number
  pan: { x: number; y: number }
  frameWidth: number
  frameHeight: number
  naturalW?: number
  naturalH?: number
}): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new window.Image()
    img.crossOrigin = 'anonymous'

    img.onload = () => {
      try {
        const targetResolution = 800
        const scaleFactor = targetResolution / frameWidth
        const canvas = document.createElement('canvas')
        canvas.width = targetResolution
        canvas.height = Math.round(frameHeight * scaleFactor)
        const ctx = canvas.getContext('2d')

        if (!ctx) {
          resolve(null)
          return
        }

        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'

        // Apply circular clip path if circular frame was chosen
        if (shape === 'circle') {
          ctx.beginPath()
          const radius = Math.min(canvas.width, canvas.height) / 2
          ctx.arc(canvas.width / 2, canvas.height / 2, radius, 0, Math.PI * 2)
          ctx.closePath()
          ctx.clip()
        }

        const natW = naturalW || img.naturalWidth || img.width
        const natH = naturalH || img.naturalHeight || img.height

        // Match exact WYSIWYG preview scaling without forced aggressive auto-crop
        const baseScale = frameWidth / Math.min(natW, natH)
        const currentScale = baseScale * zoom

        const renderedW = natW * currentScale
        const renderedH = natH * currentScale

        const renderedX = (frameWidth - renderedW) / 2 + pan.x
        const renderedY = (frameHeight - renderedH) / 2 + pan.y

        const canvasX = renderedX * scaleFactor
        const canvasY = renderedY * scaleFactor
        const canvasW = renderedW * scaleFactor
        const canvasH = renderedH * scaleFactor

        ctx.drawImage(img, canvasX, canvasY, canvasW, canvasH)

        if (shape === 'circle') {
          // Export as high-res PNG to preserve transparency
          resolve(canvas.toDataURL('image/png'))
        } else {
          resolve(canvas.toDataURL('image/webp', 0.95))
        }
      } catch (err) {
        console.warn('[StudioImageEditor] Canvas crop failed:', err)
        resolve(null)
      }
    }

    img.onerror = () => {
      console.warn('[StudioImageEditor] Image load error during canvas crop')
      resolve(null)
    }

    img.src = imageUrl
  })
}`;

content = replaceBlock(content, targetCrop, replCrop);
fs.writeFileSync(filePath, content, 'utf8');
console.log('Successfully updated cropImageToCanvas');


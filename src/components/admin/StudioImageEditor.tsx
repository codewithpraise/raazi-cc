'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  Camera,
  Trash2,
  Upload,
  Link as LinkIcon,
  X,
  Check,
  Image as ImageIcon,
  Sparkles,
  User,
  AlertCircle,
  Stethoscope,
  Building,
  ShieldCheck,
  ZoomIn,
  Maximize,
  ArrowDown,
  ArrowUp,
  Focus,
  ZoomOut,
  RotateCcw,
  Move,
  Circle,
  Square,
  Sliders,
  RefreshCw,
} from 'lucide-react'

export interface StudioImageEditorProps {
  value: string | null | undefined
  onChange: (newUrl: string | null) => void
  label?: string
  aspect?: 'square' | 'video' | 'portrait' | 'wide' | 'avatar' | 'card'
  compact?: boolean
  className?: string
  placeholderText?: string
  fallbackUrl?: string | null
  // Frame shape integration: user can choose circle vs square/rectangle
  frameShape?: 'square' | 'circle'
  onFrameShapeChange?: (shape: 'square' | 'circle') => void
  allowShapeToggle?: boolean
  // Scoped consultant framing mode inside Schedule Manager (does NOT affect management or other CMS flows)
  consultantMode?: 'portrait' | 'card-graphic'
}

const HOSPITAL_MEDIA_PRESETS = [
  { label: 'Hospital Main Entrance', url: '/media/gallery/raazi-hospital-main-entry.webp', category: 'facility' },
  { label: 'Exterior Facade & Emergency Bay', url: '/media/gallery/raazi-hospital-exterior-facade.webp', category: 'facility' },
  { label: 'Modular Operation Theatre', url: '/media/gallery/raazi-operation-theatre-surgical-suite.webp', category: 'facility' },
  { label: 'Neonatal Incubator (NICU) Suite', url: '/media/gallery/raazi-neonatal-incubator-suite.webp', category: 'facility' },
  { label: 'Inpatient Executive Ward', url: '/media/gallery/raazi-inpatient-executive-ward.webp', category: 'facility' },
  { label: 'Consultant OPD Wing', url: '/media/gallery/raazi-consultant-opd-wing.webp', category: 'facility' },
  { label: 'Al-Khidmat Raazi Official Seal', url: '/media/branding/alkhidmat-raazi-hospital-logo.webp', category: 'badge' },
  { label: 'Hospital Architectural Elevation', url: '/media/gallery/raazi-hospital-architectural-elevation.webp', category: 'facility' },
]

const DOCTOR_CARD_PRESETS = [
  { label: 'Dr. Usman Zafar (Med & Diab)', url: '/media/doctors/cards/dr-usman-zafar-card.jpg' },
  { label: 'Dr. Abdul Wahab (Cardiology)', url: '/media/doctors/cards/dr-m-abdul-wahab-card.jpg' },
  { label: 'Dr. Saifullah Qureshi (Psychology)', url: '/media/doctors/cards/asst-prof-dr-m-saif-ullah-card.jpg' },
  { label: 'Dr. Abdul Manan (Med & Diab)', url: '/media/doctors/cards/dr-abdul-manan-card.jpg' },
  { label: 'Dr. Brig Riaz Bashir (Surgery)', url: '/media/doctors/cards/dr-brig-riaz-bashir-card.jpg' },
  { label: 'Dr. Khalil Ahmed (Orthopaedics)', url: '/media/doctors/cards/dr-khalil-ahmed-card.jpg' },
  { label: 'Dr. Madiha Maryum (Radiology)', url: '/media/doctors/cards/dr-madiha-maryum-card.jpg' },
  { label: 'Dr. Muhammad Saqib Butt (Anaesthesia)', url: '/media/doctors/cards/dr-muhammad-saqib-butt-card.jpg' },
  { label: 'Dr. Naveed Butt (Paediatrics)', url: '/media/doctors/cards/dr-h-o-d-dr-naveed-butt-card.jpg' },
  { label: 'Dr. Raffia Shahid (Gynaecology)', url: '/media/doctors/cards/dr-h-o-d-dr-raffia-shahid-card.jpg' },
  { label: 'Dr. Aamir Nawaz Khan (Orthopaedics)', url: '/media/doctors/cards/dr-aamir-nawaz-khan-card.jpg' },
]

const MANAGEMENT_PRESETS = [
  { label: 'Engr. Abu Umair Zahid (Chairman)', url: '/media/management/engr-abu-umar-zahid.webp' },
  { label: 'Assoc. Prof. Dr. Usman Zafar (Secretary & MS)', url: '/media/management/dr-usman-zafar.webp' },
  { label: 'Syed Arshad Farooq (Vice Chairman)', url: '/media/management/arshad-farooq.webp' },
  { label: 'Zia Ullah Chohan (Member)', url: '/media/management/zia-ullah-chohan.webp' },
  { label: 'Dr Hassaan Zia (Member)', url: '/media/doctors/portraits-normalized/dr-hassan-zia.webp' },
  { label: 'Dr. Muhammad Suleman (Member)', url: '/media/management/dr-muhammad-suleman.webp' },
  { label: 'Dr. Uzma Feyyaz Qazi (Member)', url: '/media/management/dr-uzma-feyyaz-qazi.webp' },
  { label: 'Haroon Rashid (Member)', url: '/media/management/haroon-rashid.webp' },
  { label: 'Raza Ahmed Shah (Member)', url: '/media/management/raza-ahmed-shah.webp' },
  { label: 'Official Management Silhouette', url: '/media/management/management-silhouette.webp' },
]

function PresetThumbnail({
  src,
  fallbackIcon: FallbackIcon,
  rounded = 'rounded',
}: {
  src: string
  fallbackIcon: React.ComponentType<{ className?: string }>
  rounded?: string
}) {
  const [thumbError, setThumbError] = useState(false)
  if (thumbError) {
    return (
      <div className={`w-8 h-8 ${rounded} shrink-0 bg-slate-800 flex items-center justify-center text-sky-400 border border-slate-700`}>
        <FallbackIcon className="w-4 h-4" />
      </div>
    )
  }
  return (
    <div className={`w-8 h-8 ${rounded} shrink-0 bg-slate-800 overflow-hidden border border-slate-700`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        onError={() => setThumbError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  )
}

/**
 * Offscreen Canvas Image Cropper & Scaler
 * Renders the adjusted image with exact Pan & Zoom inside the chosen frame shape (Square vs Circle)
 */
async function cropImageToCanvas({
  imageUrl,
  shape,
  zoom,
  pan,
  frameWidth,
  frameHeight,
  naturalW,
  naturalH,
  scaleMode = 'cover-min',
}: {
  imageUrl: string
  shape: 'square' | 'circle'
  zoom: number
  pan: { x: number; y: number }
  frameWidth: number
  frameHeight: number
  naturalW?: number
  naturalH?: number
  scaleMode?: 'cover-min' | 'contain'
}): Promise<string | null> {
  let objectUrlToRevoke: string | null = null

  try {
    let srcToLoad = imageUrl

    // Proxy remote images to guarantee zero CORS tainted canvas issues
    if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
      try {
        let res = await fetch(`/api/admin/proxy-image?url=${encodeURIComponent(imageUrl)}`)
        if (!res.ok) {
          res = await fetch('/api/admin/proxy-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: imageUrl }),
          })
        }
        if (res.ok) {
          const blob = await res.blob()
          srcToLoad = URL.createObjectURL(blob)
          objectUrlToRevoke = srcToLoad
        }
      } catch (proxyErr) {
        console.warn('[StudioImageEditor] Proxy fetch fallback:', proxyErr)
      }
    }

    return await new Promise<string | null>((resolve) => {
      const img = new window.Image()
      if (!srcToLoad.startsWith('blob:') && !srcToLoad.startsWith('data:')) {
        img.crossOrigin = 'anonymous'
      }

      img.onload = () => {
        try {
          const targetResolution = scaleMode === 'contain' ? 1000 : 800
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
          const baseScale =
            scaleMode === 'contain'
              ? Math.min(frameWidth / natW, frameHeight / natH)
              : frameWidth / Math.min(natW, natH)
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

          if (shape === 'circle' || scaleMode === 'contain') {
            // Export as high-res PNG to preserve transparency if zoomed/panned inside container
            resolve(canvas.toDataURL('image/png'))
          } else {
            resolve(canvas.toDataURL('image/webp', 0.95))
          }
        } catch (err) {
          console.warn('[StudioImageEditor] Canvas crop failed:', err)
          resolve(null)
        } finally {
          if (objectUrlToRevoke) {
            URL.revokeObjectURL(objectUrlToRevoke)
          }
        }
      }

      img.onerror = () => {
        console.warn('[StudioImageEditor] Image load error during canvas crop')
        if (objectUrlToRevoke) {
          URL.revokeObjectURL(objectUrlToRevoke)
        }
        resolve(null)
      }

      img.src = srcToLoad
    })
  } catch (err) {
    console.warn('[StudioImageEditor] Canvas crop error:', err)
    if (objectUrlToRevoke) {
      URL.revokeObjectURL(objectUrlToRevoke)
    }
    return null
  }
}

export function StudioImageEditor({
  value,
  onChange,
  label,
  aspect = 'video',
  compact = false,
  className = '',
  placeholderText = 'No image selected',
  fallbackUrl,
  frameShape,
  onFrameShapeChange,
  allowShapeToggle = true,
  consultantMode,
}: StudioImageEditorProps) {
  const isCardGraphicMode = consultantMode === 'card-graphic'
  const effectiveAllowShapeToggle = isCardGraphicMode ? false : allowShapeToggle
  const [isOpen, setIsOpen] = useState(false)
  const [tempUrl, setTempUrl] = useState('')
  const [imgError, setImgError] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [currentShape, setCurrentShape] = useState<'square' | 'circle'>(
    frameShape || (aspect === 'avatar' ? 'circle' : 'square')
  )

  useEffect(() => {
    if (frameShape) {
      setCurrentShape(frameShape)
    }
  }, [frameShape])

  useEffect(() => {
    setImgError(false)
  }, [value])

  const handleOpen = () => {
    setTempUrl(value || '')
    if (frameShape) {
      setCurrentShape(frameShape)
    }
    setIsOpen(true)
  }

  const handleApply = async (urlToSet: string, shapeToSet: 'square' | 'circle') => {
    let cleanUrl = urlToSet.trim()
    const isPlaceholder = !cleanUrl || cleanUrl.includes('silhouette') || cleanUrl.includes('demi')
    const finalShape = isPlaceholder ? 'square' : shapeToSet

    // Sync shape change
    setCurrentShape(finalShape)
    onFrameShapeChange?.(finalShape)

    if (!cleanUrl) {
      setImgError(false)
      onChange(null)
      setIsOpen(false)
      return
    }

      if (cleanUrl.startsWith('data:image/')) {
      try {
        setIsUploading(true)
        const bearer = typeof window !== 'undefined' ? sessionStorage.getItem('raazi_staff_bearer') : null
        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
          },
          body: JSON.stringify({ dataUrl: cleanUrl, folder: 'uploads' }),
        })
        const data = await res.json()
        if (data.success && data.url) {
          cleanUrl = data.url
        }
      } catch (uploadErr) {
        console.warn('[StudioImageEditor] DataUrl convert warning:', uploadErr)
      } finally {
        setIsUploading(false)
      }
    }

    setImgError(false)
    onChange(cleanUrl)
    setIsOpen(false)
  }

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation()
    setImgError(false)
    onChange(null)
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setIsUploading(true)
    setUploadError(null)

    // Immediate local base64 preview with 100% CORS-safe canvas export capability
    const reader = new FileReader()
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string
      if (dataUrl) {
        setTempUrl(dataUrl)
        setUploadError(null)
      }
      setIsUploading(false)
    }
    reader.onerror = () => {
      setUploadError('Failed to read image file from disk')
      setIsUploading(false)
    }
    reader.readAsDataURL(file)
  }

  // Aspect ratio & shape classes
  const isCircle = currentShape === 'circle'
  const isCompact = Boolean(compact || aspect === 'avatar')

  const aspectClass = isCompact
    ? isCircle
      ? 'w-11 h-11 rounded-full overflow-hidden'
      : 'w-11 h-11 rounded-xl overflow-hidden'
    : isCircle
    ? 'w-20 h-20 rounded-full overflow-hidden'
    : aspect === 'square'
    ? 'aspect-square rounded-xl'
    : aspect === 'portrait'
    ? 'aspect-[3/4] rounded-xl'
    : aspect === 'wide'
    ? 'aspect-[21/9] rounded-xl'
    : 'aspect-video rounded-xl'

  const hasValidImage = Boolean(value && !imgError)

  if (compact || aspect === 'avatar') {
    return (
      <div className={`relative inline-block ${className}`}>
        <div
          onClick={handleOpen}
          className={`relative group cursor-pointer border border-[#233554] bg-[#151D2F] hover:border-sky-400 transition-all ${aspectClass} flex items-center justify-center overflow-hidden shadow-inner shrink-0`}
          title="Click to adjust image & select frame shape (Square / Circle)"
        >
          {hasValidImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value!}
              alt=""
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : fallbackUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={fallbackUrl}
              alt=""
              className="w-full h-full object-cover opacity-85"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-tr from-[#0B4F9E]/25 to-sky-600/15 text-sky-400">
              <User className="w-5 h-5 text-sky-300 opacity-90 group-hover:scale-110 transition-transform" />
            </div>
          )}

          {/* Hover overlay */}
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white">
            <Camera className="w-3.5 h-3.5 text-sky-300" />
            {hasValidImage && (
              <button
                type="button"
                onClick={handleRemove}
                title="Remove image"
                className="p-1 rounded bg-rose-600/80 hover:bg-rose-600 text-white transition-colors"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Modal Dialog for Image Change & Frame Adjustment */}
        {isOpen && (
          <ImagePickerDialog
            tempUrl={tempUrl}
            setTempUrl={setTempUrl}
            initialShape={currentShape}
            aspect={aspect}
            allowShapeToggle={effectiveAllowShapeToggle}
            consultantMode={consultantMode}
            onClose={() => setIsOpen(false)}
            onApply={handleApply}
            onRemove={() => {
              setImgError(false)
              onChange(null)
              setIsOpen(false)
            }}
            fileInputRef={fileInputRef}
            handleFileUpload={handleFileUpload}
            isUploading={isUploading}
            uploadError={uploadError}
            label={label}
          />
        )}
      </div>
    )
  }

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <div className="flex items-center justify-between">
          <label className="block text-xs font-semibold text-slate-300">{label}</label>
          {effectiveAllowShapeToggle && (
            <span className="text-[10px] text-sky-300/80 font-mono">
              Frame: {currentShape === 'circle' ? '⚪ Circle' : '🔲 Square/Rect'}
            </span>
          )}
        </div>
      )}

      <div className="p-2.5 rounded-xl bg-[#0c1424] border border-[#21355a] flex items-center gap-3">
        {/* Preview Thumbnail */}
        <div
          onClick={handleOpen}
          className={`relative ${
            currentShape === 'circle'
              ? 'w-16 h-16 rounded-full'
              : isCardGraphicMode
              ? 'w-20 h-20 rounded-lg bg-[#09101d] p-0.5'
              : 'w-24 h-16 rounded-lg'
          } shrink-0 border border-[#21355a] bg-[#131d31] hover:border-sky-400 cursor-pointer overflow-hidden group flex items-center justify-center transition-all`}
          title="Click to adjust image & choose frame shape"
        >
          {hasValidImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value!}
              alt=""
              onError={() => setImgError(true)}
              className={`w-full h-full ${isCardGraphicMode ? 'object-contain' : 'object-cover'}`}
            />
          ) : fallbackUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={fallbackUrl}
              alt=""
              className={`w-full h-full ${isCardGraphicMode ? 'object-contain' : 'object-cover'} opacity-85`}
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-500">
              <ImageIcon className="w-5 h-5 text-slate-500 group-hover:text-sky-400 transition-colors" />
            </div>
          )}
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-sky-300">
            <Camera className="w-4 h-4" />
          </div>
        </div>

        {/* Info & Action Buttons */}
        <div className="flex-1 min-w-0">
          <div className="text-[11px] font-mono text-slate-300 truncate" title={value || placeholderText}>
            {value ? value : <span className="text-slate-500 italic">{placeholderText}</span>}
          </div>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <button
              type="button"
              onClick={handleOpen}
              className="px-2.5 py-1 rounded-lg bg-[#131d31] hover:bg-[#1b2b48] border border-[#21355a] hover:border-sky-500/50 text-sky-300 hover:text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{value ? 'Adjust / Change Image' : 'Select Image'}</span>
            </button>

            {value && (
              <button
                type="button"
                onClick={handleRemove}
                className="px-2 py-1 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/40 text-rose-300 hover:text-white text-xs font-medium flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3 h-3" />
                <span>Remove</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {isOpen && (
        <ImagePickerDialog
          tempUrl={tempUrl}
          setTempUrl={setTempUrl}
          initialShape={currentShape}
          aspect={aspect}
          allowShapeToggle={effectiveAllowShapeToggle}
          consultantMode={consultantMode}
          onClose={() => setIsOpen(false)}
          onApply={handleApply}
          onRemove={() => {
            setImgError(false)
            onChange(null)
            setIsOpen(false)
          }}
          fileInputRef={fileInputRef}
          handleFileUpload={handleFileUpload}
          isUploading={isUploading}
          uploadError={uploadError}
          label={label}
        />
      )}
    </div>
  )
}

function ImagePickerDialog({
  tempUrl,
  setTempUrl,
  initialShape = 'square',
  aspect = 'video',
  allowShapeToggle = true,
  consultantMode,
  onClose,
  onApply,
  onRemove,
  fileInputRef,
  handleFileUpload,
  isUploading,
  uploadError,
  label,
}: {
  tempUrl: string
  setTempUrl: (url: string) => void
  initialShape?: 'square' | 'circle'
  aspect?: 'square' | 'video' | 'portrait' | 'wide' | 'avatar' | 'card'
  allowShapeToggle?: boolean
  consultantMode?: 'portrait' | 'card-graphic'
  onClose: () => void
  onApply: (url: string, shape: 'square' | 'circle') => void
  onRemove: () => void
  fileInputRef: React.RefObject<HTMLInputElement | null>
  handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void
  isUploading: boolean
  uploadError: string | null
  label?: string
}) {
  const [dialogError, setDialogError] = useState(false)
  const [activeTab, setActiveTab] = useState<'adjust' | 'url' | 'hospital' | 'doctors' | 'management'>(
    tempUrl ? 'adjust' : 'url'
  )

  // Interactive Frame & Adjustment States
  const [shape, setShape] = useState<'square' | 'circle'>(initialShape)
  const [zoom, setZoom] = useState<number>(1)
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState<boolean>(false)
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [panStart, setPanStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [isProcessing, setIsProcessing] = useState<boolean>(false)
  const [naturalDimensions, setNaturalDimensions] = useState<{ w: number; h: number } | null>(null)

  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (initialShape) {
      setShape(initialShape)
    }
  }, [initialShape])

  useEffect(() => {
    setDialogError(false)
    setNaturalDimensions(null)
    if (consultantMode) {
      setZoom(1)
      setPan({ x: 0, y: 0 })
    }
  }, [tempUrl, consultantMode])

  // When switching shape, preserve pan/zoom or gently recenter
  const handleShapeChange = (newShape: 'square' | 'circle') => {
    setShape(newShape)
  }

  const handleResetAdjustments = () => {
    setPan({ x: 0, y: 0 })
    setZoom(1)
  }

  // Calculate frame dimension box for adjustment stage
  const isCardGraphicMode = consultantMode === 'card-graphic'
  const getFrameDimensions = () => {
    if (shape === 'circle' && !isCardGraphicMode) {
      return { width: 220, height: 220, radiusClass: 'rounded-full' }
    }
    if (isCardGraphicMode) {
      // Consultant Profile Card Graphic: adapt viewport box to the card's natural aspect ratio (max 256x256) so NO forced crop ever occurs
      if (naturalDimensions && naturalDimensions.w > 0 && naturalDimensions.h > 0) {
        const maxSide = 256
        if (naturalDimensions.w >= naturalDimensions.h) {
          return {
            width: maxSide,
            height: Math.max(120, Math.round(maxSide * (naturalDimensions.h / naturalDimensions.w))),
            radiusClass: 'rounded-2xl',
          }
        }
        return {
          width: Math.max(120, Math.round(maxSide * (naturalDimensions.w / naturalDimensions.h))),
          height: maxSide,
          radiusClass: 'rounded-2xl',
        }
      }
      return { width: 240, height: 240, radiusClass: 'rounded-2xl' }
    }
    if (aspect === 'card') {
      // 4:3 Aspect Ratio (matches Doctor Card and Management Card 4:3 containers exactly: 240x180)
      return { width: 240, height: 180, radiusClass: 'rounded-2xl' }
    }
    if (aspect === 'portrait') {
      return { width: 180, height: 240, radiusClass: 'rounded-2xl' }
    }
    if (aspect === 'video') {
      return { width: 260, height: 150, radiusClass: 'rounded-2xl' }
    }
    if (aspect === 'wide') {
      return { width: 280, height: 120, radiusClass: 'rounded-2xl' }
    }
    // square / avatar default
    return { width: 220, height: 220, radiusClass: 'rounded-2xl' }
  }

  const frameDim = getFrameDimensions()

  // 1-Click Framing Helpers
  const handleFitFullPhoto = () => {
    if (!naturalDimensions) {
      setZoom(isCardGraphicMode ? 1 : 0.7)
      setPan({ x: 0, y: 0 })
      return
    }
    if (isCardGraphicMode) {
      // Natural-aspect card frame fits 100% of the graphic cleanly at zoom = 1, pan = (0, 0)
      setZoom(1)
      setPan({ x: 0, y: 0 })
      return
    }
    const fitScale = consultantMode
      ? Math.min(frameDim.width / naturalDimensions.w, frameDim.height / naturalDimensions.h)
      : frameDim.width / Math.max(naturalDimensions.w, naturalDimensions.h)
    const baseScale = frameDim.width / Math.min(naturalDimensions.w, naturalDimensions.h)
    const optimalZoom = Math.max(0.15, parseFloat((fitScale / baseScale).toFixed(2)))
    setZoom(optimalZoom)
    setPan({ x: 0, y: 0 })
  }

  const handlePullDown = () => {
    setPan((prev) => ({ ...prev, y: prev.y + 30 }))
  }

  const handlePushUp = () => {
    setPan((prev) => ({ ...prev, y: prev.y - 30 }))
  }

  // Pointer drag events for interactive image adjustment within the frame
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!tempUrl || dialogError) return
    setIsDragging(true)
    setDragStart({ x: e.clientX, y: e.clientY })
    setPanStart({ ...pan })
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {}
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return
    const dx = e.clientX - dragStart.x
    const dy = e.clientY - dragStart.y
    setPan({
      x: Math.round(panStart.x + dx),
      y: Math.round(panStart.y + dy),
    })
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return
    setIsDragging(false)
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {}
  }

  // Smooth mouse wheel zoom (0.15 to 3.5)
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!tempUrl || dialogError) return
    e.preventDefault()
    const delta = e.deltaY < 0 ? 0.06 : -0.06
    setZoom((prev) => Math.min(3.5, Math.max(0.15, parseFloat((prev + delta).toFixed(2)))))
  }

  const handleApplyClick = async () => {
    if (!tempUrl) {
      onApply('', 'square')
      return
    }

    const isPlaceholder = tempUrl.includes('silhouette') || tempUrl.includes('demi')
    if (isPlaceholder) {
      onApply(tempUrl, 'square')
      return
    }

    const effectiveShape: 'square' | 'circle' = isCardGraphicMode ? 'square' : shape
    const isDefaultUntouchedCardGraphic =
      isCardGraphicMode && zoom === 1 && pan.x === 0 && pan.y === 0

    // Only skip canvas crop if Profile Card Graphic is at full uncropped 100% default framing (including newly uploaded local files!),
    // or if user chose an untouched preset/existing URL in square frame with default zoom/pan
    const isUntouchedExistingUrl =
      !tempUrl.startsWith('data:image/') &&
      zoom === 1 &&
      pan.x === 0 &&
      pan.y === 0 &&
      effectiveShape === 'square'

    if (isDefaultUntouchedCardGraphic || isUntouchedExistingUrl) {
      onApply(tempUrl, effectiveShape)
      return
    }

    setIsProcessing(true)
    try {
      // High-res Canvas crop based on user's manual pan & zoom inside frame
      const croppedDataUrl = await cropImageToCanvas({
        imageUrl: tempUrl,
        shape: effectiveShape,
        zoom,
        pan,
        frameWidth: frameDim.width,
        frameHeight: frameDim.height,
        naturalW: naturalDimensions?.w,
        naturalH: naturalDimensions?.h,
        scaleMode: isCardGraphicMode ? 'contain' : 'cover-min',
      })

      if (croppedDataUrl) {
        // Upload cropped WebP/PNG dataUrl to permanent CDN storage
        const bearer = typeof window !== 'undefined' ? sessionStorage.getItem('raazi_staff_bearer') : null
        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
          },
          body: JSON.stringify({ dataUrl: croppedDataUrl, folder: 'uploads' }),
        })
        const data = await res.json()
        if (data.success && data.url) {
          onApply(data.url, effectiveShape)
          return
        }
        // Fallback: If server upload fails, pass the high-res cropped dataUrl directly
        onApply(croppedDataUrl, effectiveShape)
        return
      }
    } catch (err) {
      console.warn('[StudioImageEditor] Canvas crop & upload failed:', err)
    } finally {
      setIsProcessing(false)
    }

    // Fallback if canvas crop or upload failed
    onApply(tempUrl, effectiveShape)
  }

  // Compute live preview image dimensions to match canvas math
  const natW = naturalDimensions?.w || 600
  const natH = naturalDimensions?.h || 600
  const baseScale = isCardGraphicMode
    ? Math.min(frameDim.width / natW, frameDim.height / natH)
    : frameDim.width / Math.min(natW, natH)
  const previewImgW = Math.round(natW * baseScale * zoom)
  const previewImgH = Math.round(natH * baseScale * zoom)

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-xl bg-[#0c1424] border border-[#21355a] rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 max-h-[94vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1b2b48] pb-3">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm font-extrabold text-white">
              {label ? `Image Editor: ${label}` : 'Image Editor & Frame Shape'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-[#131d31] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── 1. FRAME SHAPE SWITCHER (SQUARE vs CIRCLE) ── */}
        {allowShapeToggle && (
          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-[#09101d] rounded-xl border border-[#1b2b48]">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-sky-400 shrink-0" />
              <div>
                <span className="text-xs font-bold text-white block">Choose Frame Shape:</span>
                <span className="text-[10px] text-slate-400 block">
                  Select circular portrait or original rectangular/square frame
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 bg-[#131d31] p-1 rounded-lg border border-[#21355a]">
              <button
                type="button"
                onClick={() => handleShapeChange('square')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  shape === 'square'
                    ? 'bg-[#0B4F9E] text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-[#1e2f4f]'
                }`}
              >
                <Square className="w-3.5 h-3.5" />
                <span>Square / Rectangular</span>
              </button>
              <button
                type="button"
                onClick={() => handleShapeChange('circle')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  shape === 'circle'
                    ? 'bg-[#0B4F9E] text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-[#1e2f4f]'
                }`}
              >
                <Circle className="w-3.5 h-3.5" />
                <span>Circular Frame</span>
              </button>
            </div>
          </div>
        )}

        {/* ── 2. INTERACTIVE FRAME & ADJUSTMENT STAGE (DARKROOM VIEWPORT) ── */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
              <Move className="w-3.5 h-3.5 text-sky-400" />
              <span>
                {isCardGraphicMode
                  ? 'Full Profile Card Viewport (Uncropped Default — Drag/Zoom Optional):'
                  : 'Full Freedom Viewport (Drag to frame face perfectly):'}
              </span>
            </span>
            <div className="flex items-center gap-2 text-[10px] text-sky-300/80 font-mono">
              <span>Shape: {shape === 'circle' ? '⚪ Circle' : '🔲 Square'}</span>
              <span>•</span>
              <span>Zoom: {Math.round(zoom * 100)}%</span>
            </div>
          </div>

          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            className={`relative w-full h-72 sm:h-80 bg-[#040812] rounded-2xl border border-[#21355a] overflow-hidden flex items-center justify-center select-none touch-none shadow-inner ${
              tempUrl && !dialogError ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
            }`}
          >
            {/* Background Medical Subtle Grid */}
            <div className="absolute inset-0 bg-[radial-gradient(#1e3a5f_1px,transparent_1px)] [background-size:16px_16px] opacity-20 pointer-events-none" />

            {tempUrl && !dialogError ? (
              <>
                {/* 1. Underlying Free Image Canvas: No Blind Clipping, Full Movement */}
                <div
                  style={{
                    transform: `translate(${pan.x}px, ${pan.y}px)`,
                    transition: isDragging ? 'none' : 'transform 0.08s ease-out',
                  }}
                  className="relative flex items-center justify-center pointer-events-none select-none z-0"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={tempUrl}
                    alt="Adjustment target"
                    draggable={false}
                    onLoad={(e) => {
                      setNaturalDimensions({
                        w: e.currentTarget.naturalWidth || 600,
                        h: e.currentTarget.naturalHeight || 600,
                      })
                    }}
                    onError={() => setDialogError(true)}
                    style={{
                      width: `${previewImgW}px`,
                      height: `${previewImgH}px`,
                      maxWidth: 'none',
                      maxHeight: 'none',
                    }}
                    className="pointer-events-none select-none object-contain shadow-2xl"
                  />
                </div>

                {/* 2. Darkroom Translucent Mask: Shows surrounding photo at 45% brightness so user can see full head & shoulders */}
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none z-10"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <mask id="editor-frame-mask">
                      {/* White = Dimmed outer surroundings */}
                      <rect width="100%" height="100%" fill="white" />
                      {/* Black = 100% Bright Frame Aperture Cutout */}
                      {shape === 'circle' ? (
                        <circle cx="50%" cy="50%" r={frameDim.width / 2} fill="black" />
                      ) : (
                        <rect
                          x="50%"
                          y="50%"
                          width={frameDim.width}
                          height={frameDim.height}
                          rx={16}
                          ry={16}
                          transform={`translate(-${frameDim.width / 2}, -${frameDim.height / 2})`}
                          fill="black"
                        />
                      )}
                    </mask>
                  </defs>

                  {/* Dark backdrop overlay outside the aperture */}
                  <rect
                    width="100%"
                    height="100%"
                    fill="rgba(4, 8, 18, 0.62)"
                    mask="url(#editor-frame-mask)"
                  />

                  {/* Glowing Frame Boundary Ring */}
                  {shape === 'circle' ? (
                    <>
                      <circle
                        cx="50%"
                        cy="50%"
                        r={frameDim.width / 2}
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="2.5"
                        className="drop-shadow-[0_0_10px_rgba(56,189,248,0.7)]"
                      />
                      <circle
                        cx="50%"
                        cy="50%"
                        r={frameDim.width / 2 + 3}
                        fill="none"
                        stroke="rgba(56,189,248,0.3)"
                        strokeWidth="1.5"
                      />
                    </>
                  ) : (
                    <rect
                      x="50%"
                      y="50%"
                      width={frameDim.width}
                      height={frameDim.height}
                      rx={16}
                      ry={16}
                      transform={`translate(-${frameDim.width / 2}, -${frameDim.height / 2})`}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="2.5"
                      className="drop-shadow-[0_0_10px_rgba(56,189,248,0.7)]"
                    />
                  )}
                </svg>

                {/* 3. Framing Alignment Guides & Crosshairs inside Aperture */}
                <div
                  style={{ width: `${frameDim.width}px`, height: `${frameDim.height}px` }}
                  className={`absolute pointer-events-none z-20 ${frameDim.radiusClass} flex items-center justify-center`}
                >
                  <div className="absolute inset-0 pointer-events-none">
                    {/* Vertical Center Guide */}
                    <div className="absolute left-1/2 top-4 bottom-4 w-[1px] border-r border-dashed border-sky-300/30 -translate-x-1/2" />
                    {/* Horizontal Center Guide */}
                    <div className="absolute top-1/2 left-4 right-4 h-[1px] border-b border-dashed border-sky-300/30 -translate-y-1/2" />
                    {/* Upper Third Rule (Eye-Level / Face Framing Guide) */}
                    <div className="absolute top-[36%] left-6 right-6 h-[1px] border-b border-dotted border-amber-300/35 -translate-y-1/2" />
                  </div>
                </div>
              </>
            ) : dialogError ? (
              <div className="p-4 text-center text-amber-300 text-xs flex flex-col items-center gap-1.5 z-10">
                <AlertCircle className="w-7 h-7 text-amber-400" />
                <span className="font-semibold">Unable to load preview from this URL</span>
                <span className="text-[10px] text-slate-400 max-w-xs">
                  The link is either inaccessible or invalid. Select a preset below or re-check the image path.
                </span>
              </div>
            ) : (
              <div className="text-center text-slate-500 text-xs z-10">
                <ImageIcon className="w-8 h-8 mx-auto mb-1 text-slate-600" />
                <span>No image entered yet — upload a file or select a preset below</span>
              </div>
            )}
          </div>

          {/* ── 3. SMART CONTROLS (FIT PHOTO, HEAD ROOM, ZOOM SLIDER) ── */}
          {tempUrl && !dialogError && (
            <div className="p-2.5 rounded-xl bg-[#09101d] border border-[#1b2b48] space-y-2.5 text-xs">
              {/* Row 1: Quick Action Helpers (Fit Entire Photo, Pull Down Head Room, Reset) */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1b2b48]/70 pb-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={handleFitFullPhoto}
                    className="px-2.5 py-1 rounded-lg bg-sky-950/70 hover:bg-sky-900 border border-sky-700/60 text-sky-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                    title="Scale image so 100% of the entire photo fits completely inside the circle without cutting anything"
                  >
                    <Maximize className="w-3.5 h-3.5 text-sky-400" />
                    <span>Fit Full Photo</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePullDown}
                    className="px-2.5 py-1 rounded-lg bg-[#131d31] hover:bg-[#1e2f4f] border border-[#21355a] text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                    title="Pull image down to give more headroom and space above the hair"
                  >
                    <ArrowDown className="w-3.5 h-3.5 text-sky-400" />
                    <span>Pull Down (Head Room)</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePushUp}
                    className="px-2 py-1 rounded-lg bg-[#131d31] hover:bg-[#1e2f4f] border border-[#21355a] text-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                    title="Push image up"
                  >
                    <ArrowUp className="w-3.5 h-3.5 text-sky-400" />
                    <span>Push Up</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {(zoom !== 1 || pan.x !== 0 || pan.y !== 0) && (
                    <button
                      type="button"
                      onClick={handleResetAdjustments}
                      className="px-2.5 py-1 rounded-lg bg-[#131d31] hover:bg-[#1e2f4f] border border-[#21355a] text-amber-300 hover:text-white text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3 h-3 text-amber-400" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Row 2: Zoom Slider & Drag Tip */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1">
                    <ZoomIn className="w-3.5 h-3.5 text-sky-400" />
                    <span>Zoom:</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((prev) => Math.max(0.15, parseFloat((prev - 0.08).toFixed(2))))}
                    className="p-1 rounded bg-[#131d31] hover:bg-[#1e2f4f] border border-[#21355a] text-slate-300 hover:text-white cursor-pointer"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    min="0.15"
                    max="3.5"
                    step="0.01"
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    className="w-24 sm:w-36 accent-sky-500 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setZoom((prev) => Math.min(3.5, parseFloat((prev + 0.08).toFixed(2))))}
                    className="p-1 rounded bg-[#131d31] hover:bg-[#1e2f4f] border border-[#21355a] text-slate-300 hover:text-white cursor-pointer"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono text-[11px] text-sky-300 w-12 text-right">
                    {Math.round(zoom * 100)}%
                  </span>
                </div>

                <div className="text-[10px] text-slate-400 flex items-center gap-1">
                  <span>💡 Drag photo freely to center face</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── 4. PRESET & UPLOAD TABS ── */}
        <div className="flex items-center gap-1.5 border-b border-[#1b2b48] pb-2 text-xs flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('adjust')}
            className={`px-3 py-1 rounded-lg font-semibold transition-colors cursor-pointer flex items-center gap-1 ${
              activeTab === 'adjust' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Frame & Adjust</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('url')}
            className={`px-3 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
              activeTab === 'url' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            URL & Upload
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('management')}
            className={`px-3 py-1 rounded-lg font-semibold transition-colors cursor-pointer flex items-center gap-1 ${
              activeTab === 'management' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Management Presets</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('doctors')}
            className={`px-3 py-1 rounded-lg font-semibold transition-colors cursor-pointer flex items-center gap-1 ${
              activeTab === 'doctors' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Doctor Presets</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('hospital')}
            className={`px-3 py-1 rounded-lg font-semibold transition-colors cursor-pointer flex items-center gap-1 ${
              activeTab === 'hospital' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Building className="w-3.5 h-3.5" />
            <span>Facility Presets</span>
          </button>
        </div>

        {/* Tab 1: URL & Upload File */}
        {activeTab === 'url' && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-300">Image URL or Public File Path</label>
              <div className="relative">
                <LinkIcon className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={tempUrl}
                  onChange={(e) => {
                    setTempUrl(e.target.value)
                    handleResetAdjustments()
                  }}
                  placeholder="e.g. /media/management/dr-usman-zafar.webp or https://..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#21355a] bg-[#131d31] text-xs font-mono text-white focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-300">Or Upload File from Device</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  handleResetAdjustments()
                  handleFileUpload(e)
                }}
                className="hidden"
              />
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2.5 px-3 rounded-xl border border-dashed border-[#21355a] hover:border-sky-500 bg-[#131d31]/60 hover:bg-[#131d31] text-slate-300 hover:text-white text-xs font-medium flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
              >
                <Upload className={`w-3.5 h-3.5 text-sky-400 ${isUploading ? 'animate-bounce' : ''}`} />
                <span>{isUploading ? 'Uploading & Converting to WebP...' : 'Browse computer / Upload image'}</span>
              </button>
              {uploadError && (
                <p className="text-[11px] text-amber-400 font-medium">{uploadError}</p>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Management Presets */}
        {activeTab === 'management' && (
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-sky-400 flex items-center gap-1">
              <User className="w-3 h-3" />
              <span>Official Management & Leadership Portraits:</span>
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
              {MANAGEMENT_PRESETS.map((m) => (
                <button
                  key={m.url}
                  type="button"
                  onClick={() => {
                    setTempUrl(m.url)
                    handleResetAdjustments()
                  }}
                  className={`p-2 rounded-lg text-left text-[11px] border transition-all cursor-pointer flex items-center gap-2 ${
                    tempUrl === m.url
                      ? 'border-sky-500 bg-sky-950/40 text-sky-200'
                      : 'border-[#21355a] bg-[#131d31] text-slate-300 hover:text-white hover:border-slate-500'
                  }`}
                >
                  <PresetThumbnail
                    src={m.url}
                    fallbackIcon={User}
                    rounded={shape === 'circle' ? 'rounded-full' : 'rounded-lg'}
                  />
                  <span className="truncate text-xs">{m.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Doctor Presets */}
        {activeTab === 'doctors' && (
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-sky-400 flex items-center gap-1">
              <Stethoscope className="w-3 h-3" />
              <span>Verified Consultant Portraits:</span>
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
              {DOCTOR_CARD_PRESETS.map((doc) => (
                <button
                  key={doc.url}
                  type="button"
                  onClick={() => {
                    setTempUrl(doc.url)
                    handleResetAdjustments()
                  }}
                  className={`p-2 rounded-lg text-left text-[11px] border transition-all cursor-pointer flex items-center gap-2 ${
                    tempUrl === doc.url
                      ? 'border-sky-500 bg-sky-950/40 text-sky-200'
                      : 'border-[#21355a] bg-[#131d31] text-slate-300 hover:text-white hover:border-slate-500'
                  }`}
                >
                  <PresetThumbnail
                    src={doc.url}
                    fallbackIcon={User}
                    rounded={shape === 'circle' ? 'rounded-full' : 'rounded-lg'}
                  />
                  <span className="truncate text-xs">{doc.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: Hospital Facility Presets */}
        {activeTab === 'hospital' && (
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-sky-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>Official Hospital Facilities & Badges:</span>
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
              {HOSPITAL_MEDIA_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => {
                    setTempUrl(preset.url)
                    handleResetAdjustments()
                  }}
                  className={`p-2 rounded-lg text-left text-[11px] border transition-all cursor-pointer flex items-center gap-2 ${
                    tempUrl === preset.url
                      ? 'border-sky-500 bg-sky-950/40 text-sky-200'
                      : 'border-[#21355a] bg-[#131d31] text-slate-300 hover:text-white hover:border-slate-500'
                  }`}
                >
                  <PresetThumbnail
                    src={preset.url}
                    fallbackIcon={preset.category === 'badge' ? ShieldCheck : Building}
                    rounded="rounded"
                  />
                  <span className="truncate text-xs">{preset.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tab 5: Instructions / Adjust Tab Info */}
        {activeTab === 'adjust' && (
          <div className="p-3 rounded-xl bg-[#09101d] border border-[#1b2b48] text-[11px] text-slate-300 space-y-1">
            <div className="font-bold text-sky-400">Framing Instructions:</div>
            <ul className="list-disc list-inside space-y-0.5 text-slate-400">
              <li>Use <strong>Fit Full Photo</strong> to instantly show the complete person inside the circle without cutting any edges.</li>
              <li>Use <strong>Pull Down (Head Room)</strong> or drag with your mouse/touch to center the face at eye-level.</li>
              <li>Zoom smoothly from wide view (15%) to close-up (350%) using the slider or mouse wheel.</li>
              <li>Selecting Circular Frame preserves original photo quality. Manual adjustments save a high-res custom crop.</li>
            </ul>
          </div>
        )}

        {/* ── 5. ACTIONS FOOTER ── */}
        <div className="flex items-center justify-between pt-3 border-t border-[#1b2b48] flex-wrap gap-2">
          <button
            type="button"
            onClick={onRemove}
            className="px-3 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900 border border-rose-800/60 text-rose-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Remove Image</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl border border-[#21355a] bg-[#131d31] text-slate-300 hover:text-white text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isUploading || isProcessing}
              onClick={handleApplyClick}
              className="px-4 py-1.5 rounded-xl bg-[#0B4F9E] hover:bg-[#083c78] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {isUploading || isProcessing ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Processing & Saving...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Apply Image</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

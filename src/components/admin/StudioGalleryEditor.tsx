'use client'

import React, { useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Image as ImageIcon,
  Images,
  Link as LinkIcon,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { getStaffAuthBearerHeaders } from '@/lib/api-client'
import {
  MAX_GALLERY_IMAGES,
  makeGalleryImageId,
  resolveGalleryImages,
  type StudioGalleryImage,
} from '@/lib/cms/dynamic-sections'

export interface StudioGalleryEditorProps {
  images?: StudioGalleryImage[] | null
  legacySingleUrl?: string | null
  legacyImagePosition?: string | null
  onChange: (nextImages: StudioGalleryImage[]) => void
  label?: string
  hint?: string
  folder?: 'careers' | 'news' | 'uploads'
  accent?: 'emerald' | 'rose' | 'sky'
  allowCaptions?: boolean
  maxImages?: number
}

const HOSPITAL_PHOTO_PRESETS = [
  { label: 'Hospital Main Entry', url: '/media/gallery/raazi-hospital-main-entry.webp' },
  { label: 'Exterior Facade', url: '/media/gallery/raazi-hospital-exterior-facade.webp' },
  { label: 'Consultant OPD Wing', url: '/media/gallery/raazi-consultant-opd-wing.webp' },
  { label: 'Modular Operation Theatre', url: '/media/gallery/raazi-operation-theatre-surgical-suite.webp' },
  { label: 'Neonatal Incubator Suite', url: '/media/gallery/raazi-neonatal-incubator-suite.webp' },
  { label: 'Inpatient Executive Ward', url: '/media/gallery/raazi-inpatient-executive-ward.webp' },
  { label: 'Surgical Block R-6', url: '/media/locations/block-r6-surgical-block.webp' },
  { label: 'Children Hospital R-10', url: '/media/locations/block-r10-children-hospital.webp' },
]

/**
 * Downscales only huge files (>3.2MB or >2200px) preserving original aspect ratio
 * cleanly without any cropping, for JSON-fallback or upload speed.
 */
async function readFileAsResizedDataUrl(file: File): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`))
    reader.readAsDataURL(file)
  })
  if (file.size <= 2_500_000) return rawDataUrl

  return await new Promise<string>((resolve) => {
    const img = new window.Image()
    img.onload = () => {
      const maxDim = 1800
      const w = img.naturalWidth || 1200
      const h = img.naturalHeight || 1500
      const scale = Math.min(1, maxDim / Math.max(w, h))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(w * scale))
      canvas.height = Math.max(1, Math.round(h * scale))
      const ctx = canvas.getContext('2d')
      if (!ctx) return resolve(rawDataUrl)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/webp', 0.88))
    }
    img.onerror = () => resolve(rawDataUrl)
    img.src = rawDataUrl
  })
}

async function uploadSingleGalleryFile(file: File, folder: string): Promise<string> {
  const headers = getStaffAuthBearerHeaders()
  // Omit Content-Type for FormData so browser sets multipart boundary automatically
  delete headers['Content-Type']

  try {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('folder', folder)
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: formData,
    })
    const data = await res.json().catch(() => null)
    if (res.ok && data?.success && typeof data.url === 'string' && data.url) {
      return data.url
    }
  } catch {
    // Fall through to base64 JSON upload endpoint below
  }

  const dataUrl = await readFileAsResizedDataUrl(file)
  const jsonHeaders = getStaffAuthBearerHeaders({ 'Content-Type': 'application/json' })
  const fallbackRes = await fetch('/api/admin/upload', {
    method: 'POST',
    credentials: 'include',
    headers: jsonHeaders,
    body: JSON.stringify({ dataUrl, filename: file.name, folder }),
  })
  const fallbackData = await fallbackRes.json().catch(() => null)
  if (fallbackRes.ok && fallbackData?.success && typeof fallbackData.url === 'string' && fallbackData.url) {
    return fallbackData.url
  }
  throw new Error(fallbackData?.error || `Failed to upload "${file.name}" (HTTP ${fallbackRes.status})`)
}

/**
 * Unified admin uploader for Content Studio that handles BOTH single pictures and
 * multi-image galleries (e.g. multiple 4:5 hiring posts or Raazi 5 / Raazi 7 project sets).
 */
export function StudioGalleryEditor({
  images,
  legacySingleUrl,
  legacyImagePosition,
  onChange,
  label = 'Pictures Gallery (Single or Multiple Images)',
  hint = 'Select 1 picture (e.g. a 4:5 hiring post) OR select multiple photos at once (e.g. Raazi 5 / Raazi 7 project photos). Nothing is cropped.',
  folder = 'uploads',
  accent = 'sky',
  allowCaptions = true,
  maxImages = MAX_GALLERY_IMAGES,
}: StudioGalleryEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [urlDraft, setUrlDraft] = useState('')
  const [showUrlBar, setShowUrlBar] = useState(false)
  const [showPresets, setShowPresets] = useState(false)
  const [uploadingStatus, setUploadingStatus] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [previewImg, setPreviewImg] = useState<StudioGalleryImage | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const currentImages = resolveGalleryImages(
    {
      images,
      imageUrl: legacySingleUrl,
      imagePosition: legacyImagePosition,
    },
    { includeHidden: true }
  )

  const accentText =
    accent === 'emerald' ? 'text-emerald-300' : accent === 'rose' ? 'text-rose-300' : 'text-sky-300'
  const accentBtn =
    accent === 'emerald'
      ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-500/40'
      : accent === 'rose'
      ? 'bg-rose-600 hover:bg-rose-500 border-rose-500/40'
      : 'bg-sky-600 hover:bg-sky-500 border-sky-500/40'

  const handleFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'))
    if (files.length === 0) {
      setErrorMsg('Please select valid image files (JPG, PNG, WEBP).')
      return
    }

    const remainingSlots = Math.max(0, maxImages - currentImages.length)
    if (remainingSlots <= 0) {
      setErrorMsg(`Gallery limit reached (maximum ${maxImages} pictures per item).`)
      return
    }

    const batch = files.slice(0, remainingSlots)
    setErrorMsg(null)
    const uploaded: StudioGalleryImage[] = []
    const failures: string[] = []

    for (let i = 0; i < batch.length; i++) {
      const file = batch[i]!
      setUploadingStatus(`Uploading ${i + 1} / ${batch.length}: ${file.name}`)
      try {
        const url = await uploadSingleGalleryFile(file, folder)
        uploaded.push({
          id: makeGalleryImageId(),
          url,
        })
      } catch (err: any) {
        failures.push(`${file.name}: ${err?.message || 'upload failed'}`)
      }
    }

    setUploadingStatus(null)
    if (uploaded.length > 0) {
      onChange([...currentImages, ...uploaded])
    }
    if (failures.length > 0) {
      setErrorMsg(failures.join(' · '))
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleAddUrl = (rawUrl?: string) => {
    const clean = (rawUrl ?? urlDraft).trim()
    if (!clean) return
    if (currentImages.length >= maxImages) {
      setErrorMsg(`Maximum ${maxImages} pictures allowed.`)
      return
    }
    setErrorMsg(null)
    onChange([...currentImages, { id: makeGalleryImageId(), url: clean }])
    if (!rawUrl) {
      setUrlDraft('')
      setShowUrlBar(false)
    }
  }

  const handleMove = (index: number, dir: -1 | 1) => {
    const target = index + dir
    if (target < 0 || target >= currentImages.length) return
    const next = [...currentImages]
    const tmp = next[index]!
    next[index] = next[target]!
    next[target] = tmp
    onChange(next)
  }

  const handleRemove = (index: number) => {
    onChange(currentImages.filter((_, idx) => idx !== index))
  }

  const handleCaptionChange = (index: number, field: 'captionEn' | 'captionUr', value: string) => {
    onChange(
      currentImages.map((img, idx) => (idx === index ? { ...img, [field]: value } : img))
    )
  }

  return (
    <div
      className={cn(
        'p-3.5 rounded-xl bg-[#080d19] border transition-colors space-y-3',
        isDragging ? 'border-sky-400 bg-sky-950/20' : 'border-[#1b2b48]'
      )}
      onDragOver={(e) => {
        e.preventDefault()
        setIsDragging(true)
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setIsDragging(false)
        if (e.dataTransfer?.files?.length) {
          handleFiles(e.dataTransfer.files)
        }
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          if (e.target.files?.length) handleFiles(e.target.files)
        }}
        className="hidden"
      />

      {/* Header & Primary Action Toolbar */}
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Images className={cn('w-3.5 h-3.5', accentText)} />
            <label className={cn('text-[11px] font-bold uppercase tracking-wider', accentText)}>
              {label}
            </label>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#131d31] text-slate-300 border border-[#24395e]">
              {currentImages.length === 0
                ? 'No images'
                : currentImages.length === 1
                ? '1 Image'
                : `${currentImages.length} Images`}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{hint}</p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            disabled={Boolean(uploadingStatus)}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              'px-3 py-1.5 rounded-lg text-[11px] font-bold text-white border flex items-center gap-1.5 cursor-pointer shadow-xs transition-all disabled:opacity-60',
              accentBtn
            )}
          >
            {uploadingStatus ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            <span>
              {currentImages.length === 0
                ? 'Upload Picture(s)'
                : 'Add More Picture(s)'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowPresets((s) => !s)
              setShowUrlBar(false)
            }}
            className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[#131d31] hover:bg-[#1a2843] text-slate-200 border border-[#24395e] flex items-center gap-1 cursor-pointer"
          >
            <ImageIcon className="w-3 h-3 text-sky-400" />
            <span>Library</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowUrlBar((s) => !s)
              setShowPresets(false)
            }}
            className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[#131d31] hover:bg-[#1a2843] text-slate-200 border border-[#24395e] flex items-center gap-1 cursor-pointer"
          >
            <LinkIcon className="w-3 h-3 text-slate-400" />
            <span>URL</span>
          </button>

          {currentImages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (
                  currentImages.length === 1 ||
                  confirm(`Remove all ${currentImages.length} picture(s) from this item?`)
                ) {
                  onChange([])
                }
              }}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-rose-950/60 hover:bg-rose-900/80 text-rose-200 border border-rose-800/50 flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>{currentImages.length > 1 ? 'Clear All' : 'Remove'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Upload Progress or Error */}
      {uploadingStatus && (
        <div className="px-3 py-2 rounded-lg bg-sky-950/60 border border-sky-700/60 text-xs text-sky-200 flex items-center gap-2">
          <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
          <span>{uploadingStatus}</span>
        </div>
      )}
      {errorMsg && (
        <div className="px-3 py-2 rounded-lg bg-rose-950/60 border border-rose-700/60 text-xs text-rose-200 flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="text-rose-300 hover:text-white cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Optional Add URL Drawer */}
      {showUrlBar && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-[#0c1527] border border-[#24395e]">
          <input
            type="text"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAddUrl()
              }
            }}
            placeholder="/media/gallery/... or https://..."
            className="flex-1 px-2.5 py-1.5 rounded-md bg-[#060A14] border border-[#21355a] text-xs text-white font-mono focus:outline-none focus:border-sky-400"
          />
          <button
            type="button"
            onClick={() => handleAddUrl()}
            className="px-3 py-1.5 rounded-md bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      )}

      {/* Optional Hospital Preset Strip */}
      {showPresets && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 rounded-lg bg-[#0c1527] border border-[#24395e]">
          {HOSPITAL_PHOTO_PRESETS.map((preset) => (
            <button
              key={preset.url}
              type="button"
              onClick={() => {
                handleAddUrl(preset.url)
                setShowPresets(false)
              }}
              className="flex items-center gap-2 p-1.5 rounded-lg bg-[#060A14] hover:bg-[#131d31] border border-[#1b2b48] text-left cursor-pointer transition-colors"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preset.url} alt="" className="w-8 h-8 rounded object-cover shrink-0 bg-slate-800" />
              <span className="text-[10px] font-semibold text-slate-200 line-clamp-2">{preset.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Thumbnail Grid (or Drop Prompt when empty) */}
      {currentImages.length === 0 ? (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full py-5 px-4 rounded-xl border border-dashed border-[#27406b] bg-[#060A14]/70 hover:bg-[#0b1324] hover:border-sky-500/60 transition-colors flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer"
        >
          <Upload className="w-5 h-5 text-slate-400" />
          <span className="text-xs font-bold text-slate-200">
            Click or drop 1 picture or multiple pictures here
          </span>
          <span className="text-[11px] text-slate-400">
            Ideal for 4:5 hiring posters, single announcements, or 10+ photo galleries
          </span>
        </button>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {currentImages.map((img, idx) => (
            <div
              key={img.id + img.url}
              className="rounded-xl border border-[#223557] bg-[#0c1424] overflow-hidden flex flex-col"
            >
              <div className="relative aspect-[4/5] bg-black/70 overflow-hidden group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt={img.captionEn || `Picture ${idx + 1}`}
                  onClick={() => setPreviewImg(img)}
                  className="w-full h-full object-contain cursor-zoom-in"
                />
                <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-mono font-bold text-white border border-white/15">
                  #{idx + 1}
                </span>
                <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    title="Move earlier"
                    className="p-1 rounded bg-black/75 hover:bg-black text-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === currentImages.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    title="Move later"
                    className="p-1 rounded bg-black/75 hover:bg-black text-white disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    title="Remove picture"
                    className="p-1 rounded bg-rose-900/90 hover:bg-rose-700 text-white cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
              {allowCaptions && (
                <div className="p-1.5 border-t border-[#1b2b48]">
                  <input
                    type="text"
                    value={img.captionEn || ''}
                    onChange={(e) => handleCaptionChange(idx, 'captionEn', e.target.value)}
                    placeholder="Optional caption..."
                    className="w-full px-2 py-1 rounded bg-[#060A14] border border-[#1d3050] text-[10px] text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Quick Lightbox inside Studio */}
      {previewImg && (
        <div
          className="fixed inset-0 z-[320] flex items-center justify-center bg-black/85 p-6"
          onClick={() => setPreviewImg(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewImg(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewImg.url}
            alt={previewImg.captionEn || 'Preview'}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-full rounded-xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  )
}

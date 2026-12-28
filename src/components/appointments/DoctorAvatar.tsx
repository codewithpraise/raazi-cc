'use client'

import React, { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'

export const DEFAULT_DOCTOR_AVATAR = '/media/doctors/portraits/consultant-avatar.webp'

interface DoctorAvatarProps {
  src?: string | null
  name: string
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

const SIZE_CLASSES: Record<NonNullable<DoctorAvatarProps['size']>, string> = {
  sm: 'w-9 h-9 rounded-lg',
  md: 'w-12 h-12 rounded-xl',
  lg: 'w-14 h-14 rounded-2xl',
}

export function DoctorAvatar({ src, name, className, size = 'md' }: DoctorAvatarProps) {
  const cleanSrc = typeof src === 'string' && src.trim() && src.trim() !== '__NONE__' ? src.trim() : DEFAULT_DOCTOR_AVATAR
  const [imgSrc, setImgSrc] = useState<string>(cleanSrc)

  useEffect(() => {
    setImgSrc(cleanSrc)
  }, [cleanSrc])

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={imgSrc}
      alt={name}
      loading="lazy"
      decoding="async"
      onError={() => {
        if (imgSrc !== DEFAULT_DOCTOR_AVATAR) {
          setImgSrc(DEFAULT_DOCTOR_AVATAR)
        }
      }}
      className={cn(
        SIZE_CLASSES[size],
        'object-cover object-top border border-neutral-200 dark:border-zinc-700 bg-neutral-100 dark:bg-zinc-800 shrink-0',
        className
      )}
    />
  )
}

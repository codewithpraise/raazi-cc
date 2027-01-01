'use client'

import React, { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'

export const MALE_DOCTOR_SILHOUETTE = '/media/doctors/portraits-normalized/male-demi.webp'
export const FEMALE_DOCTOR_SILHOUETTE = '/media/doctors/portraits-normalized/female-demi.webp'
export const DEFAULT_DOCTOR_AVATAR = MALE_DOCTOR_SILHOUETTE

const FEMALE_NAME_PATTERN =
  /misbah|ramlah|aisha|ayesha|fatima|saba|saima|fakhra|bushra|noshaba|zarqa|farhat|sadia|uzma|rabia|rabeea|amna|mariam|maryam|shazia|nighat|samina|tahira|sobia|shifa|lubna|sehar|maimoona|arooba|beenish|amara|naima|farukh|farzana|fouzia|fauzia|shaista|shaiza|tayaba|tayyaba|sidra|umaira|zohra|madiha|raffia|nahid|nida|qurat|kiran|farah|farha|hina|javaria|naila|mudassira|nazish|nabila|humaira|sajida|rukhsana|saleha|madeeha|ruwaida|afia|shehzadi|kanwal|jabeen|shaheen/i

export function getDoctorFallbackAvatar(name?: string | null, gender?: string | null): string {
  if (String(gender || '').toLowerCase() === 'female') return FEMALE_DOCTOR_SILHOUETTE
  if (name && FEMALE_NAME_PATTERN.test(name)) return FEMALE_DOCTOR_SILHOUETTE
  return MALE_DOCTOR_SILHOUETTE
}

interface DoctorAvatarProps {
  src?: string | null
  name: string
  gender?: string | null
  className?: string
  size?: 'sm' | 'md' | 'lg' | 'card'
}

const SIZE_CLASSES: Record<NonNullable<DoctorAvatarProps['size']>, string> = {
  sm: 'w-9 h-9 rounded-lg border border-neutral-200 dark:border-zinc-700',
  md: 'w-12 h-12 rounded-xl border border-neutral-200 dark:border-zinc-700',
  lg: 'w-14 h-14 rounded-2xl border border-neutral-200 dark:border-zinc-700',
  card: 'absolute inset-0 w-full h-full rounded-none border-0',
}

export function DoctorAvatar({ src, name, gender, className, size = 'md' }: DoctorAvatarProps) {
  const fallback = getDoctorFallbackAvatar(name, gender)
  const raw = typeof src === 'string' ? src.trim() : ''
  const isMissingOrGeneric =
    !raw ||
    raw === '__NONE__' ||
    raw.includes('consultant-avatar')
  const cleanSrc = isMissingOrGeneric ? fallback : raw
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
        if (imgSrc !== fallback) {
          setImgSrc(fallback)
        }
      }}
      className={cn(
        SIZE_CLASSES[size],
        'block object-cover object-top bg-[#F3F6FA] dark:bg-zinc-800 shrink-0',
        className
      )}
    />
  )
}

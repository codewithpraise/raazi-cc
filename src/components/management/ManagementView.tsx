'use client'

import React, { useState, useEffect } from 'react'
import Image from 'next/image'
import {
  Award,
  MessageSquare,
  X,
  Building2,
  Sparkles,
  Phone,
  BookOpen,
  Quote,
} from 'lucide-react'
import { type ManagementLeader, type ManagementSectionsData } from '@/lib/data/management'
import { getCategoryDefaultAvatar } from '@/lib/cms/avatars'
import { safeApiFetch } from '@/lib/api-client'
import { cn } from '@/lib/utils'

interface ManagementViewProps {
  data: ManagementSectionsData
  locale: string
}

export function ManagementView({ data, locale }: ManagementViewProps) {
  const isUrdu = locale === 'ur'
  const isRTL = isUrdu
  const [activeLeaderForMessage, setActiveLeaderForMessage] = useState<ManagementLeader | null>(null)
  const [currentData, setCurrentData] = useState<ManagementSectionsData>(data)

  // Live synchronizer: seamlessly reflect changes and newly added persons from Content Studio
  useEffect(() => {
    let cancelled = false
    const fetchLiveManagement = async () => {
      try {
        const res = await safeApiFetch('/api/public/content-studio?t=' + Date.now(), {
          cache: 'no-store',
        })
        if (res.ok && res.data && !cancelled) {
          const studio = res.data.data || res.data
          const ml = studio?.managementLeadership
          if (ml) {
            setCurrentData(prev => ({
              ...prev,
              boardLeaders: Array.isArray(ml.boardLeaders) && ml.boardLeaders.length > 0 ? ml.boardLeaders : prev.boardLeaders,
              boardTeam: Array.isArray(ml.boardTeam) && ml.boardTeam.length > 0 ? ml.boardTeam : prev.boardTeam,
              managementCommittee: Array.isArray(ml.managementCommittee) && ml.managementCommittee.length > 0 ? ml.managementCommittee : prev.managementCommittee,
              superintendents: Array.isArray(ml.superintendents) && ml.superintendents.length > 0 ? ml.superintendents : prev.superintendents,
            }))
          }
        }
      } catch {}
    }
    fetchLiveManagement()

    // Immediate reactive updates from Content Studio events in same browser session
    const handleCmsUpdate = (e: any) => {
      const ml = e?.detail?.managementLeadership
      if (ml) {
        setCurrentData(prev => ({
          ...prev,
          boardLeaders: Array.isArray(ml.boardLeaders) && ml.boardLeaders.length > 0 ? ml.boardLeaders : prev.boardLeaders,
          boardTeam: Array.isArray(ml.boardTeam) && ml.boardTeam.length > 0 ? ml.boardTeam : prev.boardTeam,
          managementCommittee: Array.isArray(ml.managementCommittee) && ml.managementCommittee.length > 0 ? ml.managementCommittee : prev.managementCommittee,
          superintendents: Array.isArray(ml.superintendents) && ml.superintendents.length > 0 ? ml.superintendents : prev.superintendents,
        }))
      }
    }
    window.addEventListener('raazi_cms_updated', handleCmsUpdate)
    return () => {
      cancelled = true
      window.removeEventListener('raazi_cms_updated', handleCmsUpdate)
    }
  }, [])

  // Close modal on Escape key press and manage body scroll
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveLeaderForMessage(null)
      }
    }
    if (activeLeaderForMessage) {
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', handleKeyDown)
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [activeLeaderForMessage])

  // Shared card renderer adhering strictly to DoctorCard design language
  const renderManagementCard = (
    leader: ManagementLeader,
    options: {
      enableMessage?: boolean
      isBoard?: boolean
    } = {}
  ) => {
    // Title Case for names per Patch FF.4 (Do NOT use ALL CAPS)
    const displayName = isUrdu ? leader.nameUr : leader.name
    const displayTitle = isUrdu ? leader.titleUr : leader.titleEn
    const hasMessage = Boolean(options.enableMessage && leader.hasMessage)

    return (
      <div
        key={leader.id}
        tabIndex={hasMessage ? 0 : undefined}
        role={hasMessage ? 'button' : undefined}
        aria-label={hasMessage ? `${displayName} - ${displayTitle} (${isUrdu ? 'پیغام پڑھیں' : 'View Message'})` : undefined}
        onClick={hasMessage ? () => setActiveLeaderForMessage(leader) : undefined}
        onKeyDown={
          hasMessage
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setActiveLeaderForMessage(leader)
                }
              }
            : undefined
        }
        className={cn(
          'group flex flex-col h-full rounded-2xl bg-white dark:bg-[#121216]',
          // Exact DoctorCard contour, rings, and elevation
          'border border-[rgba(0,97,175,0.22)] dark:border-sky-800/60',
          'ring-1 ring-[rgba(0,97,175,0.06)] dark:ring-sky-900/30',
          'shadow-[0_2px_8px_rgba(0,97,175,0.06),0_8px_20px_rgba(0,97,175,0.05)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.4)]',
          'outline outline-4 outline-[rgba(0,97,175,0.04)] -outline-offset-4',
          // Radiant Sapphire Glow on Hover
          'hover:border-[#0061af] dark:hover:border-sky-400',
          'hover:shadow-[0_0_0_1px_rgba(0,97,175,0.30),0_8px_24px_rgba(0,97,175,0.18),0_16px_40px_rgba(0,97,175,0.12),0_0_20px_rgba(0,97,175,0.14)]',
          'hover:-translate-y-1',
          'transition-all duration-300 ease-out overflow-hidden',
          hasMessage && 'cursor-pointer',
          options.isBoard && 'border-[#0061af]/40 ring-[#0061af]/10'
        )}
      >
        {/* ── PHOTO STAGE: CIRCULAR OR RECTANGULAR/SQUARE FRAME ── */}
        {(() => {
          const rawPhoto = (leader.photoUrl && leader.photoUrl.trim()) || ''
          const isSilhouette = !rawPhoto || rawPhoto.includes('silhouette') || rawPhoto.includes('demi')
          const safePhoto = rawPhoto || getCategoryDefaultAvatar({ category: 'management', name: leader.name })

          // Default silhouette/placeholder images MUST NEVER be rendered in a circle frame.
          // They must look identical to the rest (clean full-bleed card stage).
          // Circular frame is strictly reserved for real, custom-uploaded portraits.
          const isCircle = !isSilhouette && (leader.photoShape === 'circle' || leader.frameShape === 'circle')

          if (isCircle) {
            return (
              <div className="relative aspect-[4/3] w-full shrink-0 bg-white dark:bg-[#121216] flex items-center justify-center p-2.5 sm:p-3 overflow-hidden">
                <div className="relative z-10 w-32 h-32 sm:w-36 sm:h-36 md:w-40 md:h-40 aspect-square rounded-full border-2 border-[#0061af]/40 ring-4 ring-[#0061af]/10 dark:ring-sky-500/10 overflow-hidden shadow-md flex items-center justify-center bg-white dark:bg-[#121216] shrink-0 group-hover:scale-105 group-hover:border-[#0061af] transition-all duration-300">
                  <Image
                    src={safePhoto}
                    alt={displayName}
                    width={400}
                    height={400}
                    sizes="(max-width: 640px) 160px, 180px"
                    className="w-full h-full aspect-square object-cover object-center transition-transform duration-300"
                  />
                </div>
              </div>
            )
          }

          return (
            <div className="relative aspect-[4/3] w-full shrink-0 bg-white dark:bg-[#121216] flex items-center justify-center overflow-hidden">
              <div className="relative z-10 w-full h-full flex items-center justify-center">
                <Image
                  src={safePhoto}
                  alt={displayName}
                  width={600}
                  height={450}
                  sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 320px"
                  className={cn(
                    'w-full h-full transition-transform duration-300',
                    isSilhouette
                      ? 'object-cover object-center group-hover:scale-[1.02]'
                      : safePhoto.includes('/uploads/') || safePhoto.includes('arshad')
                      ? 'object-contain object-center p-2.5 sm:p-3 group-hover:scale-[1.03]'
                      : leader.id === 'dr-hassan-zia' || leader.tier === 'board'
                      ? 'object-cover object-top group-hover:scale-[1.02]'
                      : 'object-contain object-center p-2.5 sm:p-3 group-hover:scale-[1.03]'
                  )}
                />
                {/* Subtle bottom gradient blend - for torso cutout portraits */}
                {(!isSilhouette && (leader.id === 'dr-hassan-zia' || leader.tier === 'board')) && (
                  <div className="absolute inset-x-0 bottom-0 h-3 bg-gradient-to-t from-white via-white/40 to-transparent dark:from-[#121216] dark:via-[#121216]/40 to-transparent pointer-events-none z-15" />
                )}
              </div>
            </div>
          )
        })()}

        {/* ── CARD BODY: COMPACT MATCHING DOCTORCARD ── */}
        <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between bg-white dark:bg-[#121216]">
          <div className="space-y-1 text-center">
            {/* 1. Leader Name (Title Case per Patch FF.4) */}
            <div className="min-h-[1.75rem] sm:min-h-[2rem] flex items-center justify-center">
              <h3
                className={cn(
                  'font-bold text-sm sm:text-base text-[#0E1626] dark:text-white leading-snug group-hover:text-[#0061af] dark:group-hover:text-sky-400 transition-colors line-clamp-2 text-center',
                  isUrdu && 'font-urdu text-center text-base'
                )}
              >
                {displayName}
              </h3>
            </div>

            {/* 2. Designation Line */}
            <div className="min-h-[1rem] flex items-center justify-center">
              <span
                className={cn(
                  'text-xs font-semibold text-[#0061af] dark:text-sky-400 line-clamp-1 text-center',
                  isUrdu && 'font-urdu text-center'
                )}
              >
                {displayTitle}
              </span>
            </div>
          </div>

          {/* 4. "Message" Button — ONLY for Chairman & MS */}
          {hasMessage && (
            <div className="mt-2.5 pt-2 border-t border-neutral-100 dark:border-zinc-800 flex items-center">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setActiveLeaderForMessage(leader)
                }}
                className={cn(
                  'btn-awwwards-primary group w-full py-1.5 px-3 rounded-xl shrink-0 whitespace-nowrap',
                  'text-xs font-semibold text-white',
                  'flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all',
                  isUrdu && 'font-urdu'
                )}
                title={isUrdu ? 'پیغام پڑھیں' : 'View Official Message'}
              >
                <MessageSquare className="w-3.5 h-3.5 transition-transform duration-200 group-hover:scale-110 shrink-0" />
                <span className="whitespace-nowrap">{isUrdu ? 'پیغام' : 'Message'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="space-y-8 sm:space-y-10 max-w-5xl mx-auto">
        {/* ==================================================================== */}
        {/* ROW 1 (2 Cards): Chairman & Medical Superintendent                   */}
        {/* ==================================================================== */}
        <section id="section-board" aria-label={isUrdu ? 'بورڈ آف مینجمنٹ اور ٹیم' : 'Board Of Management And Team'}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6 max-w-xl mx-auto">
            {currentData.boardLeaders.map((leader) =>
              renderManagementCard(leader, { enableMessage: true, isBoard: true })
            )}
          </div>
        </section>

        {/* ==================================================================== */}
        {/* SECTION 2: MEMBERS OF THE MANAGEMENT (Strict 3-3-2 Layout)          */}
        {/* ==================================================================== */}
        <section id="section-committee" aria-labelledby="committee-heading">
          {/* Section Heading without indicator bar */}
          <div className="mb-4 sm:mb-5">
            <h2
              id="committee-heading"
              className={cn(
                'text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight',
                isUrdu && 'font-urdu-heading text-lg sm:text-xl leading-[1.6]'
              )}
            >
              {isUrdu ? 'اراکینِ انتظامیہ' : 'Members Of The Management'}
            </h2>
          </div>

          {/* Members of Management Committee (Equal size across all rows, centered bottom cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-5 sm:gap-6">
            {currentData.managementCommittee.map((member, idx) => {
              const isLastRowFirstItem = currentData.managementCommittee.length % 3 === 2 && idx === currentData.managementCommittee.length - 2
              return (
                <div
                  key={member.id || idx}
                  className={cn(
                    'md:col-span-2 flex flex-col',
                    isLastRowFirstItem && 'md:col-start-2'
                  )}
                >
                  {renderManagementCard(member, { enableMessage: false })}
                </div>
              )
            })}
          </div>
        </section>

        {/* Administration Desk Footer Card */}
        <div className="rounded-2xl bg-white dark:bg-[#121216] border border-slate-200/90 dark:border-zinc-800 p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3.5 text-center sm:text-left">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#0061af] dark:text-sky-400 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className={cn('text-sm font-bold text-slate-900 dark:text-white', isUrdu && 'font-urdu')}>
                {isUrdu ? 'ہسپتال انتظامیہ و دفتری رابطہ' : 'Hospital Administration Desk'}
              </h4>
              <p className={cn('text-xs text-slate-500 dark:text-zinc-400 mt-0.5', isUrdu && 'font-urdu text-xs')}>
                {isUrdu
                  ? 'انتظامی امور یا ادارہ جاتی معلومات کے لیے ہیلپ ڈیسک 051-111-122-333 پر رابطہ کریں۔'
                  : 'For institutional inquiries or official correspondence, reach our executive desk.'}
              </p>
            </div>
          </div>

          <a
            href="tel:051111122333"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0061af] hover:bg-[#004e8c] text-white font-bold text-xs shadow-xs transition-all shrink-0 cursor-pointer"
          >
            <Phone className="w-3.5 h-3.5 shrink-0" />
            <span>{isUrdu ? 'رابطہ کریں (051-111-122-333)' : 'Call Admin Desk: 051 111 122 333'}</span>
          </a>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* MESSAGE MODAL (OFFICIAL SIGNED MESSAGES FROM IMPACT REPORT 2024)     */}
      {/* ==================================================================== */}
      {activeLeaderForMessage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setActiveLeaderForMessage(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="message-modal-title"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-[#18181b] border border-slate-200 dark:border-zinc-700 shadow-2xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="relative p-6 sm:p-7 border-b border-slate-100 dark:border-zinc-800 bg-gradient-to-r from-slate-50 via-white to-blue-50/40 dark:from-zinc-900 dark:via-zinc-900 dark:to-blue-950/20 shrink-0">
              {/* Close Button */}
              <button
                type="button"
                onClick={() => setActiveLeaderForMessage(null)}
                className="absolute top-4 right-4 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 transition-colors cursor-pointer"
                aria-label="Close message modal"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-4">
                {(() => {
                  const modalRawPhoto = (activeLeaderForMessage.photoUrl && activeLeaderForMessage.photoUrl.trim()) || ''
                  const isModalSilhouette = !modalRawPhoto || modalRawPhoto.includes('silhouette') || modalRawPhoto.includes('demi')
                  const isLeaderCircle = !isModalSilhouette && (activeLeaderForMessage.photoShape === 'circle' || activeLeaderForMessage.frameShape === 'circle')
                  const modalSafePhoto = modalRawPhoto || getCategoryDefaultAvatar({ category: 'management', name: activeLeaderForMessage.name })

                  return (
                    <div
                      className={cn(
                        'relative overflow-hidden shrink-0 bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-700 shadow-md',
                        isLeaderCircle
                          ? 'w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 border-[#0061af]/40 ring-2 ring-[#0061af]/20'
                          : 'w-16 h-20 sm:w-20 sm:h-24 rounded-2xl'
                      )}
                    >
                      <Image
                        src={modalSafePhoto}
                        alt={isUrdu ? activeLeaderForMessage.nameUr : activeLeaderForMessage.name}
                        width={160}
                        height={200}
                        className={cn(
                          'w-full h-full',
                          isLeaderCircle || (modalRawPhoto && modalRawPhoto.includes('/uploads/'))
                            ? 'object-cover object-center'
                            : 'object-cover object-top'
                        )}
                      />
                    </div>
                  )
                })()}

                <div className="min-w-0 pr-8">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#0061af] dark:text-sky-300 text-[11px] font-bold border border-blue-200/80 dark:border-blue-900/60 uppercase tracking-wider mb-1.5">
                    <Award className="w-3.5 h-3.5 shrink-0" />
                    <span>{isUrdu ? activeLeaderForMessage.titleUr : activeLeaderForMessage.titleEn}</span>
                  </span>

                  <h3
                    id="message-modal-title"
                    className={cn(
                      'text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white truncate',
                      isUrdu && 'font-urdu text-xl sm:text-2xl'
                    )}
                  >
                    {isUrdu ? activeLeaderForMessage.nameUr : activeLeaderForMessage.name}
                  </h3>

                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                    {isUrdu
                      ? 'الخدمت رازی ہسپتال راولپنڈی — امپیکٹ رپورٹ 2024'
                      : 'Al-Khidmat Raazi Hospital Rawalpindi · Official Impact Report Message'}
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Body / Scrollable Content */}
            <div className="p-6 sm:p-7 overflow-y-auto space-y-5 text-slate-700 dark:text-zinc-300 leading-relaxed text-sm sm:text-base">
              {/* Optional Quranic Verse Callout for Chairman */}
              {(activeLeaderForMessage.quranVerseEn || activeLeaderForMessage.quranVerseUr) && (
                <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/90 dark:border-emerald-800/60 space-y-2 text-xs sm:text-sm text-emerald-950 dark:text-emerald-200 shadow-2xs">
                  <div className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-300">
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span className={cn(isUrdu && 'font-urdu')}>
                      {isUrdu ? 'فرمانِ باری تعالیٰ (سورۃ البقرہ: 261):' : 'Quranic Inscription (Surah Al-Baqarah 2:261):'}
                    </span>
                  </div>
                  <p className={cn('italic leading-relaxed', isUrdu && 'font-urdu not-italic leading-loose text-sm sm:text-base text-right')}>
                    {isUrdu ? activeLeaderForMessage.quranVerseUr : activeLeaderForMessage.quranVerseEn}
                  </p>
                </div>
              )}

              {/* Exact Official Message Paragraphs */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0061af] dark:text-sky-400">
                  <Quote className="w-4 h-4 shrink-0" />
                  <span>
                    {isUrdu
                      ? `${activeLeaderForMessage.nameUr} کا پیغام:`
                      : `Official Message:`}
                  </span>
                </div>

                <div className={cn('space-y-3.5', isUrdu && 'font-urdu text-base leading-relaxed text-right')}>
                  {(isUrdu ? activeLeaderForMessage.messageUr : activeLeaderForMessage.messageEn)
                    ?.split('\n\n')
                    .map((paragraph, index) => (
                      <p key={index} className="leading-relaxed">
                        {paragraph}
                      </p>
                    ))}
                </div>
              </div>

              {/* Sign-off Signature Block */}
              <div className={cn(
                'pt-5 border-t border-slate-200 dark:border-zinc-800 space-y-1',
                isUrdu ? 'text-right' : 'text-left'
              )}>
                <div className="font-extrabold text-slate-900 dark:text-white text-base">
                  {isUrdu ? activeLeaderForMessage.nameUr : activeLeaderForMessage.name}
                </div>
                <div className="text-xs font-semibold text-[#0061af] dark:text-sky-400">
                  {isUrdu ? activeLeaderForMessage.titleUr : activeLeaderForMessage.titleEn}
                </div>
                {(activeLeaderForMessage.credentialsEn || activeLeaderForMessage.credentialsUr) && (
                  <div className="text-xs text-slate-500 dark:text-zinc-400 pt-0.5 font-mono">
                    {isUrdu ? activeLeaderForMessage.credentialsUr : activeLeaderForMessage.credentialsEn}
                  </div>
                )}
                <div className="text-xs text-slate-500 dark:text-zinc-400">
                  {isUrdu ? 'الخدمت رازی ہسپتال راولپنڈی' : 'Al-Khidmat Raazi Hospital, Rawalpindi'}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-900/60 flex items-center justify-between shrink-0">
              <span className="text-xs text-slate-500 dark:text-zinc-400 font-mono">
                Official Leadership Statement
              </span>
              <button
                type="button"
                onClick={() => setActiveLeaderForMessage(null)}
                className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 text-xs font-bold transition-colors cursor-pointer"
              >
                {isUrdu ? 'بند کریں' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

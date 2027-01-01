'use client'

import React from 'react'
import { cn } from '@/lib/utils'

interface ToggleSwitchProps {
  checked: boolean
  onChange: (next: boolean) => void
  disabled?: boolean
  danger?: boolean
  isDark?: boolean
  showStatusLabel?: boolean
  onLabel?: string
  offLabel?: string
  ariaLabel?: string
  title?: string
  icon?: React.ReactNode
}

/**
 * Reliable accessible toggle switch immune to Tailwind version quirks and RTL flipping.
 * Uses explicit pixel dimensions and inline translateX so the thumb always slides left-to-right smoothly.
 */
export function ToggleSwitch({
  checked,
  onChange,
  disabled = false,
  danger = false,
  isDark = false,
  showStatusLabel = true,
  onLabel = 'ON',
  offLabel = 'OFF',
  ariaLabel,
  title,
  icon,
}: ToggleSwitchProps) {
  const trackColor = checked
    ? danger
      ? '#C8102E'
      : '#0B4F9E'
    : isDark
      ? '#334155'
      : '#CBD5E1'

  return (
    <div dir="ltr" className="inline-flex items-center gap-2 shrink-0">
      {showStatusLabel && (
        <span
          className={cn(
            'text-[10px] font-bold tracking-wider uppercase select-none tabular-nums min-w-[26px] text-right transition-colors',
            checked
              ? danger
                ? 'text-[#C8102E] dark:text-rose-400'
                : 'text-[#0B4F9E] dark:text-sky-400'
              : isDark
                ? 'text-slate-400'
                : 'text-neutral-400 dark:text-zinc-500'
          )}
        >
          {checked ? onLabel : offLabel}
        </span>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel}
        title={title}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        style={{
          width: 48,
          height: 26,
          padding: 0,
          backgroundColor: trackColor,
          transition: 'background-color 180ms ease',
        }}
        className="relative inline-flex items-center shrink-0 rounded-full cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4F9E] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#121215] shadow-inner"
      >
        <span
          style={{
            width: 20,
            height: 20,
            transform: checked ? 'translateX(25px)' : 'translateX(3px)',
            transition: 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="pointer-events-none inline-flex items-center justify-center rounded-full bg-white shadow-md will-change-transform"
        >
          {icon}
        </span>
      </button>
    </div>
  )
}

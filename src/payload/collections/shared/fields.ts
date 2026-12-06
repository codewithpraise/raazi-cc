import type { CollectionConfig } from 'payload'

/**
 * Shared verification metadata field group.
 * Applied to any record containing official hospital information.
 * Prevents unverified data from being silently published.
 */
export const verificationFields = [
  {
    name: 'verificationMetadata',
    type: 'group' as const,
    label: 'Verification & Provenance',
    admin: {
      description: 'Track the source and verification status of this information.',
    },
    fields: [
      {
        name: 'source',
        type: 'text' as const,
        label: 'Information Source',
        admin: {
          description: 'e.g. "Official Raazi website", "Client-provided document", "Phone call with admin"',
        },
      },
      {
        name: 'sourceUrl',
        type: 'text' as const,
        label: 'Source URL (if applicable)',
      },
      {
        name: 'verificationStatus',
        type: 'select' as const,
        label: 'Verification Status',
        dbName: 'verif_status',
        enumName: 'verif_status_enum',
        defaultValue: 'pending_hospital_confirmation',
        options: [
          { label: 'Pending Hospital Confirmation', value: 'pending_hospital_confirmation' },
          { label: 'Verified by Hospital', value: 'verified_by_hospital' },
          { label: 'Verified by Admin', value: 'verified_by_admin' },
          { label: 'Unverified — Do not publish', value: 'unverified' },
          { label: 'Disputed', value: 'disputed' },
          { label: 'Stale — Needs recheck', value: 'stale' },
        ],
      },
      {
        name: 'verifiedBy',
        type: 'text' as const,
        label: 'Verified By',
        admin: {
          description: 'Name or role of person who verified this information.',
        },
      },
      {
        name: 'lastVerifiedAt',
        type: 'date' as const,
        label: 'Last Verified At',
        admin: {
          date: { pickerAppearance: 'dayOnly' as const },
        },
      },
      {
        name: 'effectiveFrom',
        type: 'date' as const,
        label: 'Effective From',
      },
      {
        name: 'effectiveUntil',
        type: 'date' as const,
        label: 'Effective Until (leave empty if indefinite)',
      },
      {
        name: 'internalNotes',
        type: 'textarea' as const,
        label: 'Internal Notes (never published)',
        admin: {
          description: 'Internal notes about discrepancies, pending confirmations, etc.',
        },
      },
    ],
  },
]

/**
 * Bilingual text field — creates both English and Urdu versions.
 */
export function bilingualTextField(
  name: string,
  label: string,
  type: 'text' | 'textarea' = 'text',
  required = false
) {
  return {
    name,
    type: 'group' as const,
    label,
    fields: [
      {
        name: 'en',
        type: type as 'text' | 'textarea',
        label: `${label} (English)`,
        required,
      },
      {
        name: 'ur',
        type: type as 'text' | 'textarea',
        label: `${label} (اردو)`,
      },
    ],
  }
}

/**
 * Slug field with auto-generation from a source field.
 */
export function slugField(sourceField = 'title') {
  return {
    name: 'slug',
    type: 'text' as const,
    label: 'Slug (URL)',
    required: true,
    unique: true,
    index: true,
    admin: {
      description: 'Auto-generated from the title. Used in the URL.',
    },
    hooks: {
      beforeValidate: [
        ({ value, data }: { value?: unknown; data?: Record<string, unknown> }) => {
          if (!value && data?.[sourceField]) {
            const source = data[sourceField]
            if (typeof source === 'string') {
              return source
                .toLowerCase()
                .replace(/[^\w\s-]/g, '')
                .replace(/\s+/g, '-')
                .replace(/-+/g, '-')
                .trim()
            }
          }
          return typeof value === 'string' ? value : ''
        },
      ],
    },
  }
}

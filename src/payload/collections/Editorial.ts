/**
 * AL-KHIDMAT RAAZI HOSPITAL — Additional CMS Collections & Globals
 *
 * This file defines:
 * - ImpactReports collection  — annual impact data and public PDF reports
 * - Careers collection        — public job vacancy listings
 * - Homepage global           — hero copy, featured content, impact section
 *
 * RULES:
 * - No fabricated metrics, fabricated job listings, or invented impact figures.
 * - All published impact numbers must match officially approved hospital documents.
 * - Career listings must be confirmed open vacancies — unpublish when closed.
 */

import type { CollectionConfig, GlobalConfig } from 'payload'
import { revalidateCollection, revalidateGlobal } from '../hooks/revalidation'
import { canReadPublishedOrStaff, isContentAdminOrAbove, isSuperAdmin } from '../access/roles'

// ─────────────────────────────────────────────────────────────────────────────
// Impact Reports
// ─────────────────────────────────────────────────────────────────────────────

export const ImpactReports: CollectionConfig = {
  slug: 'impact-reports',
  labels: { singular: 'Impact Report', plural: 'Impact Reports' },
  admin: {
    useAsTitle: 'title',
    group: 'Content',
    description: 'Annual impact reports. All metrics must be taken from officially approved hospital documents. No invented figures.',
    defaultColumns: ['title', 'reportYear', 'isActive'],
  },
  access: {
    read: canReadPublishedOrStaff,
    create: isContentAdminOrAbove,
    update: isContentAdminOrAbove,
    delete: isSuperAdmin,
  },
  versions: { drafts: true },
  hooks: {
    ...revalidateCollection(() => ['/impact', '/'], 'impact'),
    afterRead: [
      ({ doc, req }) => {
        if (!req?.user && doc && typeof doc.title === 'object' && doc.title !== null) {
          doc.title = doc.title.en || doc.title.ur || 'Impact Report'
        }
        return doc
      },
    ],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      label: 'Report Title (English)',
      required: true,
      localized: true,
      admin: { description: 'e.g. "Annual Impact Report 2025"' },
    },
    {
      name: 'reportYear',
      type: 'number',
      label: 'Report Year',
      required: true,
    },
    {
      name: 'reportPeriod',
      type: 'text',
      label: 'Report Period',
      localized: true,
      admin: { description: 'e.g. "January - December 2025"' },
    },
    {
      name: 'summary',
      type: 'textarea',
      label: 'Executive Summary (English)',
      localized: true,
    },
    {
      name: 'reportPdf',
      type: 'upload',
      relationTo: 'media',
      label: 'Public PDF Report',
      admin: { description: 'Upload the official impact report PDF. Only upload after hospital approval.' },
    },
    {
      name: 'coverImage',
      type: 'upload',
      relationTo: 'media',
      label: 'Cover Image',
    },
    {
      name: 'metrics',
      type: 'array',
      label: 'Key Impact Metrics',
      admin: {
        description: 'Each metric must match an officially approved figure. Do NOT invent or estimate values.',
      },
      fields: [
        {
          name: 'label',
          type: 'text',
          label: 'Metric Label (English)',
          required: true,
          localized: true,
        },
        {
          name: 'value',
          type: 'text',
          label: 'Metric Value',
          required: true,
          admin: { description: 'e.g. "150,000+" — exact value as approved.' },
        },
        {
          name: 'unit',
          type: 'text',
          label: 'Unit / Suffix',
          admin: { description: 'e.g. "patients", "surgeries". Leave blank if value includes unit.' },
        },
        {
          name: 'icon',
          type: 'text',
          label: 'Icon Name (Lucide)',
          admin: { description: 'e.g. "users", "heart", "activity"' },
        },
        {
          name: 'description',
          type: 'text',
          label: 'Short Description',
          localized: true,
        },
        {
          name: 'isVerified',
          type: 'checkbox',
          label: 'Metric verified from approved document',
          defaultValue: false,
        },
      ],
    },
    {
      name: 'isActive',
      type: 'checkbox',
      label: 'Active / Publicly Visible',
      defaultValue: false,
    },
    {
      name: 'isFeatured',
      type: 'checkbox',
      label: 'Show on Homepage',
      defaultValue: false,
      admin: { description: 'Only one report should be featured on the homepage at a time.' },
    },
    {
      name: 'verificationNote',
      type: 'textarea',
      label: 'Internal Verification Notes (never published)',
    },
  ],
}

// ─────────────────────────────────────────────────────────────────────────────
// Careers / Vacancies
// ─────────────────────────────────────────────────────────────────────────────

export const Careers: CollectionConfig = {
  slug: 'careers',
  labels: { singular: 'Vacancy', plural: 'Vacancies' },
  admin: {
    useAsTitle: 'title',
    group: 'Content',
    description: 'Public job vacancy listings. Unpublish immediately when a position is filled.',
    defaultColumns: ['title', 'department', 'employmentType', 'deadline', 'isActive'],
  },
  access: {
    read: canReadPublishedOrStaff,
    create: isContentAdminOrAbove,
    update: isContentAdminOrAbove,
    delete: isSuperAdmin,
  },
  versions: { drafts: true },
  hooks: {
    ...revalidateCollection((doc) => ['/career', `/career/${doc.slug}`], 'careers'),
    afterRead: [
      ({ doc, req }) => {
        if (!req?.user && doc && typeof doc.title === 'object' && doc.title !== null) {
          doc.title = doc.title.en || doc.title.ur || doc.slug || 'Vacancy'
        }
        return doc
      },
    ],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      label: 'Position Title (English)',
      required: true,
      localized: true,
    },
    {
      name: 'slug',
      type: 'text',
      label: 'Slug (URL)',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'department',
      type: 'text',
      label: 'Department / Unit',
    },
    {
      name: 'facility',
      type: 'relationship',
      relationTo: 'facilities',
      label: 'Facility',
    },
    {
      name: 'employmentType',
      type: 'select',
      label: 'Employment Type',
      options: [
        { label: 'Full-time', value: 'full_time' },
        { label: 'Part-time', value: 'part_time' },
        { label: 'Contract', value: 'contract' },
        { label: 'Visiting / Locum', value: 'visiting' },
        { label: 'Internship / Trainee', value: 'internship' },
      ],
    },
    {
      name: 'deadline',
      type: 'date',
      label: 'Application Deadline',
    },
    {
      name: 'description',
      type: 'richText',
      label: 'Job Description',
      localized: true,
    },
    {
      name: 'requirements',
      type: 'richText',
      label: 'Requirements / Qualifications',
      localized: true,
    },
    {
      name: 'applicationInstructions',
      type: 'text',
      label: 'Application Instructions or Link',
      admin: {
        description: 'e.g. "Send CV to hr@alkhidmatraazi.com" or a URL. Do NOT create an application form here.',
      },
    },
    {
      name: 'applicationEmail',
      type: 'email',
      label: 'Application Email',
    },
    {
      name: 'isActive',
      type: 'checkbox',
      label: 'Active / Publicly Visible',
      defaultValue: false,
      admin: { description: 'Unpublish immediately when the position is filled.' },
    },
  ],
}

// ─────────────────────────────────────────────────────────────────────────────
// Homepage Global
// ─────────────────────────────────────────────────────────────────────────────

export const Homepage: GlobalConfig = {
  slug: 'homepage',
  label: 'Homepage',
  admin: { group: 'Content', description: 'Comprehensive controls for homepage hero, 2-row consultants grid, services, impact and home healthcare sections.' },
  access: {
    read: () => true,
    update: isContentAdminOrAbove,
  },
  hooks: revalidateGlobal(['/'], 'homepage'),
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Hero Section',
          fields: [
            {
              name: 'welcomeBadge',
              type: 'text',
              label: 'Welcome Badge Text',
              localized: true,
              admin: { description: 'e.g. "Welcome to Al-Khidmat Raazi Hospital Rawalpindi"' },
            },
            {
              name: 'heroHeadline',
              type: 'text',
              label: 'Hero Mission Headline',
              localized: true,
              admin: { description: 'Main prominent 3-line heading on desktop.' },
            },
            {
              name: 'heroSubheadline',
              type: 'text',
              label: 'Hero Vision Sub-headline',
              localized: true,
              admin: { description: 'Supporting vision statement displayed below the main headline.' },
            },
            {
              name: 'heroCTAPrimary',
              type: 'group',
              label: 'Primary CTA Button (e.g. Find a Consultant)',
              fields: [
                { name: 'label', type: 'text', label: 'Button Label', localized: true },
                { name: 'href', type: 'text', label: 'Link URL' },
              ],
            },
            {
              name: 'heroCTASecondary',
              type: 'group',
              label: 'Secondary CTA Button (e.g. 24/7 Emergency)',
              fields: [
                { name: 'label', type: 'text', label: 'Button Label', localized: true },
                { name: 'href', type: 'text', label: 'Link URL' },
              ],
            },
            {
              name: 'heroVideoId',
              type: 'text',
              label: 'YouTube Video ID',
              admin: { description: 'The 11-character YouTube video ID (e.g. "0c7_AwrUvZk").' },
            },
          ],
        },
        {
          label: 'Featured Doctors (2 Rows of 4)',
          fields: [
            {
              name: 'featuredDoctorsHeading',
              type: 'text',
              label: 'Section Heading',
              localized: true,
              defaultValue: 'Consultants',
            },
            {
              name: 'featuredDoctorsSubheading',
              type: 'text',
              label: 'Section Sub-heading',
              localized: true,
              admin: { description: 'e.g. "Verified clinical specialists and consultant physicians at Al-Khidmat Raazi Hospital."' },
            },
            {
              name: 'featuredDoctors',
              type: 'relationship',
              relationTo: 'doctors',
              hasMany: true,
              maxRows: 8,
              label: 'Featured Doctors (8 Consultants in 2 Rows of 4 Cards)',
              admin: {
                description: 'Select up to 8 doctors to display in the 2 rows of 4 cards on the homepage. If fewer than 8 are selected, the remaining cards are automatically populated with top-ranked doctors.',
              },
            },
          ],
        },
        {
          label: 'Featured Services',
          fields: [
            {
              name: 'featuredServicesHeading',
              type: 'text',
              label: 'Section Heading',
              localized: true,
              defaultValue: 'Our Services',
            },
            {
              name: 'featuredServicesSubheading',
              type: 'text',
              label: 'Section Sub-heading',
              localized: true,
            },
            {
              name: 'featuredServices',
              type: 'relationship',
              relationTo: 'services',
              hasMany: true,
              label: 'Featured Services (Homepage)',
            },
          ],
        },
        {
          label: 'Impact Section',
          fields: [
            {
              name: 'impactBadge',
              type: 'text',
              label: 'Section Badge',
              localized: true,
              admin: { description: 'e.g. "Raazi Hospital Impact Report 2024–2025"' },
            },
            {
              name: 'impactHeading',
              type: 'text',
              label: 'Impact Section Heading',
              localized: true,
            },
            {
              name: 'featuredImpactReport',
              type: 'relationship',
              relationTo: 'impact-reports',
              label: 'Featured Impact Report',
              admin: { description: 'The report whose metrics appear on the homepage.' },
            },
          ],
        },
        {
          label: 'Doorstep Home Services',
          fields: [
            {
              name: 'homeServicesBadge',
              type: 'text',
              label: 'Section Badge',
              localized: true,
              admin: { description: 'e.g. "Doorstep Patient Care"' },
            },
            {
              name: 'homeServicesHeading',
              type: 'text',
              label: 'Section Heading',
              localized: true,
              admin: { description: 'e.g. "Home Services"' },
            },
            {
              name: 'homeServicesSubheading',
              type: 'text',
              label: 'Section Sub-heading',
              localized: true,
              admin: { description: 'e.g. "Direct hospital home services: certified lab sample collection, verified pharmacy delivery, and diagnostic assistance."' },
            },
          ],
        },
        {
          label: 'Announcement Banner',
          fields: [
            {
              name: 'bannerActive',
              type: 'checkbox',
              label: 'Show Homepage Announcement Banner',
              defaultValue: false,
            },
            {
              name: 'bannerText',
              type: 'text',
              label: 'Banner Text',
              localized: true,
            },
            {
              name: 'bannerLink',
              type: 'text',
              label: 'Banner Link URL',
            },
            {
              name: 'bannerType',
              type: 'select',
              label: 'Banner Type',
              options: [
                { label: 'Info', value: 'info' },
                { label: 'Warning', value: 'warning' },
                { label: 'Success', value: 'success' },
              ],
              defaultValue: 'info',
            },
          ],
        },
      ],
    },
  ],
}

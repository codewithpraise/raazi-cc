import type { CollectionConfig } from 'payload'
import { revalidateCollection } from '../hooks/revalidation'
import { canReadPublishedOrStaff, isEditorOrAbove, isContentAdminOrAbove, isSuperAdmin } from '../access/roles'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Media', plural: 'Media' },
  admin: { group: 'Settings' },
  access: {
    read: () => true,
    create: isEditorOrAbove,
    update: isEditorOrAbove,
    delete: isSuperAdmin,
  },
  upload: {
    staticDir: '../public/media',
    mimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif', 'application/pdf'],
    // SVG is intentionally excluded: SVG without sanitization is an XSS vector.
    // If SVG is needed in future, add a sanitization hook before re-enabling.
    imageSizes: [
      { name: 'thumbnail', width: 400, height: 300, position: 'centre' },
      { name: 'card', width: 800, height: 600, position: 'centre' },
      { name: 'hero', width: 1920, height: 1080, position: 'centre' },
      { name: 'og', width: 1200, height: 630, position: 'centre' },
    ],
    adminThumbnail: 'thumbnail',
    focalPoint: true,
  },
  fields: [
    { name: 'alt', type: 'text', label: 'Alt Text (English)', required: true },
    { name: 'altUrdu', type: 'text', label: 'Alt Text (اردو)' },
    { name: 'caption', type: 'text', label: 'Caption' },
    { name: 'credit', type: 'text', label: 'Photo Credit' },
    {
      name: 'isApproved',
      type: 'checkbox',
      label: 'Approved for publication',
      defaultValue: false,
      admin: { description: 'Do NOT mark approved if image contains unverified information, stock imagery used misleadingly, or AI-generated people.' },
    },
  ],
}

export const AdminUsers: CollectionConfig = {
  slug: 'admin-users',
  labels: { singular: 'Admin User', plural: 'Admin Users' },
  admin: {
    useAsTitle: 'email',
    group: 'Settings',
    defaultColumns: ['name', 'email', 'role', 'isActive', 'updatedAt'],
    description: 'Authorized hospital administrators and staff. Managed exclusively by Super Admins.',
  },
  auth: {
    tokenExpiration: 7200, // 2-hour session duration for healthcare administrative security
    maxLoginAttempts: 5, // Account lock after 5 failed password attempts
    lockTime: 15 * 60 * 1000, // 15-minute cooldown
    cookies: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
    },
  },
  access: {
    // Unauthenticated requests have zero access to admin users
    read: ({ req }) => {
      if (!req.user) return false
      // Super Admin sees all users; others see only their own account
      if (req.user.role === 'super_admin') return true
      return { id: { equals: req.user.id } }
    },
    // Only Super Admin can provision new administrator accounts
    create: ({ req }) => req.user?.role === 'super_admin',
    // Super Admin can update any user; others can only edit their own profile
    update: ({ req }) => {
      if (!req.user) return false
      if (req.user.role === 'super_admin') return true
      return { id: { equals: req.user.id } }
    },
    // Only Super Admin can delete administrator accounts
    delete: ({ req }) => req.user?.role === 'super_admin',
    // Only active accounts can access the CMS admin panel; schedule_manager is restricted to the Schedule Portal
    admin: ({ req }) => {
      if (!req.user) return false
      if ((req.user as any).role === 'schedule_manager') return false
      return (req.user as { isActive?: boolean })?.isActive !== false
    },
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      label: 'Full Name',
      required: true,
    },
    {
      name: 'role',
      type: 'select',
      label: 'Role & Permissions',
      required: true,
      defaultValue: 'editor',
      options: [
        { label: 'Super Admin — Full system & user administration', value: 'super_admin' },
        { label: 'Content Admin — Can approve, publish and unpublish content', value: 'content_admin' },
        { label: 'Editor — Can draft and modify content (requires approval)', value: 'editor' },
        { label: 'Viewer — Read-only access to drafts and entries', value: 'viewer' },
        { label: 'Schedule Manager — Consultant schedule management only', value: 'schedule_manager' },
        { label: 'Reception / OPD Desk', value: 'reception' },
      ],
      access: {
        // Prevent privilege escalation: only Super Admin can change roles
        update: ({ req }) => req.user?.role === 'super_admin',
      },
      admin: {
        description: 'Governs permissions across all collections and clinical records.',
      },
    },
    {
      name: 'isActive',
      type: 'checkbox',
      label: 'Active Staff Member',
      defaultValue: true,
      access: {
        // Only Super Admin can activate or deactivate accounts
        update: ({ req }) => req.user?.role === 'super_admin',
      },
      admin: {
        description: 'Uncheck immediately upon staff departure to revoke access while preserving historical audit logs.',
      },
    },
    {
      name: 'department',
      type: 'text',
      label: 'Department / Hospital Unit',
      admin: {
        description: 'e.g. IT Administration, Clinical Governance, Patient Relations',
      },
    },
    {
      name: 'phone',
      type: 'text',
      label: 'Official Contact Number',
    },
  ],
}


export const AuditEvents: CollectionConfig = {
  slug: 'audit-events',
  labels: { singular: 'Audit Event', plural: 'Audit Events' },
  admin: { useAsTitle: 'action', group: 'Settings' },
  access: {
    read: ({ req }) => req.user?.role === 'super_admin' || req.user?.role === 'content_admin',
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'action', type: 'text', label: 'Action', required: true },
    { name: 'collection', type: 'text', label: 'Collection' },
    { name: 'documentId', type: 'text', label: 'Document ID' },
    { name: 'performedBy', type: 'relationship', relationTo: 'admin-users', label: 'Performed By' },
    { name: 'ipAddress', type: 'text', label: 'IP Address' },
    { name: 'metadata', type: 'json', label: 'Metadata' },
  ],
  timestamps: true,
}

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Page', plural: 'Pages' },
  admin: {
    useAsTitle: 'title',
    group: 'Content',
    defaultColumns: ['title', 'slug', 'isActive', 'updatedAt'],
    description: 'Official hospital pages. Upload hero banners, manage text, and attach gallery photos to any page directly from your device.',
  },
  access: {
    read: canReadPublishedOrStaff,
    create: isEditorOrAbove,
    update: isEditorOrAbove,
    delete: isSuperAdmin,
  },
  versions: { drafts: true },
  hooks: {
    ...revalidateCollection((doc) => [`/${doc.slug}`], 'pages'),
    afterRead: [
      ({ doc, req }) => {
        if (!req?.user && doc && typeof doc.title === 'object' && doc.title !== null) {
          doc.title = doc.title.en || doc.title.ur || doc.slug || 'Page'
        }
        return doc
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', label: 'Title (English)', required: true, localized: true },
    { name: 'slug', type: 'text', label: 'Slug', required: true, unique: true, index: true },
    { name: 'content', type: 'richText', label: 'Content', localized: true },
    { name: 'excerpt', type: 'textarea', label: 'Excerpt / Meta Description', localized: true },
    { name: 'heroImage', type: 'upload', relationTo: 'media', admin: { description: 'Primary banner or featured image for this page.' } },
    {
      name: 'images',
      type: 'array',
      label: 'Page Images / Gallery (1 or Multiple Pictures)',
      admin: {
        description: 'Upload 1 image or attach a multi-photo gallery directly from your device. Displayed uncropped.',
      },
      fields: [
        {
          name: 'image',
          type: 'upload',
          relationTo: 'media',
          required: true,
        },
        {
          name: 'caption',
          type: 'text',
          label: 'Caption (English)',
          localized: true,
        },
      ],
    },
    {
      name: 'imagePosition',
      type: 'text',
      label: 'Image Position on Public Page',
      defaultValue: 'bottom',
      admin: {
        components: {
          Field: '@/payload/components/PayloadImagePositionField#PayloadImagePositionField',
        },
      },
    },
    {
      name: 'imageSize',
      type: 'text',
      label: 'Image Frame Size / Width',
      defaultValue: 'balanced',
      admin: {
        components: {
          Field: '@/payload/components/PayloadImagePositionField#PayloadImageSizeField',
        },
      },
    },
    { name: 'isActive', type: 'checkbox', label: 'Active', defaultValue: false },
  ],
}

export const NewsArticles: CollectionConfig = {
  slug: 'news-articles',
  labels: { singular: 'News Article', plural: 'News Articles' },
  admin: { useAsTitle: 'title', group: 'Content' },
  access: {
    read: canReadPublishedOrStaff,
    create: isEditorOrAbove,
    update: isEditorOrAbove,
    delete: isSuperAdmin,
  },
  versions: { drafts: true },
  hooks: {
    ...revalidateCollection((doc) => ['/news', `/news/${doc.slug}`], 'news'),
    afterRead: [
      ({ doc, req }) => {
        if (!req?.user && doc && typeof doc.title === 'object' && doc.title !== null) {
          doc.title = doc.title.en || doc.title.ur || doc.slug || 'News Article'
        }
        return doc
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', label: 'Title (English)', required: true, localized: true },
    { name: 'slug', type: 'text', label: 'Slug', required: true, unique: true, index: true },
    { name: 'excerpt', type: 'textarea', label: 'Excerpt', localized: true },
    { name: 'content', type: 'richText', label: 'Full Article', localized: true },
    {
      name: 'heroImage',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Optional primary featured image (single image).' },
    },
    {
      name: 'images',
      type: 'array',
      label: 'Article / Project Images (Single or Multi-Photo Gallery)',
      admin: {
        description:
          'Upload 1 photo or multiple project/event pictures (e.g. Raazi 5 / Raazi 7 updates). Displayed uncropped in your chosen layout position.',
      },
      fields: [
        {
          name: 'image',
          type: 'upload',
          relationTo: 'media',
          required: true,
        },
        {
          name: 'caption',
          type: 'text',
          label: 'Caption (English)',
          localized: true,
        },
      ],
    },
    {
      name: 'imagePosition',
      type: 'text',
      label: 'Image Position on News Page & Article View',
      defaultValue: 'bottom',
      admin: {
        components: {
          Field: '@/payload/components/PayloadImagePositionField#PayloadImagePositionField',
        },
      },
    },
    {
      name: 'imageSize',
      type: 'text',
      label: 'Image Frame Size / Width',
      defaultValue: 'balanced',
      admin: {
        components: {
          Field: '@/payload/components/PayloadImagePositionField#PayloadImageSizeField',
        },
      },
    },
    { name: 'publishedAt', type: 'date', label: 'Published Date', required: true },
    { name: 'category', type: 'select', label: 'Category', options: [
      { label: 'Hospital News', value: 'hospital_news' },
      { label: 'Health Tips', value: 'health_tips' },
      { label: 'Community', value: 'community' },
      { label: 'Announcement', value: 'announcement' },
    ]},
    { name: 'isActive', type: 'checkbox', label: 'Published', defaultValue: false },
  ],
}

export const FAQs: CollectionConfig = {
  slug: 'faqs',
  labels: { singular: 'FAQ', plural: 'FAQs' },
  admin: { useAsTitle: 'question', group: 'Content' },
  access: {
    read: canReadPublishedOrStaff,
    create: isEditorOrAbove,
    update: isEditorOrAbove,
    delete: isSuperAdmin,
  },
  hooks: {
    afterRead: [
      ({ doc, req }) => {
        if (!req?.user && doc && typeof doc.question === 'object' && doc.question !== null) {
          doc.question = doc.question.en || doc.question.ur || 'FAQ'
        }
        return doc
      },
    ],
  },
  fields: [
    { name: 'question', type: 'text', label: 'Question (English)', required: true, localized: true },
    { name: 'answer', type: 'richText', label: 'Answer (English)', localized: true },
    { name: 'category', type: 'select', label: 'Category', options: [
      { label: 'General', value: 'general' },
      { label: 'Appointments', value: 'appointments' },
      { label: 'Payments', value: 'payments' },
      { label: 'Patient Guide', value: 'patient_guide' },
      { label: 'Emergency', value: 'emergency' },
      { label: 'Donations', value: 'donations' },
    ]},
    { name: 'sortOrder', type: 'number', label: 'Sort Order', defaultValue: 100 },
    { name: 'isActive', type: 'checkbox', label: 'Active', defaultValue: true },
  ],
}

export const Notices: CollectionConfig = {
  slug: 'notices',
  labels: { singular: 'Notice', plural: 'Notices' },
  admin: { useAsTitle: 'title', group: 'Content' },
  access: {
    read: canReadPublishedOrStaff,
    create: isEditorOrAbove,
    update: isEditorOrAbove,
    delete: isSuperAdmin,
  },
  hooks: {
    afterRead: [
      ({ doc, req }) => {
        if (!req?.user && doc && typeof doc.title === 'object' && doc.title !== null) {
          doc.title = doc.title.en || doc.title.ur || 'Notice'
        }
        return doc
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', label: 'Title (English)', required: true, localized: true },
    { name: 'body', type: 'textarea', label: 'Body', localized: true },
    { name: 'type', type: 'select', label: 'Type', options: [
      { label: 'Info', value: 'info' },
      { label: 'Warning', value: 'warning' },
      { label: 'Emergency', value: 'emergency' },
    ]},
    { name: 'showOnHomepage', type: 'checkbox', label: 'Show on homepage', defaultValue: false },
    { name: 'expiresAt', type: 'date', label: 'Expires At' },
    { name: 'isActive', type: 'checkbox', label: 'Active', defaultValue: true },
  ],
}

export const LegalDocuments: CollectionConfig = {
  slug: 'legal-documents',
  labels: { singular: 'Legal Document', plural: 'Legal Documents' },
  admin: { useAsTitle: 'title', group: 'Content', description: 'Legal pages. MUST be reviewed and approved by hospital management and legal counsel before activation.' },
  access: {
    // Public: only documents that are legally approved AND active
    read: ({ req }) => {
      if (req.user) return true
      return {
        legalApproved: { equals: true },
        isActive: { equals: true },
      }
    },
    create: isContentAdminOrAbove,
    update: isContentAdminOrAbove,
    delete: isSuperAdmin,
  },
  versions: { drafts: true },
  hooks: {
    afterRead: [
      ({ doc, req }) => {
        if (!req?.user && doc && typeof doc.title === 'object' && doc.title !== null) {
          doc.title = doc.title.en || doc.title.ur || doc.slug || 'Legal Document'
        }
        return doc
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', label: 'Title (English)', required: true, localized: true },
    { name: 'slug', type: 'text', label: 'Slug', required: true, unique: true },
    { name: 'documentType', type: 'select', label: 'Document Type', options: [
      { label: 'Privacy Policy', value: 'privacy' },
      { label: 'Terms of Use', value: 'terms' },
      { label: 'Medical Disclaimer', value: 'disclaimer' },
      { label: 'Patient Rights', value: 'patient_rights' },
      { label: 'Accessibility Statement', value: 'accessibility' },
      { label: 'Complaints Policy', value: 'complaints' },
      { label: 'Cookie Policy', value: 'cookies' },
      { label: 'Donation Terms', value: 'donation_terms' },
    ]},
    { name: 'content', type: 'richText', label: 'Document Content', localized: true },
    { name: 'lastReviewedAt', type: 'date', label: 'Last Reviewed' },
    { name: 'reviewedBy', type: 'text', label: 'Reviewed By (name/role)' },
    { name: 'legalApproved', type: 'checkbox', label: 'Legally approved for publication', defaultValue: false },
    { name: 'isActive', type: 'checkbox', label: 'Active / Publicly Visible', defaultValue: false },
  ],
}

export const DonationCampaigns: CollectionConfig = {
  slug: 'donation-campaigns',
  labels: { singular: 'Donation Campaign', plural: 'Donation Campaigns' },
  admin: { useAsTitle: 'title', group: 'Content', description: 'Donation campaigns. Must be authorized by Alkhidmat Foundation before activation.' },
  access: {
    read: canReadPublishedOrStaff,
    create: isContentAdminOrAbove,
    update: isContentAdminOrAbove,
    delete: isSuperAdmin,
  },
  hooks: {
    afterRead: [
      ({ doc, req }) => {
        if (!req?.user && doc && typeof doc.title === 'object' && doc.title !== null) {
          doc.title = doc.title.en || doc.title.ur || 'Donation Campaign'
        }
        return doc
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', label: 'Campaign Title (English)', required: true, localized: true },
    { name: 'description', type: 'richText', label: 'Description', localized: true },
    { name: 'causeType', type: 'select', label: 'Cause Type', options: [
      { label: 'General Fund', value: 'general' },
      { label: 'Zakat', value: 'zakat' },
      { label: 'Specific Project', value: 'project' },
    ]},
    { name: 'alkhidmatCampaignUrl', type: 'text', label: 'Official Alkhidmat Campaign URL', admin: { description: 'The URL on alkhidmat.org or fundraise.alkhidmat.org that this campaign links to. DO NOT create an independent payment flow without authorization.' } },
    { name: 'alkhidmatAuthorized', type: 'checkbox', label: 'Authorized by Alkhidmat Foundation', defaultValue: false },
    { name: 'zakatEligible', type: 'checkbox', label: 'Zakat eligible', defaultValue: false },
    { name: 'isActive', type: 'checkbox', label: 'Active', defaultValue: false },
  ],
}


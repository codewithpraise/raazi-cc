try {
  process.loadEnvFile?.('.env.local')
} catch {}
try {
  process.loadEnvFile?.('.env')
} catch {}

import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { seoPlugin } from '@payloadcms/plugin-seo'
import { searchPlugin } from '@payloadcms/plugin-search'
import { s3Storage } from '@payloadcms/storage-s3'
import sharp from 'sharp'
import path from 'path'
import { fileURLToPath } from 'url'

// Collections
import { Facilities } from './collections/Facilities'
import { Buildings } from './collections/Buildings'
import { Floors } from './collections/Floors'
import { Rooms } from './collections/Rooms'
import { Departments } from './collections/Departments'
import { Specialties } from './collections/Specialties'
import { Doctors } from './collections/Doctors'
import { Services } from './collections/Services'
import { ContactPoints } from './collections/ContactPoints'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { NewsArticles } from './collections/NewsArticles'
import { FAQs } from './collections/FAQs'
import { Notices } from './collections/Notices'
import { LegalDocuments } from './collections/LegalDocuments'
import { DonationCampaigns } from './collections/DonationCampaigns'
import { SearchAliases } from './collections/SearchAliases'
import { AuditEvents } from './collections/AuditEvents'
import { AdminUsers } from './collections/AdminUsers'
import { ImpactReports, Careers, Homepage } from './collections/Editorial'

// Globals
import { SiteSettings } from './globals/SiteSettings'
import { Navigation } from './globals/Navigation'
import { EmergencyBanner } from './globals/EmergencyBanner'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  sharp,
  admin: {
    user: AdminUsers.slug,
    theme: 'light',
    meta: {
      titleSuffix: '— Raazi CMS',
    },
    components: {
      graphics: {
        Logo: '@/payload/components/Logo',
        Icon: '@/payload/components/Icon',
      },
      beforeDashboard: [
        '@/payload/components/AdminDashboardTabs',
        '@/payload/components/WebsiteContentStudioDashboardCard',
        '@/payload/components/DoctorScheduleManagerDashboardCard',
      ],
      beforeNavLinks: [
        '@/payload/components/WebsiteContentStudioNavLink',
        '@/payload/components/DoctorScheduleManagerNavLink',
      ],
    },
  },

  collections: [
    AdminUsers,
    Media,
    Facilities,
    Buildings,
    Floors,
    Rooms,
    Departments,
    Specialties,
    Doctors,
    Services,
    ContactPoints,
    Pages,
    NewsArticles,
    FAQs,
    Notices,
    LegalDocuments,
    DonationCampaigns,
    SearchAliases,
    AuditEvents,
    ImpactReports,
    Careers,
  ],

  globals: [
    SiteSettings,
    Navigation,
    EmergencyBanner,
    Homepage,
  ],

  editor: lexicalEditor({}),

  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI ?? '',
      ssl:
        process.env.DATABASE_URI?.includes('neon.tech') ||
        process.env.DATABASE_URI?.includes('sslmode=require')
          ? { rejectUnauthorized: false }
          : undefined,
    },
    migrationDir: path.resolve(dirname, '../migrations'),
    push: false,
  }),

  ...(process.env.SMTP_HOST
    ? {
        email: nodemailerAdapter({
          defaultFromAddress: process.env.EMAIL_FROM ?? 'noreply@alkhidmatraazi.com',
          defaultFromName: 'Raazi Hospital',
          transportOptions: {
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT ?? 587),
            auth: {
              user: process.env.SMTP_USER,
              pass: process.env.SMTP_PASS,
            },
          },
        }),
      }
    : {}),

  plugins: [
    seoPlugin({
      collections: ['doctors', 'departments', 'services', 'facilities', 'news-articles', 'pages', 'careers'],
      uploadsCollection: 'media',
      tabbedUI: true,
      generateTitle: ({ doc }) => {
        return `${(doc as { title?: string })?.title ?? ''} | Raazi Hospital Rawalpindi`
      },
      generateDescription: ({ doc }) => {
        return (doc as { excerpt?: string })?.excerpt ?? ''
      },
    }),

    searchPlugin({
      collections: ['doctors', 'departments', 'services', 'facilities', 'news-articles', 'pages', 'careers'],
      defaultPriorities: {
        doctors: 20,
        departments: 15,
        services: 15,
        facilities: 10,
        careers: 8,
        pages: 5,
        'news-articles': 5,
      },
      searchOverrides: {
        defaultSort: '-priority',
        admin: {
          defaultColumns: ['title', 'priority', 'doc'],
          useAsTitle: 'title',
        },
      },
      beforeSync: ({ collectionSlug, originalDoc, searchDoc }) => {
        let title = 'Untitled'
        const doc = originalDoc as any

        if (collectionSlug === 'doctors') {
          const nameVal = typeof doc?.name === 'object' 
            ? doc.name?.en || doc.name?.ur || '' 
            : String(doc?.name || '')
          const prefix = typeof doc?.title === 'string' && doc.title.trim() !== 'Untitled' 
            ? doc.title.trim() 
            : 'Dr.'

          if (nameVal) {
            title = nameVal.startsWith('Dr') || nameVal.startsWith('Prof') 
              ? nameVal.trim() 
              : `${prefix} ${nameVal}`.trim()
          } else {
            title = `${prefix} Consultant #${doc?.id || searchDoc?.id || ''}`
          }
        } else if (doc?.name) {
          title = typeof doc.name === 'object' ? doc.name.en || doc.name.ur || 'Untitled' : String(doc.name)
        } else if (doc?.title) {
          title = typeof doc.title === 'object' ? doc.title.en || doc.title.ur || 'Untitled' : String(doc.title)
        } else if (searchDoc?.title) {
          title = String(searchDoc.title)
        }

        return {
          ...searchDoc,
          title,
        }
      },
    }),

    ...(process.env.S3_BUCKET
      ? [
          s3Storage({
            collections: {
              media: {
                prefix: 'media',
                disableLocalStorage: true,
                generateFileURL: ({ filename: f }) => {
                  const base = (process.env.CLOUDFLARE_R2_PUBLIC_URL ?? '').replace(/\/$/, '')
                  return `${base}/media/${f}`
                },
              },
            },
            bucket: process.env.S3_BUCKET ?? '',
            config: {
              credentials: {
                accessKeyId:
                  process.env.S3_ACCESS_KEY ?? process.env.S3_ACCESS_KEY_ID ?? '',
                secretAccessKey:
                  process.env.S3_SECRET_KEY ?? process.env.S3_SECRET_ACCESS_KEY ?? '',
              },
              region: process.env.S3_REGION ?? 'auto',
              endpoint: process.env.S3_ENDPOINT,
            },
          }),
        ]
      : []),
  ],

  secret:
    process.env.PAYLOAD_SECRET ||
    (process.env.SKIP_DB_DURING_BUILD === 'true' ? 'build-only-placeholder' : ''),

  typescript: {
    outputFile: path.resolve(dirname, '../types/payload-types.ts'),
  },

  upload: {
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB
    },
  },

  localization: {
    locales: [
      { label: 'English', code: 'en' },
      { label: 'اردو', code: 'ur', rtl: true },
    ],
    defaultLocale: 'en',
    fallback: true,
  },

  cors: [
    process.env.NEXT_PUBLIC_SERVER_URL ?? 'http://localhost:3000',
    'https://alkhidmatraazi.com',
    'https://www.alkhidmatraazi.com',
  ],

  csrf: [
    process.env.NEXT_PUBLIC_SERVER_URL ?? 'http://localhost:3000',
    'https://alkhidmatraazi.com',
    'https://www.alkhidmatraazi.com',
  ],

  cookiePrefix: 'raazi',
})

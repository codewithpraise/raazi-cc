const fs = require('fs')
const path = require('path')

const targetPath = path.join(__dirname, '..', 'src', 'components', 'admin', 'WebsiteContentStudio.tsx')
let code = fs.readFileSync(targetPath, 'utf8')

console.log('Original length:', code.length)

// 1. Update dynamic-sections import to include DEFAULT_ABOUT_SECTIONS
if (!code.includes('DEFAULT_ABOUT_SECTIONS')) {
  code = code.replace(
    "import { DEFAULT_CAREER_SECTIONS, DEFAULT_NEWS_SECTIONS, type DynamicCmsSection } from '@/lib/cms/dynamic-sections'",
    "import { DEFAULT_CAREER_SECTIONS, DEFAULT_NEWS_SECTIONS, DEFAULT_ABOUT_SECTIONS, type DynamicCmsSection } from '@/lib/cms/dynamic-sections'"
  )
  console.log('1. Added DEFAULT_ABOUT_SECTIONS import')
}

// 2. Expand StudioTab
const oldStudioTab = `export type StudioTab =
  | 'home'
  | 'doctors'
  | 'departments'
  | 'services'
  | 'emergency'
  | 'facilities'
  | 'external_links'
  | 'settings'
  | 'pages'
  | 'careers'
  | 'news'
  | 'footer'
  | 'management'`

const newStudioTab = `export type StudioTab =
  | 'home'
  | 'doctors'
  | 'departments'
  | 'services'
  | 'emergency'
  | 'facilities'
  | 'external_links'
  | 'settings'
  | 'pages'
  | 'careers'
  | 'news'
  | 'footer'
  | 'management'
  | 'about'
  | 'contact'
  | 'donate'
  | 'patient_guide'
  | 'impact'
  | 'licenses'
  | 'locations'
  | 'eservices'
  | 'timings'
  | 'appointments'
  | 'portal'
  | 'gallery'
  | 'legal'`

if (code.includes(oldStudioTab)) {
  code = code.replace(oldStudioTab, newStudioTab)
  console.log('2. Expanded StudioTab')
}

// 2b. Expand initialTabParam check
const oldTabCheck = `['home', 'doctors', 'departments', 'services', 'emergency', 'facilities', 'external_links', 'settings', 'pages'].includes(initialTabParam)`
const newTabCheck = `['home', 'doctors', 'departments', 'services', 'emergency', 'facilities', 'external_links', 'settings', 'pages', 'careers', 'news', 'footer', 'management', 'about', 'contact', 'donate', 'patient_guide', 'impact', 'licenses', 'locations', 'eservices', 'timings', 'appointments', 'portal', 'gallery', 'legal'].includes(initialTabParam)`
if (code.includes(oldTabCheck)) {
  code = code.replace(oldTabCheck, newTabCheck)
  console.log('2b. Updated initialTabParam check')
}

// Write the file back to verify step 1
fs.writeFileSync(targetPath, code, 'utf8')
console.log('First pass written successfully')


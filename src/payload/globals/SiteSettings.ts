import type { GlobalConfig } from 'payload'
import { revalidateGlobal } from '../hooks/revalidation'
import { isContentAdminOrAbove, isSuperAdmin } from '../access/roles'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site Settings',
  admin: { group: 'Settings' },
  access: {
    read: () => true,
    update: isContentAdminOrAbove,
  },
  hooks: revalidateGlobal(['/'], 'site-settings'),
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Identity',
          fields: [
            { name: 'siteName', type: 'text', label: 'Site Name', defaultValue: 'Raazi Hospital' },
            { name: 'siteNameUrdu', type: 'text', label: 'Site Name (اردو)', defaultValue: 'راضی ہسپتال' },
            { name: 'tagline', type: 'text', label: 'Tagline (English)', defaultValue: 'Your Health. Our Purpose.' },
            { name: 'taglineUrdu', type: 'text', label: 'Tagline (اردو)', defaultValue: 'آپ کی صحت۔ ہمارا مقصد۔' },
            { name: 'logo', type: 'upload', relationTo: 'media', label: 'Official Logo' },
            { name: 'logoLight', type: 'upload', relationTo: 'media', label: 'Logo (Light variant)' },
            { name: 'favicon', type: 'upload', relationTo: 'media', label: 'Favicon' },
            { name: 'ogImage', type: 'upload', relationTo: 'media', label: 'Default OG Image' },
          ],
        },
        {
          label: 'Emergency',
          fields: [
            { name: 'emergencyNumber', type: 'text', label: 'Emergency Phone Number', defaultValue: '051 111 122 333' },
            { name: 'emergencyNumberDialable', type: 'text', label: 'Emergency Number (dialable format)', defaultValue: '051111122333', admin: { description: 'Used in tel: links. No spaces.' } },
            { name: 'emergencyBannerActive', type: 'checkbox', label: 'Show emergency banner', defaultValue: false },
            { name: 'emergencyBannerText', type: 'text', label: 'Emergency Banner Text', localized: true },
          ],
        },
        {
          label: 'Analytics',
          fields: [
            {
              name: 'analyticsNote',
              type: 'text',
              admin: {
                readOnly: true,
                description: 'Use privacy-first analytics only. Do NOT send raw medical search queries to third-party analytics. Configure analytics at infrastructure level, not here.',
              },
            },
            { name: 'siteVerificationGoogle', type: 'text', label: 'Google Search Console Verification' },
          ],
        },
        {
          label: 'Theme & Appearance',
          fields: [
            {
              name: 'themeMode',
              type: 'select',
              label: 'Default Theme Mode',
              defaultValue: 'light',
              options: [
                { label: 'Light Theme (Crisp Clinical White — Recommended)', value: 'light' },
                { label: 'System Default (Follow visitor device preference)', value: 'system' },
                { label: 'Dark Theme (Obsidian Charcoal)', value: 'dark' },
              ],
              admin: {
                description: 'The initial appearance loaded for first-time visitors (defaults to light mode across all devices).',
              },
            },
            {
              name: 'themeModePolicy',
              type: 'select',
              label: 'Theme Toggle Policy',
              defaultValue: 'allow_toggle',
              options: [
                { label: 'Allow Patient Toggle (Show Light/Dark toggle in navigation)', value: 'allow_toggle' },
                { label: 'Force Light Mode (Lock site to light mode for all visitors)', value: 'force_light' },
                { label: 'Force Dark Mode (Lock site to obsidian dark mode for all visitors)', value: 'force_dark' },
              ],
              admin: {
                description: 'Controls whether visitors can override the theme using the header/drawer toggle button.',
              },
            },
            {
              name: 'primaryColorPreset',
              type: 'select',
              label: 'Brand Primary Accent Palette',
              defaultValue: 'clinical_blue',
              options: [
                { label: 'Raazi Clinical Blue (#0B4F9E) — Official Hospital Standard', value: 'clinical_blue' },
                { label: 'Alkhidmat Emerald Green (#047857) — Healing & Welfare Identity', value: 'emerald_green' },
                { label: 'Dignity Royal Navy (#1E3A8A) — High-Contrast Deep Navy', value: 'royal_navy' },
                { label: 'Teal Modern Care (#0D9488) — Contemporary Healthcare', value: 'teal_care' },
                { label: 'Custom Brand Accent (Specify Hex below)', value: 'custom' },
              ],
              admin: {
                description: 'Select the primary brand identity color for navigation, buttons, and active indicators.',
              },
            },
            {
              name: 'customPrimaryColor',
              type: 'text',
              label: 'Custom Primary Accent Hex Code',
              admin: {
                condition: (data, siblingData) => siblingData?.primaryColorPreset === 'custom',
                description: 'Valid 6-digit hex code e.g. #0B4F9E or #0061AF.',
              },
            },
            {
              name: 'emergencyColor',
              type: 'text',
              label: 'Emergency Alert & Critical Red Color',
              defaultValue: '#C8102E',
              admin: {
                description: 'Hex color used for urgent triage, emergency buttons, and live red alerts (Default: #C8102E).',
              },
            },
            {
              name: 'borderRadiusStyle',
              type: 'select',
              label: 'Interface Corner Radius Style',
              defaultValue: 'rounded_modern',
              options: [
                { label: 'Modern Curved (1rem / 16px soft clinical cards)', value: 'rounded_modern' },
                { label: 'Clinical Minimal (0.5rem / 8px crisp minimal cards)', value: 'rounded_minimal' },
                { label: 'Pill Soft (1.5rem / 24px ultra-rounded cards)', value: 'rounded_pill' },
              ],
              admin: {
                description: 'Controls visual curvature across cards, buttons, and modal dialogs.',
              },
            },
          ],
        },
        {
          label: 'SEO Defaults',
          fields: [
            { name: 'metaDescription', type: 'textarea', label: 'Default Meta Description', localized: true },
            { name: 'robotsIndex', type: 'checkbox', label: 'Allow search engine indexing', defaultValue: true },
          ],
        },
      ],
    },
  ],
}

export const Navigation: GlobalConfig = {
  slug: 'navigation',
  label: 'Navigation',
  admin: { group: 'Settings' },
  access: {
    read: () => true,
    update: isContentAdminOrAbove,
  },
  hooks: revalidateGlobal(['/'], 'navigation'),
  fields: [
    {
      name: 'mainNav',
      type: 'array',
      label: 'Main Navigation Items',
      fields: [
        { name: 'label', type: 'text', label: 'Label (English)', required: true },
        { name: 'labelUrdu', type: 'text', label: 'Label (اردو)' },
        { name: 'href', type: 'text', label: 'URL', required: true },
        { name: 'isExternal', type: 'checkbox', label: 'External link', defaultValue: false },
      ],
    },
  ],
}

export const EmergencyBanner: GlobalConfig = {
  slug: 'emergency-banner',
  label: 'Emergency Banner',
  admin: { group: 'Settings' },
  access: {
    read: () => true,
    update: isContentAdminOrAbove,
  },
  hooks: revalidateGlobal(['/'], 'emergency-banner'),
  fields: [
    { name: 'isActive', type: 'checkbox', label: 'Show Banner', defaultValue: false },
    { name: 'message', type: 'text', label: 'Message (English)', localized: true },
    { name: 'type', type: 'select', label: 'Type', options: [
      { label: 'Info', value: 'info' },
      { label: 'Warning', value: 'warning' },
      { label: 'Emergency', value: 'emergency' },
    ], defaultValue: 'info' },
    { name: 'link', type: 'text', label: 'Optional Link URL' },
    { name: 'linkText', type: 'text', label: 'Link Text', localized: true },
  ],
}

import re
import os

filepath = os.path.join(os.path.dirname(__file__), '..', 'src', 'components', 'admin', 'WebsiteContentStudio.tsx')
with open(filepath, 'r', encoding='utf-8') as f:
    code = f.read()

print(f"Read file, length: {len(code)}")

# 1. Update dynamic-sections import to include DEFAULT_ABOUT_SECTIONS
if 'DEFAULT_ABOUT_SECTIONS' not in code:
    code = code.replace(
        "import { DEFAULT_CAREER_SECTIONS, DEFAULT_NEWS_SECTIONS, type DynamicCmsSection } from '@/lib/cms/dynamic-sections'",
        "import { DEFAULT_CAREER_SECTIONS, DEFAULT_NEWS_SECTIONS, DEFAULT_ABOUT_SECTIONS, type DynamicCmsSection } from '@/lib/cms/dynamic-sections'"
    )
    print("1. Added DEFAULT_ABOUT_SECTIONS import")

# 2. Expand StudioTab
old_studio_tab = """export type StudioTab =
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
  | 'management'"""

new_studio_tab = """export type StudioTab =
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
  | 'legal'"""

if old_studio_tab in code:
    code = code.replace(old_studio_tab, new_studio_tab)
    print("2. Expanded StudioTab")

old_tab_check = "['home', 'doctors', 'departments', 'services', 'emergency', 'facilities', 'external_links', 'settings', 'pages'].includes(initialTabParam)"
new_tab_check = "['home', 'doctors', 'departments', 'services', 'emergency', 'facilities', 'external_links', 'settings', 'pages', 'careers', 'news', 'footer', 'management', 'about', 'contact', 'donate', 'patient_guide', 'impact', 'licenses', 'locations', 'eservices', 'timings', 'appointments', 'portal', 'gallery', 'legal'].includes(initialTabParam)"
if old_tab_check in code:
    code = code.replace(old_tab_check, new_tab_check)
    print("2b. Updated initialTabParam check")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(code)

print("Step 1 & 2 applied successfully.")


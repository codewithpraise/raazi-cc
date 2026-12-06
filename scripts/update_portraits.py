import os, re

portrait_files = os.listdir('public/media/doctors/portraits')
portrait_map = {}
for f in portrait_files:
    if f.endswith('.webp') and 'consultant-avatar' not in f:
        portrait_map[f.lower()] = f

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    text = f.read()

# Known direct matches
direct_links = {
    'doc-riaz-anwar-bashir': '/media/doctors/portraits/dr-riaz-anwar-bashir.webp',
    'doc-dr-hassaan-zia': '/media/doctors/portraits/dr-hassan-zia.webp',
    'doc-dr-madiha-maryum-azam': '/media/doctors/portraits/dr-madiha-maryam.webp',
    'doc-muhammad-saifullah-qureshi': '/media/doctors/portraits/asst-prof-dr-m-saif-ullah.webp'
}

count_updated = 0
for did, new_path in direct_links.items():
    # Find doctor block and replace portraitUrl
    pattern = rf'("id":\s*"{did}"[\s\S]*?"portraitUrl":\s*")[^"]+(")'
    if re.search(pattern, text):
        text = re.sub(pattern, rf'\g<1>{new_path}\g<2>', text, count=1)
        count_updated += 1
        print(f"Updated {did} -> {new_path}")

with open('src/lib/data/doctors.ts', 'w', encoding='utf-8') as f:
    f.write(text)

print(f"Updated {count_updated} doctors in doctors.ts")

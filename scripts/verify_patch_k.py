import json
import re

# 1. Inspect doctors.ts
with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    docs_code = f.read()

with open('src/lib/data/doctor-card-map.ts', 'r', encoding='utf-8') as f:
    map_code = f.read()

mapped_slugs = dict(re.findall(r'"([^"]+)":\s*"([^"]+)"', map_code))

pattern = r'\{\s*"id":\s*"([^"]+)"[\s\S]*?"slug":\s*"([^"]+)"[\s\S]*?"displayNameEn":\s*"([^"]+)"[\s\S]*?"displaySpecialtyEn":\s*"([^"]+)"[\s\S]*?"imageUrl":\s*"([^"]+)"[\s\S]*?"isHOD":\s*(true|false)'
matches = re.findall(pattern, docs_code)

print("="*60)
print(f"TOTAL PUBLIC DOCTORS: {len(matches)}")

with_photo = []
without_photo = []

for did, slug, name, spec, img, is_hod in matches:
    has_card = slug in mapped_slugs
    has_portrait = ('consultant-avatar' not in img and 'default-avatar' not in img)
    if has_card or has_portrait:
        with_photo.append((did, slug, name, spec, is_hod == 'true'))
    else:
        without_photo.append((did, slug, name, spec, is_hod == 'true'))

print(f"WITH PHOTO: {len(with_photo)}")
print(f"WITHOUT PHOTO: {len(without_photo)}")

# 2. Check 6 confirmed HODs
hods = [d for d in with_photo if d[4]]
print(f"\nHODs with photo: {len(hods)}")
for h in hods:
    print(f"  HOD: {h[2]} ({h[3]})")

# 3. Check Homepage 8 Selection
# Selection rule per K.1: Prefer HODs first, then fill from remaining photographed consultants alphabetically
non_hods_sorted = sorted([d for d in with_photo if not d[4]], key=lambda x: x[2])
homepage_8 = (hods + non_hods_sorted)[:8]

print(f"\nHOMEPAGE 8 CARDS (Exactly 8, Photos Only):")
for idx, d in enumerate(homepage_8):
    print(f"  {idx+1}. {d[2]} | {d[3]} | HOD: {d[4]}")

# 4. Check Dr Rukhsana Afridi
rukhsana = [d for d in without_photo if 'rukhsana' in d[1].lower()]
print(f"\nDr Rukhsana Afridi status:")
if rukhsana:
    print(f"  Found in Without Photo section: {rukhsana[0]}")
else:
    print(f"  NOT found in without photo list!")

# 5. Check Dr Saqib Butt specialty
saqib = [d for d in with_photo if 'saqib butt' in d[2].lower()]
if saqib:
    print(f"  Dr Saqib Butt specialty on card: '{saqib[0][3]}'")

# 6. Check excluded medical officers
excluded = ['Yaqoob Koreja', 'Farhan', 'Afza', 'Asim', 'Azaz', 'Sulaman', 'Hafsa']
found_excluded = []
for did, slug, name, spec, img, is_hod in matches:
    for ex in excluded:
        if ex.lower() in name.lower() and 'dr asim hassan' not in name.lower() and 'haitham' not in name.lower():
            found_excluded.append(name)

print(f"\nExcluded medical officers check: {len(found_excluded)} found (should be 0)")
if found_excluded:
    print(f"  Warning: found {found_excluded}")
else:
    print("  ALL medical officers remain strictly excluded.")
print("="*60)

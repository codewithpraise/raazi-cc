import re, os

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    docs_code = f.read()

with open('src/lib/data/doctor-card-map.ts', 'r', encoding='utf-8') as f:
    map_code = f.read()

mapped_slugs = dict(re.findall(r'"([^"]+)":\s*"([^"]+)"', map_code))

pattern = r'\{\s*"id":\s*"([^"]+)"[\s\S]*?"slug":\s*"([^"]+)"[\s\S]*?"displayNameEn":\s*"([^"]+)"[\s\S]*?"displaySpecialtyEn":\s*"([^"]+)"[\s\S]*?"imageUrl":\s*"([^"]+)"[\s\S]*?"isHOD":\s*(true|false)'
matches = re.findall(pattern, docs_code)

results = []
for did, slug, name, spec, img, is_hod in matches:
    card_url = mapped_slugs.get(slug)
    has_custom_portrait = ('consultant-avatar' not in img and 'default-avatar' not in img)
    display_photo = img if has_custom_portrait else card_url
    results.append({
        'slug': slug,
        'name': name,
        'isHOD': is_hod == 'true',
        'has_photo': display_photo is not None,
        'display_photo': display_photo
    })

with_photo = [r for r in results if r['has_photo']]
without_photo = [r for r in results if not r['has_photo']]

print(f"Total: {len(results)}")
print(f"With photo: {len(with_photo)}")
print(f"Without photo: {len(without_photo)}")

hods = [r for r in with_photo if r['isHOD']]
non_hods = sorted([r for r in with_photo if not r['isHOD']], key=lambda x: x['name'])
homepage_8 = (hods + non_hods)[:8]

print("\nHomepage 8 doctors and their photo URLs:")
for idx, d in enumerate(homepage_8, 1):
    print(f"  {idx}. {d['name']} -> {d['display_photo']}")
    if 'avatar' in str(d['display_photo']):
        print(f"    ERROR: avatar found for {d['name']}!")

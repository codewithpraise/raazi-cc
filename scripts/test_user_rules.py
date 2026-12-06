import re

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    text = f.read()

with open('src/lib/data/doctor-card-map.ts', 'r', encoding='utf-8') as f:
    map_code = f.read()

mapped_slugs = dict(re.findall(r'"([^"]+)":\s*"([^"]+)"', map_code))

pattern = r'\{\s*"id":\s*"([^"]+)"[\s\S]*?"slug":\s*"([^"]+)"[\s\S]*?"displayNameEn":\s*"([^"]+)"[\s\S]*?"displaySpecialtyEn":\s*"([^"]+)"[\s\S]*?"imageUrl":\s*"([^"]+)"[\s\S]*?"portraitUrl":\s*"([^"]+)"[\s\S]*?"isHOD":\s*(true|false)'
matches = re.findall(pattern, text)

print(f"Total doctors in data: {len(matches)}")

def has_doctor_photo(slug, portrait_url, card_img=None):
    if card_img:
        return True
    if slug in mapped_slugs:
        return True
    if portrait_url and 'consultant-avatar' not in portrait_url and 'default-avatar' not in portrait_url:
        return True
    return False

with_photo = []
without_photo = []

for did, slug, name, spec, img, portrait, is_hod in matches:
    card_img = mapped_slugs.get(slug)
    has_photo = has_doctor_photo(slug, portrait, card_img)
    is_h = is_hod == 'true'
    
    # compute real photo url
    has_custom_portrait = ('consultant-avatar' not in portrait and 'default-avatar' not in portrait)
    real_photo = portrait if has_custom_portrait else (card_img or None)
    display_photo = real_photo if real_photo else '/media/doctors/portraits/consultant-avatar.webp'
    
    doc_info = {
        'id': did,
        'slug': slug,
        'name': name,
        'spec': spec,
        'isHOD': is_h,
        'hasPhoto': has_photo,
        'realPhoto': real_photo,
        'displayPhoto': display_photo
    }
    
    if has_photo:
        with_photo.append(doc_info)
    else:
        without_photo.append(doc_info)

print(f"Section 1 (With Photo): {len(with_photo)}")
print(f"Section 2 (Without Photo / Silhouette): {len(without_photo)}")

hods = [d for d in with_photo if d['isHOD']]
non_hods = sorted([d for d in with_photo if not d['isHOD']], key=lambda x: x['name'])
homepage_8 = (hods + non_hods)[:8]

print("\nHOMEPAGE 8 CARDS (Exactly 8, Photos Only):")
for idx, d in enumerate(homepage_8, 1):
    print(f"  {idx}. {d['name']} ({d['spec']}) -> {d['displayPhoto']} (HOD: {d['isHOD']})")
    assert 'avatar' not in d['displayPhoto'], f"Avatar found on homepage for {d['name']}!"

print("\nSAMPLE SECTION 2 CARDS (Using Silhouette):")
for idx, d in enumerate(without_photo[:5], 1):
    print(f"  {idx}. {d['name']} ({d['spec']}) -> {d['displayPhoto']}")
    assert d['displayPhoto'] == '/media/doctors/portraits/consultant-avatar.webp'

rukhsana = [d for d in without_photo if 'rukhsana' in d['slug']]
if rukhsana:
    print(f"\nDr Rukhsana Afridi: {rukhsana[0]['name']} -> {rukhsana[0]['displayPhoto']}")

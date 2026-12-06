import json
import re

with open('src/lib/data/doctor-card-map.ts', 'r', encoding='utf-8') as f:
    map_code = f.read()

# Extract all slug: cardUrl mappings
mapped_slugs = re.findall(r'"([^"]+)":\s*"([^"]+)"', map_code)
print(f'Total mappings in DOCTOR_CARD_MAP: {len(mapped_slugs)}')

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    docs_code = f.read()

# Extract all doctors: id, slug, displayNameEn, cardImageUrl, imageUrl
doc_matches = re.findall(r'\{\s*"id":\s*"([^"]+)"[\s\S]*?"slug":\s*"([^"]+)"[\s\S]*?"displayNameEn":\s*"([^"]+)"[\s\S]*?"imageUrl":\s*"([^"]+)"', docs_code)
print(f'Total doctors in code: {len(doc_matches)}')

card_map_dict = dict(mapped_slugs)

with_photo = []
without_photo = []

for did, slug, name, img_url in doc_matches:
    card_url = card_map_dict.get(slug)
    # Check if doctor has a card image OR an individual portrait (not avatar)
    has_card = card_url is not None
    has_portrait = ('consultant-avatar' not in img_url and 'default-avatar' not in img_url)
    
    # As per H.2: Photo source: /public/media/doctors/cards/ (existing 108 JPGs + any new assets)
    if has_card or has_portrait:
        with_photo.append((did, slug, name, card_url, img_url))
    else:
        without_photo.append((did, slug, name))

print(f'\nTotal public doctors: {len(doc_matches)}')
print(f'With photo: {len(with_photo)}')
print(f'Without photo: {len(without_photo)}')

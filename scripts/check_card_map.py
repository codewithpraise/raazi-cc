import re

with open('src/lib/data/doctor-card-map.ts', 'r', encoding='utf-8') as f:
    map_code = f.read()

mapped_slugs = dict(re.findall(r'"([^"]+)":\s*"([^"]+)"', map_code))

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    docs_code = f.read()

# Match each doctor's id, slug, displayNameEn, cardImageUrl, imageUrl
pattern = r'\{\s*"id":\s*"([^"]+)"[\s\S]*?"slug":\s*"([^"]+)"[\s\S]*?"displayNameEn":\s*"([^"]+)"[\s\S]*?"imageUrl":\s*"([^"]+)"'
doc_matches = re.findall(pattern, docs_code)

matched_cards = []
unmatched_cards = []

for did, slug, name, img in doc_matches:
    if slug in mapped_slugs:
        matched_cards.append((did, slug, name, mapped_slugs[slug]))
    else:
        unmatched_cards.append((did, slug, name))

print(f'Total doctors: {len(doc_matches)}')
print(f'Doctors WITH card in DOCTOR_CARD_MAP: {len(matched_cards)}')
print(f'Doctors WITHOUT card in DOCTOR_CARD_MAP: {len(unmatched_cards)}')

unused_keys = [k for k in mapped_slugs if k not in [d[1] for d in doc_matches]]
print(f'Unused keys in DOCTOR_CARD_MAP: {len(unused_keys)}')
for k in unused_keys:
    print('  Unused key:', k, '->', mapped_slugs[k])

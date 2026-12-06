import json
import re
import os

with open('src/lib/data/doctor-card-map.ts', 'r', encoding='utf-8') as f:
    map_code = f.read()

# Add all normalized slugs to map
mapped_slugs = dict(re.findall(r'"([^"]+)":\s*"([^"]+)"', map_code))

# Canonical alias mapping
alias_map = {
  "hassaan-zia": "/media/doctors/cards/dr-hassan-zia-card.jpg",
  "riaz-anwar-bashir": "/media/doctors/cards/dr-brig-riaz-bashir-card.jpg",
  "naveed-butt": "/media/doctors/cards/dr-h-o-d-dr-naveed-butt-card.jpg",
  "raffia-shahid": "/media/doctors/cards/dr-h-o-d-dr-raffia-shahid-card.jpg",
  "madiha-maryum-azam": "/media/doctors/cards/dr-madiha-maryum-card.jpg",
  "muhammad-saqib-butt": "/media/doctors/cards/dr-muhammad-saqib-butt-card.jpg",
  "mohammad-tariq-baqai": "/media/doctors/cards/prof-dr-m-tariq-baqai-card.jpg",
  "muhammad-iqbal": "/media/doctors/cards/dr-m-iqbal-card.jpg",
  "muhammad-shahbaz-bakht-kayani": "/media/doctors/cards/prof-dr-m-shahbaz-bakht-card.jpg",
  "mumtaz-hussain-shah": "/media/doctors/cards/prof-dr-mumtaz-hussain-card.jpg",
  "usman-zafar": "/media/doctors/cards/dr-usman-zafar-card.jpg",
  "muhammad-saifullah-qureshi": "/media/doctors/cards/asst-prof-dr-m-saif-ullah-card.jpg",
  "danyal-rashid": "/media/doctors/cards/brig-dr-danyal-rashid-card.jpg",
  "maryam-basharat": "/media/doctors/cards/dr-mariyam-basharat-card.jpg",
  "mirza-obaid-baig": "/media/doctors/cards/prof-dr-mirza-obaid-baig-pt-card.jpg",
  "owais-qayyum": "/media/doctors/cards/dr-owais-quyyum-card.jpg",
  "naveed-ahmad": "/media/doctors/cards/dr-naveed-ahmed-card.jpg",
  "abdul-manan-anaesthesiology": "/media/doctors/cards/dr-abdul-manan-card.jpg",
  "ramlah-ghaznzfor": "/media/doctors/cards/dr-ramlah-ghazanfor-card.jpg",
  "rehan-ullah-khan": "/media/doctors/cards/dr-rehan-ullah-card.jpg",
  "zarqa-riaz-rana": "/media/doctors/cards/dr-zarqa-riaz-card.jpg",
  "ruwaida-noor": "/media/doctors/cards/ms-ruwaida-noor-card.jpg",
  "abdul-mateen": "/media/doctors/cards/dr-abdul-mateen-card.jpg",
  "qurat-ul-ain-gynae": "/media/doctors/cards/dr-qurat-ul-ain-card.jpg",
  "lubna-meraj-chaudhary": "/media/doctors/cards/dr-lubna-meraj-card.jpg",
}

mapped_slugs.update(alias_map)

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    docs_code = f.read()

pattern = r'\{\s*"id":\s*"([^"]+)"[\s\S]*?"slug":\s*"([^"]+)"[\s\S]*?"displayNameEn":\s*"([^"]+)"[\s\S]*?"displaySpecialtyEn":\s*"([^"]+)"[\s\S]*?"imageUrl":\s*"([^"]+)"'
doc_matches = re.findall(pattern, docs_code)

with_photo = []
without_photo = []

for did, slug, name, spec, img in doc_matches:
    card_url = mapped_slugs.get(slug)
    has_custom_portrait = ('consultant-avatar' not in img and 'default-avatar' not in img)
    has_card = card_url is not None and os.path.exists(os.path.join('public', card_url.lstrip('/')))
    
    if has_card or has_custom_portrait:
        with_photo.append((did, slug, name, spec, card_url, img if has_custom_portrait else None))
    else:
        without_photo.append((did, slug, name, spec))

print(f'Total active doctors: {len(doc_matches)}')
print(f'With verified photo asset: {len(with_photo)}')
print(f'Without photo asset: {len(without_photo)}')

print('\nSample WITH photo (first 10):')
for d in with_photo[:10]:
    print(' ', d[2], '|', d[3], '| Card:', d[4], '| Portrait:', d[5])

print('\nSample WITHOUT photo (first 10):')
for d in without_photo[:10]:
    print(' ', d[2], '|', d[3])

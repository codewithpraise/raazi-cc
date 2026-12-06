import os, json, re

cards_dir = r'public/media/doctors/cards'
on_disk_cards = sorted([f for f in os.listdir(cards_dir) if f.endswith(('.jpg', '.png', '.webp'))])
print(f"Total card files on disk in {cards_dir}: {len(on_disk_cards)}")

with open('src/lib/data/doctor-card-map.ts', encoding='utf-8') as f:
    map_text = f.read()

# Extract all mappings from doctor-card-map.ts
card_map = {}
for line in map_text.splitlines():
    m = re.search(r'"([^"]+)":\s*"([^"]+)"', line)
    if m:
        card_map[m.group(1)] = m.group(2)

print(f"Total entries in DOCTOR_CARD_MAP: {len(card_map)}")

# Check which on-disk files are NOT in DOCTOR_CARD_MAP
mapped_files = set([os.path.basename(v) for v in card_map.values()])
unmapped_on_disk = [f for f in on_disk_cards if f not in mapped_files]
print(f"On-disk card files not mapped in DOCTOR_CARD_MAP: {len(unmapped_on_disk)}")
for f in unmapped_on_disk:
    print(f"  Unmapped file: {f}")

with open('src/lib/data/doctors.ts', encoding='utf-8') as f:
    doc_text = f.read()

start = text = doc_text
start = text.find('const RAW_DOCTORS: Doctor[] = [') + len('const RAW_DOCTORS: Doctor[] = ')
end = text.find('function buildDoctorEnrichment')
snippet = text[start:end].strip().rstrip(';')
doctors = json.loads(snippet)
print(f"\nTotal doctors in DOCTORS_DATA: {len(doctors)}")

doc_slugs = {d['slug']: d for d in doctors}
doc_ids = {d['id']: d for d in doctors}

# For every mapped slug, does it match a doctor in DOCTORS_DATA?
unmatched_slugs = [s for s in card_map if s not in doc_slugs]
print(f"Mapped slugs in DOCTOR_CARD_MAP not matching any doctor slug: {len(unmatched_slugs)}")
for s in unmatched_slugs:
    print(f"  Unmatched slug: {s} -> {card_map[s]}")

# For every doctor, what is their card image resolution?
# In DoctorCard.tsx:
# const cardGraphicUrl = doctor.cardImageUrl !== undefined ? doctor.cardImageUrl : (getDoctorCardImageUrl(doctor.slug) || null)
doctors_without_card = []
doctors_with_card = []
for d in doctors:
    card = d.get('cardImageUrl') if d.get('cardImageUrl') is not None else card_map.get(d['slug'])
    if card:
        doctors_with_card.append((d, card))
    else:
        doctors_without_card.append(d)

print(f"\nDoctors with resolved card image: {len(doctors_with_card)}")
print(f"Doctors without resolved card image: {len(doctors_without_card)}")

# For doctors without card image, can we find an on-disk card that matches their name or slug?
print("\nChecking if any unassigned doctor has a matching card on disk or in card_map:")
for d in doctors_without_card:
    slug = d['slug']
    name = d['displayNameEn']
    # Check potential matches in on_disk_cards
    matches = [c for c in on_disk_cards if slug in c or any(part in c for part in slug.split('-') if len(part) > 3)]
    if matches:
        print(f"  Potential match for {slug} ({name}): {matches}")

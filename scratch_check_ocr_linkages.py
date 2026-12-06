import json, re

with open('D:/raazi/doctors_cards_ocr.json', 'r', encoding='utf-8') as f:
    ocr_data = json.load(f)

with open('src/lib/data/doctor-card-map.ts', encoding='utf-8') as f:
    map_text = f.read()

card_map = {}
for line in map_text.splitlines():
    m = re.search(r'"([^"]+)":\s*"([^"]+)"', line)
    if m:
        card_map[m.group(1)] = m.group(2)

with open('src/lib/data/doctors.ts', encoding='utf-8') as f:
    text = f.read()

start = text.find('const RAW_DOCTORS: Doctor[] = [') + len('const RAW_DOCTORS: Doctor[] = ')
end = text.find('function buildDoctorEnrichment')
snippet = text[start:end].strip().rstrip(';')
doctors = json.loads(snippet)

doc_by_slug = {d['slug']: d for d in doctors}

print(f"Total cards in OCR data: {len(ocr_data)}")

unlinked_cards = []
linked_cards = []

for card_file, ocr_text in ocr_data.items():
    card_path = f"/media/doctors/cards/{card_file}"
    mapped_slugs = [s for s, p in card_map.items() if p == card_path]
    matching_docs = [d for d in doctors if d['slug'] in mapped_slugs or d.get('cardImageUrl') == card_path]
    
    if matching_docs:
        linked_cards.append((card_file, matching_docs))
    else:
        unlinked_cards.append((card_file, ocr_text))

print(f"Linked cards: {len(linked_cards)}")
print(f"Unlinked cards: {len(unlinked_cards)}")

for card_file, ocr_text in unlinked_cards:
    print(f"\nUnlinked card: {card_file}")
    print(f"  OCR snippet: {ocr_text[:160]}")

import os, json, re

cards_dir = r'public/media/doctors/cards'
on_disk_cards = sorted([f for f in os.listdir(cards_dir) if f.endswith(('.jpg', '.png', '.webp'))])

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

def resolve_card(d):
    if d.get('cardImageUrl') is not None:
        return d.get('cardImageUrl')
    return card_map.get(d.get('slug'))

resolved_slugs = {d['slug']: resolve_card(d) for d in doctors if resolve_card(d)}
unresolved_docs = [d for d in doctors if not resolve_card(d)]

print(f"Checking each of the 108 card files against all 159 doctors:")
print(f"Total on-disk card files: {len(on_disk_cards)}")

for c in on_disk_cards:
    c_path = f"/media/doctors/cards/{c}"
    # Who currently maps to this card?
    mapped_to = [s for s, path in card_map.items() if path == c_path]
    # Which doctor has this card resolved?
    docs_using = [d['slug'] for d in doctors if resolve_card(d) == c_path]
    print(f"File: {c}")
    print(f"  Mapped in DOCTOR_CARD_MAP to slugs: {mapped_to}")
    print(f"  Used by doctors in DOCTORS_DATA: {docs_using}")
    if not docs_using:
        print(f"  *** UNUSED ON SITE! ***")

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

resolved = []
unresolved = []

for d in doctors:
    c = resolve_card(d)
    if c:
        resolved.append((d, c))
    else:
        unresolved.append(d)

print(f"Total doctors in DOCTORS_DATA: {len(doctors)}")
print(f"Doctors with resolved card: {len(resolved)}")
print(f"Doctors without resolved card: {len(unresolved)}")

print("\n--- ALL UNRESOLVED DOCTORS ---")
for d in unresolved:
    slug = d.get('slug', '')
    name = d.get('displayNameEn', '')
    dept = d.get('departmentEn', '')
    spec = d.get('displaySpecialtyEn', '')
    print(f"ID: {d.get('id')}, Slug: {slug}, Name: {name}, Dept: {dept}, Spec: {spec}")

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

unresolved_docs = [d for d in doctors if not resolve_card(d)]
print(f"Unresolved doctors count: {len(unresolved_docs)}")

# Let's inspect each unresolved doctor against the 108 cards
for d in unresolved_docs:
    slug = d['slug']
    name = d['displayNameEn']
    name_clean = re.sub(r'^(Dr|Prof|Asst|Asso|Mr|Ms|Mrs)\.?\s*', '', name, flags=re.I).lower()
    name_tokens = set(re.findall(r'[a-z]+', name_clean))
    
    candidate_cards = []
    for c in on_disk_cards:
        c_clean = c.replace('.jpg', '').replace('.png', '').replace('-card', '').lower()
        c_tokens = set(re.findall(r'[a-z]+', c_clean))
        # Exclude common tokens
        c_tokens_sig = c_tokens - {'dr', 'prof', 'm', 'asst', 'asso', 'mr', 'ms', 'h', 'o', 'd'}
        name_tokens_sig = name_tokens - {'dr', 'prof', 'm', 'asst', 'asso', 'mr', 'ms', 'khan', 'butt', 'hussain', 'ahmed', 'ali'}
        
        # Check intersection
        if name_tokens_sig and (name_tokens_sig.issubset(c_tokens) or len(name_tokens_sig & c_tokens_sig) >= 2):
            candidate_cards.append(c)
            
    if candidate_cards:
        print(f"\nDoctor: {d['id']} | {slug} | {name} | Dept: {d['departmentEn']}")
        print(f"  Candidates: {candidate_cards}")

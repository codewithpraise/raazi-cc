import re

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    text = f.read()

cards = re.findall(r'"cardImageUrl":\s*"([^"]+)"', text)
print(f'Doctors with explicit non-null cardImageUrl in doctors.ts: {len(cards)}')
for c in cards[:10]:
    print(' -', c)

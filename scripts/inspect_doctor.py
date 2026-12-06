import json, re

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    text = f.read()

for term in ['Riaz', 'Hassaan', 'Madiha']:
    for m in re.finditer(rf'\{{[^{{}}]*?{term}[^{{}}]*?\}}', text, re.IGNORECASE):
        print("MATCH FOR", term)
        print(m.group(0)[:300])
        print("---")

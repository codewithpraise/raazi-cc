import json, re

with open('scripts/datasheet_1_1_extracted.json', encoding='utf-8') as f:
    raw_data = json.load(f)

def clean(s):
    return str(s or '').strip()

cons_rows = []
for r in raw_data['Cons. Sheet']:
    name = clean(r.get('Name'))
    if not name:
        continue
    cons_rows.append({
        'sr': clean(r.get('Sr.No')),
        'name': name,
        'spec': clean(r.get('SPECALITY')),
        'qual': clean(r.get('Qualification')),
        'days': clean(r.get('Days OPD')),
        'time': clean(r.get('OPD Timing')),
    })

print(f"Total valid doctors in Cons. Sheet: {len(cons_rows)}")
for i, d in enumerate(cons_rows):
    print(f"{i+1:3d}. [{d['sr']}] {d['name']} | Spec: {d['spec']} | Days: {d['days']} | Time: {d['time']}")


import json, re

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    text = f.read()

# find all doctors with 'paed' or 'ped' or 'prosthet' or 'orthot' or 'club'
doc_blocks = re.findall(r'\{\s*"id":\s*"([^"]+)"[\s\S]*?"displayName":\s*"([^"]+)"[\s\S]*?"displaySpecialty":\s*"([^"]+)"', text)
for did, name, spec in doc_blocks:
    if any(k in spec.lower() or k in name.lower() for k in ['paed', 'ped', 'orthot', 'prosthet', 'club', 'child']):
        print(f"{did} | {name} | {spec}")

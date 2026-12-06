with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    content = f.read()

import re
matches = re.findall(r'\"(?:displayName|name|id)\":\s*\"([^\"]*hidayat[^\"]*)\"', content, re.I)
print(f"Matches for hidayat in doctors.ts: {matches}")

sehar_matches = re.findall(r'\"(?:displayName|name|id)\":\s*\"([^\"]*sehar[^\"]*)\"', content, re.I)
print(f"Matches for sehar in doctors.ts: {sehar_matches}")

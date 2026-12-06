import re

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    text = f.read()

pattern = r'\{\s*"id":\s*"([^"]+)"[\s\S]*?"displayNameEn":\s*"([^"]+)"[\s\S]*?"portraitUrl":\s*"([^"]+)"'
matches = re.findall(pattern, text)

print(f"Total doctors parsed: {len(matches)}")
for did, name, portrait in matches:
    if any(k in name.lower() for k in ['riaz', 'saqib', 'raffia', 'hassaan', 'naveed', 'madiha', 'asif', 'saifullah']):
        print(f"ID: {did} | Name: {name} | Portrait: {portrait}")

import re

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    text = f.read()

pattern = r'\{\s*"id":\s*"([^"]+)"[\s\S]*?"displayNameEn":\s*"([^"]+)"[\s\S]*?"imageUrl":\s*"([^"]+)"[\s\S]*?"portraitUrl":\s*"([^"]+)"'
matches = re.findall(pattern, text)

print(f"Total matched: {len(matches)}")
avatars = [m for m in matches if 'avatar' in m[3]]
print(f"Doctors with avatar portrait: {len(avatars)}")
for did, name, img, portrait in avatars[:5]:
    print(f"  {name}: img={img}, portrait={portrait}")

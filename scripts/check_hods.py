import re

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    code = f.read()

# Pattern to extract doctor objects
pattern = r'\{\s*"id":\s*"([^"]+)"[\s\S]*?"slug":\s*"([^"]+)"[\s\S]*?"displayNameEn":\s*"([^"]+)"[\s\S]*?"displaySpecialtyEn":\s*"([^"]+)"[\s\S]*?"departmentSlug":\s*"([^"]+)"[\s\S]*?"isHOD":\s*(true|false)'
matches = re.findall(pattern, code)

print(f"Total doctor objects parsed: {len(matches)}")
hods = [m for m in matches if m[5] == 'true']
print(f"Total HODs: {len(hods)}")
for h in hods:
    print(f"ID: {h[0]} | Slug: {h[1]} | Name: {h[2]} | Specialty: {h[3]} | DeptSlug: {h[4]} | isHOD: {h[5]}")

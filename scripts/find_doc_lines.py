with open('raazi-platform/src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for slug in ['sadia-ahmed', 'shazia-tabassum', 'afia-ayub', 'waseem-sajjad']:
    for i, line in enumerate(lines):
        if f'"slug": "{slug}"' in line:
            print(f"{slug} is at line {i+1}")

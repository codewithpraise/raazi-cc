with open('raazi-platform/src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i in range(4420, 4520):
    if '"portraitUrl": "/media/doctors/portraits/female-demi.webp"' in lines[i]:
        lines[i] = lines[i].replace('female-demi.webp', 'dr-sadia-ahmed.webp')
        print("Updated line", i+1)

with open('raazi-platform/src/lib/data/doctors.ts', 'w', encoding='utf-8') as f:
    f.writelines(lines)


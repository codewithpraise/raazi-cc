with open('raazi-platform/src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i in range(4420, 4510):
    if '"hasImage": true' in lines[i]:
        lines[i] = lines[i].replace('"hasImage": true', '"hasImage": false')
        print("Updated hasImage at line", i+1)
    if '"imageUrl": "/media/doctors/portraits/dr-sadia-ahmed.webp"' in lines[i]:
        lines[i] = lines[i].replace('"/media/doctors/portraits/dr-sadia-ahmed.webp"', 'null')
        print("Updated imageUrl at line", i+1)
    if '"cardImageUrl": "/media/doctors/cards/dr-sadia-ahmed-card.jpg"' in lines[i]:
        lines[i] = lines[i].replace('"/media/doctors/cards/dr-sadia-ahmed-card.jpg"', 'null')
        print("Updated cardImageUrl at line", i+1)
    if '"portraitUrl": "/media/doctors/portraits/dr-sadia-ahmed.webp"' in lines[i]:
        lines[i] = lines[i].replace('"/media/doctors/portraits/dr-sadia-ahmed.webp"', 'null')
        print("Updated portraitUrl at line", i+1)

with open('raazi-platform/src/lib/data/doctors.ts', 'w', encoding='utf-8') as f:
    f.writelines(lines)

print("Done doctors.ts")


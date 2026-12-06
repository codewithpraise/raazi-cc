import json

with open('raazi-platform/src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. waseem-sajjad: replace "cardImageUrl": null with card url
# Locate by doc-waseem-sajjad
p1 = content.find('"id": "doc-waseem-sajjad"')
if p1 != -1:
    p1_card = content.find('"cardImageUrl": null', p1)
    if p1_card != -1 and p1_card < p1 + 1000:
        content = content[:p1_card] + '"cardImageUrl": "/media/doctors/cards/dr-waseem-sajjad-card.jpg"' + content[p1_card + len('"cardImageUrl": null'):]
        print("Updated waseem-sajjad")

# 2. sadia-ahmed: hasImage true, imageUrl & portraitUrl to dr-sadia-ahmed.webp
p2 = content.find('"id": "doc-sadia-ahmed"')
if p2 != -1:
    p2_img = content.find('"imageUrl": "/media/doctors/portraits/female-demi.webp"', p2)
    if p2_img != -1 and p2_img < p2 + 1000:
        content = content[:p2_img] + '"imageUrl": "/media/doctors/portraits/dr-sadia-ahmed.webp"' + content[p2_img + len('"imageUrl": "/media/doctors/portraits/female-demi.webp"'):]
    p2_has = content.find('"hasImage": false', p2)
    if p2_has != -1 and p2_has < p2 + 1000:
        content = content[:p2_has] + '"hasImage": true' + content[p2_has + len('"hasImage": false'):]
    p2_port = content.find('"portraitUrl": "/media/doctors/portraits/female-demi.webp"', p2)
    if p2_port != -1 and p2_port < p2 + 2500:
        content = content[:p2_port] + '"portraitUrl": "/media/doctors/portraits/dr-sadia-ahmed.webp"' + content[p2_port + len('"portraitUrl": "/media/doctors/portraits/female-demi.webp"'):]
    print("Updated sadia-ahmed")

# 3. afia-ayub: cardImageUrl
p3 = content.find('"id": "doc-afia-ayub"')
if p3 != -1:
    p3_card = content.find('"cardImageUrl": null', p3)
    if p3_card != -1 and p3_card < p3 + 1000:
        content = content[:p3_card] + '"cardImageUrl": "/media/doctors/cards/dr-afia-ayub-card.jpg"' + content[p3_card + len('"cardImageUrl": null'):]
        print("Updated afia-ayub")

# 4. shazia-tabassum: cardImageUrl
p4 = content.find('"id": "doc-shazia-tabassum"')
if p4 != -1:
    p4_card = content.find('"cardImageUrl": null', p4)
    if p4_card != -1 and p4_card < p4 + 1000:
        content = content[:p4_card] + '"cardImageUrl": "/media/doctors/cards/dr-shazia-tabassum-card.jpg"' + content[p4_card + len('"cardImageUrl": null'):]
        print("Updated shazia-tabassum")

with open('raazi-platform/src/lib/data/doctors.ts', 'w', encoding='utf-8') as f:
    f.write(content)

print("Done updating doctors.ts")


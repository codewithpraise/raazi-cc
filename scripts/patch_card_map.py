with open('raazi-platform/src/lib/data/doctor-card-map.ts', 'r', encoding='utf-8') as f:
    content = f.read()

target = '  "ms-amna-naeem": "/media/doctors/cards/ms-amna-naeem-card.jpg",'
replacement = '''  "ms-amna-naeem": "/media/doctors/cards/ms-amna-naeem-card.jpg",
  "afia-ayub": "/media/doctors/cards/dr-afia-ayub-card.jpg",
  "dr-afia-ayub": "/media/doctors/cards/dr-afia-ayub-card.jpg",
  "shazia-tabassum": "/media/doctors/cards/dr-shazia-tabassum-card.jpg",
  "dr-shazia-tabassum": "/media/doctors/cards/dr-shazia-tabassum-card.jpg",
  "waseem-sajjad": "/media/doctors/cards/dr-waseem-sajjad-card.jpg",
  "dr-waseem-sajjad": "/media/doctors/cards/dr-waseem-sajjad-card.jpg",'''

if target in content:
    new_content = content.replace(target, replacement, 1)
    with open('raazi-platform/src/lib/data/doctor-card-map.ts', 'w', encoding='utf-8') as f:
        f.write(new_content)
    print("SUCCESS")
else:
    print("TARGET NOT FOUND")


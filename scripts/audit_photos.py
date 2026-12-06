import os
import json

with open('excel_cons_sheet.json', 'r', encoding='utf-8') as f:
    excel_docs = json.load(f)

# Also inspect src/lib/data/doctors.ts or run through DOCTORS_DATA
# Let's inspect public/media/doctors/cards/ and public/media/doctors/portraits/
cards = set(os.listdir('public/media/doctors/cards'))
portraits = set(os.listdir('public/media/doctors/portraits'))

print(f'Total card JPGs on disk: {len(cards)}')
print(f'Total portrait files on disk: {len(portraits)}')

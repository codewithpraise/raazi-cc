import openpyxl
import re

wb = openpyxl.load_workbook('d:/raazi/data_sheet_1_1.xlsx')
left_sheet = wb['Left ']

left_names = []
for row in range(2, left_sheet.max_row + 1):
    val = left_sheet.cell(row=row, column=2).value
    dept = left_sheet.cell(row=row, column=7).value
    if val:
        name_str = str(val).strip()
        clean = re.sub(r'^(Dr\.?|H\.?O\.?D\.?|Prof\.?|Asso\.?|Asst\.?|Col\.?)\s*', '', name_str, flags=re.IGNORECASE)
        clean = re.sub(r'\s+', ' ', clean).strip()
        left_names.append((row, name_str, str(dept).strip() if dept else '', clean))

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    doctors_code = f.read()

doc_blocks = re.findall(r'\{\s*\"id\":\s*\"([^\"]+)\"[\s\S]*?\"cleanName\":\s*\"([^\"]+)\"[\s\S]*?\"department\":\s*\"([^\"]+)\"', doctors_code)
print(f'Total doctors in code: {len(doc_blocks)}')

matches = []
for r, original, dept, clean in left_names:
    for doc_id, doc_clean, doc_dept in doc_blocks:
        c1 = clean.lower()
        c2 = doc_clean.lower()
        if c1 == c2:
            matches.append((r, original, dept, doc_id, doc_clean, doc_dept, 'EXACT'))
        elif len(c1) > 6 and (c1 in c2 or c2 in c1):
            matches.append((r, original, dept, doc_id, doc_clean, doc_dept, 'SIMILAR'))

print(f'\nMatches between Left tab and doctors.ts ({len(matches)} found):')
for m in matches:
    print(m)

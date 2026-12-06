import openpyxl
import re
import json

wb = openpyxl.load_workbook('d:/raazi/data_sheet_1_1.xlsx')
sheet = wb['Cons. Sheet']

excel_doctors = []
for r in range(2, sheet.max_row + 1):
    sr = sheet.cell(r, 1).value
    name = sheet.cell(r, 2).value
    spec = sheet.cell(r, 3).value
    qual = sheet.cell(r, 4).value
    pmdc = sheet.cell(r, 5).value
    days = sheet.cell(r, 7).value
    timings = sheet.cell(r, 8).value
    if name and str(name).strip():
        excel_doctors.append({
            'row': r,
            'name': str(name).strip(),
            'spec': str(spec).strip() if spec else '',
            'qual': str(qual).strip() if qual else '',
            'pmdc': str(pmdc).strip() if pmdc else '',
            'days': str(days).strip() if days else '',
            'timings': str(timings).strip() if timings else ''
        })

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    code = f.read()

# Extract all doctor objects from RAW_DOCTORS in code
# Parse each doctor's id, cleanName, displayName, specialty, qualifications, days, timings
pattern = r'\{\s*\"id\":\s*\"([^\"]+)\"[\s\S]*?\"cleanName\":\s*\"([^\"]+)\"[\s\S]*?\"displaySpecialty\":\s*\"([^\"]+)\"[\s\S]*?\"displayQualification\":\s*\"([^\"]+)\"[\s\S]*?\"displayDays\":\s*\"([^\"]+)\"[\s\S]*?\"displayTimings\":\s*\"([^\"]+)\"'
matches = re.findall(pattern, code)

print(f'Total Excel rows: {len(excel_doctors)}')
print(f'Total doctors parsed from code: {len(matches)}')

# Match each excel doctor to a doctor in code
unmatched_excel = []
matched_count = 0

for ed in excel_doctors:
    clean_ed_name = re.sub(r'^(Dr\.?|H\.?O\.?D\.?|Prof\.?|Asso\.?|Asst\.?|Col\.?)\s*', '', ed['name'], flags=re.IGNORECASE)
    clean_ed_name = re.sub(r'\s+', ' ', clean_ed_name).strip()
    
    # special case: Rukhsana Afridi excluded
    if 'rukhsana afridi' in clean_ed_name.lower():
        continue
        
    found = False
    for doc_id, doc_clean, doc_spec, doc_qual, doc_days, doc_timings in matches:
        if clean_ed_name.lower() == doc_clean.lower():
            found = True
            matched_count += 1
            break
        elif len(clean_ed_name) > 5 and (clean_ed_name.lower() in doc_clean.lower() or doc_clean.lower() in clean_ed_name.lower()):
            found = True
            matched_count += 1
            break
            
    if not found:
        unmatched_excel.append((ed['row'], ed['name'], clean_ed_name))

print(f'\nSuccessfully matched Excel consultants: {matched_count}')
print(f'Unmatched Excel rows: {len(unmatched_excel)}')
for u in unmatched_excel:
    print('  Unmatched:', u)

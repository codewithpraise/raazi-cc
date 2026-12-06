import openpyxl
import re
import json

wb = openpyxl.load_workbook('d:/raazi/Consultant Sheet For Abdul Rehman (1) (1).xlsx', data_only=True)
ws = wb['Cons. Sheet']
source_doctors = []
for r in range(2, ws.max_row + 1):
    name = str(ws.cell(r, 2).value or '').strip()
    spec = str(ws.cell(r, 3).value or '').strip()
    if name and name.lower() not in ['name', 'dr name', 'consultant name']:
        source_doctors.append({'row': r, 'name': name, 'spec': spec})

print(f"Total source consultants: {len(source_doctors)}")

# Now load DOCTORS_DATA from src/lib/data/doctors.ts by parsing or regex
with open('src/lib/data/doctors.ts', encoding='utf-8') as f:
    ts_content = f.read()

# Extract doctor objects from ts_content
# Each doctor has id, displayName, displayNameEn, displaySpecialty, etc.
import ast

doc_blocks = re.findall(r'\{\s*id:\s*[\'"]([^\'"]+)[\'"].*?displayName:\s*[\'"]([^\'"]+)[\'"].*?displaySpecialty:\s*[\'"]([^\'"]*)[\'"].*?\}', ts_content, re.DOTALL)
print(f"Matched {len(doc_blocks)} doctor blocks in doctors.ts via regex")

# Let's also parse more comprehensively with python regex
doctors_in_ts = []
for m in re.finditer(r'id:\s*[\'"]([^\'"]+)[\'"].*?displayName:\s*[\'"]([^\'"]+)[\'"].*?displaySpecialty:\s*([^\n,]+)', ts_content, re.DOTALL):
    doc_id = m.group(1)
    disp_name = m.group(2)
    spec_raw = m.group(3).strip().strip("'\"")
    # Also find isHOD
    block_start = m.start()
    block_end = ts_content.find('}', block_start)
    block_text = ts_content[block_start:block_end+100]
    is_hod = 'isHOD: true' in block_text
    doctors_in_ts.append({
        'id': doc_id,
        'displayName': disp_name,
        'specialty': spec_raw,
        'isHOD': is_hod
    })

print(f"Parsed {len(doctors_in_ts)} doctors from doctors.ts")

# Check O.1:
# Specific cases:
# Case 1 — Dr Usman Zafar -> Display name: "Asso Prof Dr Usman Zafar", Specialty: "Medical Specialist & Diabetologist"
# Case 2 — Asst. Prof Dr Muhammad Saifullah Qureshi -> Display name: "Asst. Prof Dr Muhammad Saifullah Qureshi", Specialty: "Clinical Psychologist"
# Case 3 — Dr Brig Riaz Anwar Bashir -> Display name: "Dr Brig Riaz Anwar Bashir" OR "Brig Dr Riaz Anwar Bashir", HOD badge: General Surgery
# Case 4 — Asif Rasheed Rana -> Display name: "Asif Rasheed Rana" or "Mr. Asif Rasheed Rana", Specialty: "Audiologist" (no Dr)
# Case 5 — All 6 HODs -> Every HOD shows the HOD badge with the correct department.

print("\n--- CHECKING SPECIFIC CASES IN DOCTORS_DATA ---")
for target in ['usman', 'saifullah', 'riaz anwar', 'asif rasheed']:
    found = [d for d in doctors_in_ts if target in d['displayName'].lower() or target in d['id'].lower()]
    for d in found:
        print(d)

print("\n--- ALL HODs in DOCTORS_DATA ---")
hods = [d for d in doctors_in_ts if d['isHOD']]
for h in hods:
    print(h)

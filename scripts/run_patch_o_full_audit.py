import re
import json
import openpyxl

# 1. Parse doctors from src/lib/data/doctors.ts
with open('src/lib/data/doctors.ts', encoding='utf-8') as f:
    ts_code = f.read()

# Extract RAW_DOCTORS array
# Let's extract the array block
m = re.search(r'const RAW_DOCTORS:\s*Doctor\[\]\s*=\s*(\[.*?\])\s*as const|const RAW_DOCTORS:\s*Doctor\[\]\s*=\s*(\[.*?\]);?\s*function', ts_code, re.DOTALL)
if not m:
    # Try finding between const RAW_DOCTORS: Doctor[] = [ and the closing ];
    start = ts_code.find('const RAW_DOCTORS: Doctor[] = [')
    end = ts_code.find('\n];', start)
    raw_json_str = ts_code[start + len('const RAW_DOCTORS: Doctor[] = '):end + 2].strip()
else:
    raw_json_str = m.group(1) or m.group(2)

try:
    doctors = json.loads(raw_json_str)
    print(f"Successfully loaded {len(doctors)} doctors from RAW_DOCTORS")
except Exception as e:
    print(f"JSON parse error on RAW_DOCTORS: {e}")
    # Fallback to python extraction
    # Since it's JSON formatted JS object
    # let's write a small script to output JSON via Node.js
    doctors = []

if not doctors:
    # Use node to dump DOCTORS_DATA to a temp json file
    import subprocess
    cmd = ["node", "-e", """
        const fs = require('fs');
        // read doctors.ts
        const code = fs.readFileSync('src/lib/data/doctors.ts', 'utf-8');
        const start = code.indexOf('const RAW_DOCTORS: Doctor[] = [');
        const end = code.indexOf('\\n];', start);
        const jsonText = code.substring(start + 'const RAW_DOCTORS: Doctor[] = '.length, end + 2).trim();
        fs.writeFileSync('scratch/doctors_parsed.json', jsonText);
        console.log('Saved scratch/doctors_parsed.json');
    """]
    subprocess.run(cmd, check=True)
    with open('scratch/doctors_parsed.json', encoding='utf-8') as f:
        doctors = json.load(f)
    print(f"Node successfully parsed {len(doctors)} doctors")

print(f"Total doctors in DOCTORS_DATA: {len(doctors)}")

# 2. Load Source Excel Sheets
wb_older = openpyxl.load_workbook('d:/raazi/Consultant Sheet For Abdul Rehman (1) (1).xlsx', data_only=True)
ws_older = wb_older['Cons. Sheet']

source_roster = []
for r in range(2, ws_older.max_row + 1):
    name = str(ws_older.cell(r, 2).value or '').strip()
    spec = str(ws_older.cell(r, 3).value or '').strip()
    loc = str(ws_older.cell(r, 4).value or '').strip()
    qual = str(ws_older.cell(r, 5).value or '').strip()
    pmdc = str(ws_older.cell(r, 6).value or '').strip()
    days = str(ws_older.cell(r, 7).value or '').strip()
    timings = str(ws_older.cell(r, 8).value or '').strip()
    if name and name.lower() not in ['name', 'dr name', 'consultant name']:
        source_roster.append({
            'row': r,
            'name': name,
            'specialty': spec,
            'location': loc,
            'qualifications': qual,
            'pmdc': pmdc,
            'days': days,
            'timings': timings
        })

print(f"Total doctors in source sheet: {len(source_roster)}")

# Save for audit scripts
with open('scratch/full_audit_data.json', 'w', encoding='utf-8') as f:
    json.dump({'doctors': doctors, 'source_roster': source_roster}, f, indent=2, ensure_ascii=False)

print("Saved scratch/full_audit_data.json")

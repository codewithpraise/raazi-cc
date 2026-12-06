import json
import re

files = [
    'raazi-platform/public/api/data/doctors_baseline.json',
    'raazi-platform/public/api/data/admin_doctors_baseline.json',
    'raazi-platform/out/api/data/doctors_baseline.json',
    'raazi-platform/out/api/data/admin_doctors_baseline.json',
]

def clean_note(note):
    if not note:
        return ''
    lower = note.lower()
    if any(x in lower for x in ['verified', 'sheet', 'legacy', 'approved', 'staging', 'system']):
        return ''
    return note

def clean_doctor(doc):
    if not isinstance(doc, dict):
        return doc
    if 'scheduleNote' in doc and doc['scheduleNote']:
        doc['scheduleNote'] = clean_note(doc['scheduleNote'])
    for shift in doc.get('opdSchedule', []):
        if isinstance(shift, dict) and 'scheduleNote' in shift and shift['scheduleNote']:
            shift['scheduleNote'] = clean_note(shift['scheduleNote'])
    # Also clean timings if it contains 'Verified Clinic Session:'
    for k in ['timings', 'displayTimings', 'displayTimingsEn', 'displayTimingsUr']:
        if k in doc and isinstance(doc[k], str) and 'verified' in doc[k].lower():
            doc[k] = re.sub(r'^(?:Consultant\s+Sheet|Data\s+Sheet|Sheet|Verified\s+Clinic\s+Session|Verified\s+Clinical\s+Session|Verified\s+Clinic|Verified\s+Session|Verified)[^:]*:\s*', '', doc[k], flags=re.IGNORECASE).strip()
    return doc

for path in files:
    try:
        with open(path, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        modified = False
        if isinstance(data, list):
            for i in range(len(data)):
                data[i] = clean_doctor(data[i])
            modified = True
        elif isinstance(data, dict):
            if 'doctors' in data and isinstance(data['doctors'], list):
                for i in range(len(data['doctors'])):
                    data['doctors'][i] = clean_doctor(data['doctors'][i])
                modified = True

        if modified:
            with open(path, 'w', encoding='utf-8') as f:
                json.dump(data, f, ensure_ascii=False, indent=2)
            print(f'Successfully cleaned {path}')
    except Exception as e:
        print(f'Error processing {path}: {e}')

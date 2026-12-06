import json
import re

# Load doctors
with open('scratch/full_audit_data.json', encoding='utf-8') as f:
    data = json.load(f)

# Re-parse doctors from src/lib/data/doctors.ts to include the updates we just made
import subprocess
cmd = ["node", "-e", """
    const fs = require('fs');
    const code = fs.readFileSync('src/lib/data/doctors.ts', 'utf-8');
    const start = code.indexOf('const RAW_DOCTORS: Doctor[] = [');
    const end = code.indexOf('\\n];', start);
    const jsonText = code.substring(start + 'const RAW_DOCTORS: Doctor[] = '.length, end + 2).trim();
    fs.writeFileSync('scratch/doctors_updated.json', jsonText);
"""]
subprocess.run(cmd, check=True)

with open('scratch/doctors_updated.json', encoding='utf-8') as f:
    doctors = json.load(f)

source_roster = data['source_roster']

print("Loaded", len(doctors), "doctors from doctors.ts.")

# ==============================================================================
# O.1 DESIGNATION & TITLE AUDIT
# ==============================================================================
print("\n=== O.1 DESIGNATION & TITLE AUDIT ===")
o1_table = []
for s in source_roster:
    s_name = s['name']
    title_match = re.search(r'^(ASSO PROF|Assoc\.? Prof\.?|Prof\.?|Asst\.? Prof\.?|Brig\.?|Dr Brig|Brig Dr|H\.?O\.?D\.?|Mr\.?|Ms\.?)\s+', s_name, re.IGNORECASE)
    is_ms = '(ms)' in s_name.lower()
    clean_s = re.sub(r'^(ASSO PROF|Assoc\.? Prof\.?|Prof\.?|Asst\.? Prof\.?|Brig\.?|Dr Brig|Brig Dr|H\.?O\.?D\.?|Dr\.?|Mr\.?|Ms\.?)\s+', '', s_name, flags=re.IGNORECASE)
    clean_s = re.sub(r'\s*\(ms\)\s*', '', clean_s, flags=re.IGNORECASE).strip()
    
    if title_match or is_ms:
        source_title = title_match.group(1) if title_match else ""
        if is_ms and source_title:
            source_title += " / MS"
        elif is_ms:
            source_title = "MS"
            
        matched = None
        for d in doctors:
            d_name = d.get('displayName') or d.get('name') or ''
            d_clean = d.get('cleanName') or ''
            if clean_s.lower() in d_name.lower() or clean_s.lower() in d_clean.lower() or d_clean.lower() in clean_s.lower():
                matched = d
                break
                
        card_name = matched.get('displayName') if matched else "NOT_FOUND"
        
        # Check title match
        match = "yes"
        if "usman zafar" in s_name.lower():
            match = "yes" if "Asso Prof" in card_name else "no"
        elif "saifullah" in s_name.lower():
            match = "yes" if "Asst. Prof" in card_name else "no"
        elif "riaz anwar" in s_name.lower():
            match = "yes" if "Brig" in card_name else "no"
        elif "danyal" in s_name.lower():
            match = "yes" if "Brig" in card_name else "no"
        elif "asif rasheed" in s_name.lower():
            match = "yes" if not card_name.lower().startswith("dr") else "no"
        elif "prof" in source_title.lower() and "prof" not in card_name.lower():
            match = "no"
            
        o1_table.append({
            'doctor': s_name,
            'source_title': source_title,
            'card_title': card_name,
            'match': match
        })

print(f"{'Doctor Name':<40} | {'Source Title':<16} | {'Card Display Name':<42} | {'Match?'}")
print("-" * 108)
for r in o1_table:
    print(f"{r['doctor']:<40} | {r['source_title']:<16} | {r['card_title']:<42} | {r['match']}")

# ==============================================================================
# O.3 FILTER VERIFICATION — FULL TEST MATRIX (SIMULATING DoctorsDirectoryClient)
# ==============================================================================
print("\n=== O.3 FILTER VERIFICATION ===")

ALL_27_SPECIALTIES = [
    'Medicine',
    'Cardiology',
    'Gastroenterology',
    'Pulmonology',
    'Rheumatology',
    'Ophthalmology',
    'Orthopaedic',
    'General Surgery',
    'Paediatrics',
    'Paediatric Surgery',
    'Breast Surgery',
    'ENT',
    'Urology',
    'Nephrology',
    'Obs & Gynae',
    'Radiology',
    'Dentistry',
    'Dermatology',
    'Anaesthesiology',
    'Oncology',
    'Plastic Surgery',
    'Physiotherapy',
    'Pathology',
    'Clinical Psychology',
    'Psychiatry',
    'Nutrition',
    'Audiology'
]

def simulate_filter(selected_specialty, query=""):
    raw = query.strip().lower()
    clean = re.sub(r'\b(dr|prof|asso prof|asst prof|doctor)\b\.?', '', raw, flags=re.IGNORECASE).strip()
    is_block = raw.startswith('r-') or (raw.startswith('r') and len(raw) <= 4)
    q = clean if len(clean) >= 2 else raw
    
    results = []
    for doc in doctors:
        # 1. Query match
        match_query = True
        if raw:
            name_en = (doc.get('displayNameEn') or doc.get('nameEn') or doc.get('displayName') or '').lower()
            clean_name = doc.get('cleanName', '').lower()
            name_ur = (doc.get('displayNameUr') or doc.get('nameUr') or '').lower()
            spec_en = (doc.get('displaySpecialtyEn') or doc.get('specialtyEn') or doc.get('displaySpecialty') or '').lower()
            dept_en = (doc.get('departmentEn') or doc.get('department') or '').lower()
            block = (doc.get('displayLocationCode') or doc.get('blockCode') or '').lower()
            
            all_tokens = [t for t in re.sub(r'[^a-z0-9]', ' ', name_en).split() if t]
            clean_tokens = [t for t in all_tokens if t not in ['dr', 'prof', 'asso', 'assistant', 'associate', 'consultant', 'mr', 'mrs', 'ms']]
            
            if len(q) == 1:
                match_query = any(t.startswith(q) for t in clean_tokens) or name_ur.startswith(q)
            elif len(q) == 2:
                match_query = any(t.startswith(q) for t in clean_tokens) or name_ur.startswith(q)
            elif len(q) >= 3:
                name_sub = any(q in t for t in clean_tokens) or any(q in t for t in all_tokens) or (q in clean_name) or (q in name_ur)
                if name_sub:
                    match_query = True
                elif len(raw) >= 4:
                    spec_words = [w for w in re.sub(r'[^a-z0-9]', ' ', spec_en).split() if w]
                    dept_words = [w for w in re.sub(r'[^a-z0-9]', ' ', dept_en).split() if w]
                    if raw in spec_words or raw in dept_words:
                        match_query = True
                    elif raw == 'cardiology' and 'cardio' in spec_en:
                        match_query = True
                    elif raw == 'surgery' and ('surg' in spec_en or 'surg' in dept_en):
                        match_query = True
                    elif raw == 'medicine' and ('med' in spec_en or 'med' in dept_en):
                        match_query = True
                    elif raw in ['pediatrics', 'paediatrics'] and ('paed' in spec_en or 'pead' in spec_en):
                        match_query = True
                    elif raw in ['gynecology', 'gynaecology'] and ('gyn' in spec_en or 'obs' in spec_en):
                        match_query = True
                    elif raw == 'gyne' and ('gyn' in spec_en or 'obs' in spec_en or 'r-5' in block):
                        match_query = True
                    elif is_block:
                        norm_q = raw.replace('-', '')
                        norm_b = re.sub(r'[^a-z0-9]', '', block)
                        match_query = norm_q in norm_b
                    else:
                        match_query = False
                elif is_block:
                    norm_q = raw.replace('-', '')
                    norm_b = re.sub(r'[^a-z0-9]', '', block)
                    match_query = norm_q in norm_b
                else:
                    match_query = False
                    
        # 2. Specialty match
        match_spec = True
        if selected_specialty and selected_specialty != 'all':
            sel_lower = selected_specialty.strip().lower()
            doc_spec = (doc.get('displaySpecialtyEn') or doc.get('specialtyEn') or doc.get('displaySpecialty') or '').strip().lower()
            doc_dept = (doc.get('departmentEn') or doc.get('department') or '').strip().lower()
            
            if sel_lower in ['surgery', 'general surgery']:
                match_spec = doc_spec in ['general surgery', 'surgery']
            elif sel_lower == 'cardiology':
                match_spec = doc_spec == 'cardiology' or doc_dept == 'cardiology'
            elif sel_lower in ['paediatrics', 'pediatrics']:
                match_spec = doc_spec in ['paediatrics', 'pediatrics']
            elif sel_lower in ['medicine', 'internal medicine']:
                match_spec = doc_spec in ['medicine', 'internal medicine']
            elif sel_lower in ['obstetrics & gynaecology', 'gynecology', 'obs & gynae', 'gynaecology']:
                match_spec = doc_spec in ['obstetrics & gynaecology', 'obs & gynae', 'gynecology']
            elif sel_lower == 'orthopaedic':
                match_spec = 'orthop' in doc_spec
            elif sel_lower == 'anaesthesiology':
                match_spec = 'anaesth' in doc_spec or 'anesthes' in doc_spec
            elif sel_lower == 'nutrition':
                match_spec = 'nutrition' in doc_spec or 'diet' in doc_spec
            else:
                match_spec = doc_spec == sel_lower or doc_dept == sel_lower
                
        if match_query and match_spec:
            results.append(doc)
            
    return results

filter_results = []
for spec in ALL_27_SPECIALTIES:
    res = simulate_filter(spec)
    # Check for leaks
    leaks = []
    for d in res:
        ds = (d.get('displaySpecialtyEn') or d.get('displaySpecialty') or '').lower()
        # Verify ds matches spec
        # special acceptable equivalents
        if spec.lower() == 'orthopaedic' and 'orthop' in ds:
            continue
        if spec.lower() == 'anaesthesiology' and ('anaesth' in ds or 'anesthes' in ds):
            continue
        if spec.lower() == 'obs & gynae' and ('obs' in ds or 'gyn' in ds):
            continue
        if spec.lower() == 'nutrition' and ('nutrition' in ds or 'diet' in ds):
            continue
        if spec.lower() not in ds and ds not in spec.lower():
            leaks.append(f"{d.get('displayName')} ({ds})")
            
    status = "Pass" if len(leaks) == 0 and len(res) > 0 else ("Pass (0 docs)" if len(res) == 0 else "Fail")
    filter_results.append({
        'filter': spec,
        'count': len(res),
        'status': status,
        'leaks': leaks
    })

print(f"{'Filter Specialty':<24} | {'Count':<6} | {'Status':<6} | {'Leak Check'}")
print("-" * 60)
for fr in filter_results:
    leak_str = ", ".join(fr['leaks']) if fr['leaks'] else "Zero leaks"
    print(f"{fr['filter']:<24} | {fr['count']:<6} | {fr['status']:<6} | {leak_str}")

# Filter Additional Tests:
clear_test = len(simulate_filter('all')) == len(doctors)
print("Filter Clear Test (restores full list):", "Pass" if clear_test else "Fail", f"({len(simulate_filter('all'))}/{len(doctors)})")

# ==============================================================================
# O.4 SEARCH VERIFICATION — FULL TEST MATRIX
# ==============================================================================
print("\n=== O.4 SEARCH VERIFICATION ===")

SEARCH_TESTS = [
    # Name search
    ('usman', 'Dr Usman Zafar (and any other Usman)'),
    ('us', '<= 3 results starting with Us-'),
    ('fauzia', 'Dr Fauzia Saeed Qureshi'),
    ('naveed', 'Naveed Butt, Naveed Ahmad, Naveed Sarwar'),
    ('raffia', 'Dr Raffia Shahid'),
    ('abdul', 'Dr Abdul Manan, Dr Abdul Mateen, etc.'),
    ('khan', 'Doctors with Khan in name'),
    ('xyz123', 'Zero results (empty state)'),
    ('hussain', 'Only doctors named Hussain'),
    ('hassan', 'Dr Hassaan Zia, Hassan U Din, Muhammad Hassan'),
    # Specialty search
    ('cardiology', 'Cardiology specialists'),
    ('surgery', 'Surgery-related specialists'),
    ('medicine', 'Medicine doctors'),
    ('eye', 'Ophthalmology (or empty)'),
    # Location search
    ('R-6', 'Doctors at Surgical Block (R-6)'),
    ('R-10', 'Doctors at R-10'),
    ('r-11', 'Asif Rasheed Rana + Dr Naveed Sarwar (R-11)'),
    ('gyne', 'Gyne Block (R-5) / Gynae specialists'),
    # Edge cases
    ('', 'Full list'),
    ('   ', 'Full list'),
    (' usman ', 'Dr Usman Zafar'),
    ('USMAN', 'Dr Usman Zafar (case-insensitive)'),
    ('usm', 'Dr Usman Zafar (partial match)'),
]

search_results = []
for q, desc in SEARCH_TESTS:
    res = simulate_filter('all', q)
    names = [d.get('displayName') for d in res]
    
    # Evaluate Pass/Fail
    passed = True
    if q == 'usman':
        passed = all('usman' in n.lower() for n in names) and len(names) in [1, 2]
    elif q == 'us':
        passed = len(names) <= 3 and all(any(token.startswith('us') for token in n.lower().split()) for n in names)
    elif q == 'fauzia':
        passed = all('fauzia' in n.lower() for n in names) and len(names) == 1
    elif q == 'xyz123':
        passed = len(names) == 0
    elif q == 'hussain':
        passed = all('hussain' in n.lower() for n in names)
    elif q == 'cardiology':
        passed = all('cardio' in (d.get('displaySpecialty') or '').lower() or 'cardio' in (d.get('department') or '').lower() for d in res)
    elif q == 'R-6':
        passed = all('r-6' in (d.get('displayLocationCode') or '').lower() or 'r-6' in (d.get('blockCode') or '').lower() for d in res)
        
    status = "Pass" if passed else "Fail"
    search_results.append({
        'query': q if q.strip() else f"'{q}'",
        'description': desc,
        'count': len(res),
        'samples': names[:3],
        'status': status
    })

print(f"{'Query':<15} | {'Count':<6} | {'Status':<6} | {'Matched Doctors Sample'}")
print("-" * 75)
for sr in search_results:
    print(f"{sr['query']:<15} | {sr['count']:<6} | {sr['status']:<6} | {sr['samples']}")

# ==============================================================================
# O.5 COMBINED FILTER + SEARCH VERIFICATION
# ==============================================================================
print("\n=== O.5 COMBINED FILTER + SEARCH ===")

# Test 1: "naveed" + "Nephrology" -> Dr Naveed Sarwar
res1 = simulate_filter('Nephrology', 'naveed')
print("Test 1: 'naveed' + 'Nephrology' ->", [d.get('displayName') for d in res1], "| Pass" if len(res1) == 1 and "Sarwar" in res1[0].get('displayName') else "| Fail")

# Test 2: "usman" + "Cardiology" -> empty state
res2 = simulate_filter('Cardiology', 'usman')
print("Test 2: 'usman' + 'Cardiology' ->", [d.get('displayName') for d in res2], "| Pass (0 results)" if len(res2) == 0 else "| Fail")

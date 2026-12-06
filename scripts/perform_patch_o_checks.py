import json
import re

with open('scratch/full_audit_data.json', encoding='utf-8') as f:
    data = json.load(f)

doctors = data['doctors']
source_roster = data['source_roster']

print("==================================================================")
print("PATCH O.1 — DESIGNATION & TITLE AUDIT")
print("==================================================================")

# Known 6 HODs per project context:
# 1. Dr Muhammad Saqib Butt (Anaesthesiology)
# 2. Dr Riaz Anwar Bashir (General Surgery)
# 3. Dr Raffia Shahid (Gynecology / Obs & Gynae)
# 4. Dr Hassaan Zia (Cardiology)
# 5. Dr Naveed Butt (Paediatrics)
# 6. Dr Madiha Maryum Azam (Radiology)

HOD_NAMES = [
    'saqib butt',
    'riaz anwar',
    'raffia',
    'hassan zia',
    'hassaan zia',
    'naveed butt',
    'madiha'
]

title_audit_results = []
fixes_needed_o1 = []

for s in source_roster:
    s_name = s['name']
    # Check if has title prefix or honorific
    # "ASSO PROF", "Prof", "Asst. Prof", "Brig", "H.O.D", "Mr.", "Ms."
    title_match = re.search(r'^(ASSO PROF|Assoc\.? Prof\.?|Prof\.?|Asst\.? Prof\.?|Brig\.?|Dr Brig|Brig Dr|H\.?O\.?D\.?|Mr\.?|Ms\.?)\s+', s_name, re.IGNORECASE)
    
    # Also check if (MS) is in name
    is_ms = '(ms)' in s_name.lower()
    
    if title_match or is_ms or any(h in s_name.lower() for h in HOD_NAMES):
        raw_prefix = title_match.group(1) if title_match else ""
        # Find in doctors
        # match by core name
        clean_s_name = re.sub(r'^(ASSO PROF|Assoc\.? Prof\.?|Prof\.?|Asst\.? Prof\.?|Brig\.?|Dr Brig|Brig Dr|H\.?O\.?D\.?|Dr\.?|Mr\.?|Ms\.?)\s+', '', s_name, flags=re.IGNORECASE)
        clean_s_name = re.sub(r'\s*\(ms\)\s*', '', clean_s_name, flags=re.IGNORECASE).strip()
        
        # Look up in doctors
        matched_doc = None
        for d in doctors:
            d_name = d.get('displayName') or d.get('name') or ''
            d_clean = d.get('cleanName') or ''
            if clean_s_name.lower() in d_name.lower() or clean_s_name.lower() in d_clean.lower() or d_clean.lower() in clean_s_name.lower():
                matched_doc = d
                break
        
        card_name = matched_doc.get('displayName') if matched_doc else "NOT_FOUND"
        card_spec = matched_doc.get('displaySpecialty') if matched_doc else "NOT_FOUND"
        is_hod = matched_doc.get('isHOD', False) if matched_doc else False
        
        # Evaluate Match
        match_status = "yes"
        notes = []
        
        # Specific Case Checks:
        if "usman zafar" in s_name.lower():
            # Case 1: "Asso Prof Dr Usman Zafar", Specialty: "Medical Specialist & Diabetologist"
            expected_name = "Asso Prof Dr Usman Zafar"
            expected_spec = "Medical Specialist & Diabetologist"
            if card_name != expected_name:
                match_status = "no"
                notes.append(f"Name mismatch: expected '{expected_name}', got '{card_name}'")
            if card_spec != expected_spec:
                match_status = "no"
                notes.append(f"Specialty mismatch: expected '{expected_spec}', got '{card_spec}'")
                
        elif "saifullah" in s_name.lower():
            # Case 2: "Asst. Prof Dr Muhammad Saifullah Qureshi", Specialty: "Clinical Psychologist"
            expected_name = "Asst. Prof Dr Muhammad Saifullah Qureshi"
            if card_name != expected_name:
                match_status = "no"
                notes.append(f"Name mismatch: expected '{expected_name}', got '{card_name}'")
                
        elif "riaz anwar" in s_name.lower():
            # Case 3: "Dr Brig Riaz Anwar Bashir" OR "Brig Dr Riaz Anwar Bashir", HOD badge: General Surgery
            if "brig" not in card_name.lower():
                match_status = "no"
                notes.append(f"Missing Brig: card has '{card_name}'")
            if not is_hod:
                match_status = "no"
                notes.append("Missing HOD badge")
                
        elif "asif rasheed" in s_name.lower():
            # Case 4: "Asif Rasheed Rana" or "Mr. Asif Rasheed Rana", Specialty: "Audiologist", no "Dr"
            if "dr" in card_name.lower():
                match_status = "no"
                notes.append(f"Card has 'Dr': '{card_name}'")
            if card_spec.lower() != "audiologist" and card_spec.lower() != "audiology":
                match_status = "no"
                notes.append(f"Specialty: '{card_spec}'")
                
        elif "danyal" in s_name.lower():
            if "brig" not in card_name.lower():
                match_status = "no"
                notes.append(f"Missing Brig in '{card_name}'")
                
        title_audit_results.append({
            'source_name': s_name,
            'source_title': raw_prefix,
            'card_name': card_name,
            'card_spec': card_spec,
            'is_hod': is_hod,
            'match': match_status,
            'notes': "; ".join(notes)
        })

print(f"{'Source Name':<38} | {'Card Display Name':<40} | {'Match?':<6} | {'Notes'}")
print("-" * 110)
for r in title_audit_results:
    print(f"{r['source_name']:<38} | {r['card_name']:<40} | {r['match']:<6} | {r['notes']}")

# Case 5: Verify all 6 HODs
print("\n--- CASE 5: ALL 6 HOD BADGES ---")
hod_docs = [d for d in doctors if d.get('isHOD') is True]
print(f"Total HODs in DOCTORS_DATA: {len(hod_docs)}")
for h in hod_docs:
    print(f"  HOD: {h.get('displayName')} | Dept: {h.get('department')} | Spec: {h.get('displaySpecialty')}")

print("\n==================================================================")
print("PATCH O.2 — SPECIALTY & DESIGNATION AUDIT")
print("==================================================================")

NORM_MAP = {
    'peads': 'Paediatrics',
    'paeds': 'Paediatrics',
    'peads surgeon': 'Paediatric Surgery',
    'paediatric surgery': 'Paediatric Surgery',
    'obs & gyane': 'Obs & Gynae',
    'obs & gynae': 'Obs & Gynae',
    'neuro surgon': 'Neurosurgery',
    'neurosurgery': 'Neurosurgery',
    'neuro physican': 'Neuro Physician',
    'neuro physician': 'Neuro Physician',
    'gasroentrology': 'Gastroenterology',
    'gastroenterology': 'Gastroenterology',
    'opthalmology': 'Ophthalmology',
    'ophthalmology': 'Ophthalmology',
    'orthopedic': 'Orthopaedic',
    'orthopaedic': 'Orthopaedic',
    'anesthesiology': 'Anaesthesiology',
    'anaesthesiology': 'Anaesthesiology',
    'clinical psychologist': 'Clinical Psychology',
    'clinical psychology': 'Clinical Psychology',
    'nutritionist': 'Nutrition',
    'nutrition': 'Nutrition',
    'clinical nutrition': 'Nutrition',
    'audiologist': 'Audiology',
    'audiology': 'Audiology',
    'dermatology': 'Dermatology',
    'rheumatology': 'Rheumatology',
    'diabetology': 'Medical Specialist & Diabetologist',
}

def normalize_specialty(raw):
    if not raw:
        return ""
    clean = raw.strip().lower()
    return NORM_MAP.get(clean, raw.strip())

specialty_mismatches = []
for s in source_roster:
    s_name = s['name']
    s_spec = s['specialty']
    # find matching doctor
    clean_s_name = re.sub(r'^(ASSO PROF|Assoc\.? Prof\.?|Prof\.?|Asst\.? Prof\.?|Brig\.?|Dr Brig|Brig Dr|H\.?O\.?D\.?|Dr\.?|Mr\.?|Ms\.?)\s+', '', s_name, flags=re.IGNORECASE)
    clean_s_name = re.sub(r'\s*\(ms\)\s*', '', clean_s_name, flags=re.IGNORECASE).strip()
    
    matched_doc = None
    for d in doctors:
        d_name = d.get('displayName') or d.get('name') or ''
        d_clean = d.get('cleanName') or ''
        if clean_s_name.lower() in d_name.lower() or clean_s_name.lower() in d_clean.lower() or d_clean.lower() in clean_s_name.lower():
            matched_doc = d
            break
            
    if matched_doc:
        card_spec = matched_doc.get('displaySpecialty') or matched_doc.get('specialty') or ''
        norm_source = normalize_specialty(s_spec)
        norm_card = normalize_specialty(card_spec)
        
        # Check compatibility
        match = True
        if norm_source.lower() != norm_card.lower():
            # Allow known special cases like Diabetologist / Medical Specialist & Diabetologist
            if 'diabet' in norm_source.lower() and 'diabet' in norm_card.lower():
                match = True
            elif 'obs' in norm_source.lower() and 'obs' in norm_card.lower():
                match = True
            elif 'pediatr' in norm_source.lower() and 'paediatr' in norm_card.lower():
                match = True
            elif 'orthop' in norm_source.lower() and 'orthop' in norm_card.lower():
                match = True
            elif 'anaesth' in norm_source.lower() and 'anesthes' in norm_card.lower():
                match = True
            else:
                match = False
                specialty_mismatches.append({
                    'doctor': matched_doc.get('displayName'),
                    'source_raw': s_spec,
                    'norm_source': norm_source,
                    'card_spec': card_spec,
                    'norm_card': norm_card
                })

print(f"Total specialty comparisons: {len(source_roster)}")
print(f"Total specialty mismatches: {len(specialty_mismatches)}")
for m in specialty_mismatches[:15]:
    print(f"  {m['doctor']}: Source='{m['source_raw']}' -> Card='{m['card_spec']}'")

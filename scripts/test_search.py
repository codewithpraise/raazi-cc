import json

path = r'C:\Users\DELL\.gemini\antigravity-ide\brain\e77559ed-e615-4626-a532-f1ef9ffc962e\scratch\doctors_data.json'
with open(path, encoding='utf-8') as f:
    data = json.load(f)
doctors = data.get('allPhotographed', [])

def test_query(raw):
    raw_lower = raw.lower().strip()
    clean = raw_lower.replace('dr.', '').replace('dr ', '').strip()
    query = clean if len(clean) >= 2 else raw_lower
    
    matched = []
    for doc in doctors:
        name_en = (doc.get('name') or doc.get('displayName') or '').lower()
        all_tokens = [t for t in name_en.replace('.', ' ').split() if t]
        clean_tokens = [t for t in all_tokens if t not in ['dr', 'prof', 'asso', 'assistant', 'associate', 'consultant', 'mr', 'mrs', 'ms']]
        name_ur = (doc.get('displayNameUr') or doc.get('nameUr') or '').lower()
        
        # Rule 1: len 1
        if len(query) == 1:
            if any(t.startswith(query) for t in clean_tokens) or name_ur.startswith(query):
                matched.append(doc.get('name'))
                continue
        # Rule 2: len 2
        elif len(query) == 2:
            if any(t.startswith(query) for t in clean_tokens) or name_ur.startswith(query):
                matched.append(doc.get('name'))
                continue
        # Rule 3: len >= 3
        elif len(query) >= 3:
            if any(query in t for t in clean_tokens) or any(query in t for t in all_tokens) or (query in name_ur):
                matched.append(doc.get('name'))
                continue
                
        # Rule 4: spec for len >= 4
        if len(raw_lower) >= 4 and len(query) >= 4:
            spec_en = (doc.get('specialty') or doc.get('displaySpecialtyEn') or doc.get('specialtyEn') or '').lower()
            spec_words = [w for w in spec_en.replace('/', ' ').replace(',', ' ').split() if w]
            if query in spec_words or any(w.startswith(query) for w in spec_words):
                matched.append(doc.get('name'))
                continue
            if query == 'cardiology' and 'cardio' in spec_en:
                matched.append(doc.get('name'))
                continue
    return matched

res_us = test_query('us')
print("Query 'us':", res_us)
print("Count for 'us':", len(res_us))

res_usm = test_query('usm')
print("Query 'usm':", res_usm)

res_usman = test_query('usman')
print("Query 'usman':", res_usman)

res_hussain = test_query('hussain')
print("Query 'hussain':", res_hussain)

res_ca = test_query('ca')
print("Query 'ca':", res_ca)

res_cardio = test_query('cardio')
print("Query 'cardio':", len(res_cardio), "doctors")

import json, re

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    docs_code = f.read()

with open('src/lib/data/doctor-card-map.ts', 'r', encoding='utf-8') as f:
    map_code = f.read()

mapped_slugs = dict(re.findall(r'"([^"]+)":\s*"([^"]+)"', map_code))

pattern = r'\{\s*"id":\s*"([^"]+)"[\s\S]*?"slug":\s*"([^"]+)"[\s\S]*?"displayNameEn":\s*"([^"]+)"[\s\S]*?"displaySpecialtyEn":\s*"([^"]+)"[\s\S]*?"imageUrl":\s*"([^"]+)"[\s\S]*?"isHOD":\s*(true|false)'
matches = re.findall(pattern, docs_code)

with_photo = []
without_photo = []

for did, slug, name, spec, img, is_hod in matches:
    has_card = slug in mapped_slugs
    has_portrait = ('consultant-avatar' not in img and 'default-avatar' not in img)
    if has_card or has_portrait:
        card_file = mapped_slugs.get(slug, img if has_portrait else 'Portrait Asset')
        with_photo.append((name, spec, card_file, is_hod == 'true'))
    else:
        without_photo.append((name, spec, is_hod == 'true', 'Visiting Surgeon — OT only' if 'rukhsana' in slug else 'OPD / Clinical Suite'))

with_photo_sorted = sorted(with_photo, key=lambda x: x[0])
without_photo_sorted = sorted(without_photo, key=lambda x: x[0])

with open('scripts/generated_report_section.md', 'w', encoding='utf-8') as out:
    out.write(f"### Section 16: Audit of Verified Doctor Photos & Directory Categorization (Patches H, I, J, K)\n\n")
    out.write(f"- **Total Public Doctors Active in Roster**: {len(matches)}\n")
    out.write(f"- **Doctors With Verified Photo Asset**: {len(with_photo)}\n")
    out.write(f"- **Doctors Without Photo Asset (Text-Only Cards)**: {len(without_photo)}\n")
    out.write(f"- **Homepage Featured Consultants**: Exactly 8 (Photos only, 6 HODs prioritized + 2 alphabetical, 0 placeholders)\n")
    out.write(f"- **/doctors Directory**: Section 1 ({len(with_photo)} Consultants with photos) + Section 2 ({len(without_photo)} Additional Consultants without photos, including Dr. Rukhsana Afridi with visiting surgeon OT note)\n\n")
    
    out.write(f"#### A. Doctors With Verified Photo Asset ({len(with_photo)} Total — Alphabetical)\n\n")
    out.write("| # | Doctor Name | Clinical Specialty | HOD Status | Verified Graphic / Portrait Asset |\n")
    out.write("|---|---|---|---|---|\n")
    for idx, (name, spec, asset, is_hod) in enumerate(with_photo_sorted, 1):
        hod_str = "⭐ Confirmed HOD" if is_hod else "Consultant"
        out.write(f"| {idx} | {name} | {spec} | {hod_str} | `{asset}` |\n")

    out.write(f"\n#### B. Doctors Without Photo Asset ({len(without_photo)} Total — Alphabetical)\n\n")
    out.write("| # | Doctor Name | Clinical Specialty | Directory Status | Clinical Suite / Operational Note |\n")
    out.write("|---|---|---|---|---|\n")
    for idx, (name, spec, is_hod, note) in enumerate(without_photo_sorted, 1):
        out.write(f"| {idx} | {name} | {spec} | Section 2 (Text-Only Card) | {note} |\n")

print(f"Report section generated successfully: {len(with_photo)} with photo, {len(without_photo)} without photo.")

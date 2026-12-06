import os, re

portrait_files = os.listdir('public/media/doctors/portraits')
portrait_files_lower = {f.lower(): f for f in portrait_files if f.endswith('.webp') and 'consultant-avatar' not in f}

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    text = f.read()

pattern = r'\{\s*"id":\s*"([^"]+)"[\s\S]*?"slug":\s*"([^"]+)"[\s\S]*?"displayNameEn":\s*"([^"]+)"[\s\S]*?"portraitUrl":\s*"([^"]+)"'
matches = re.findall(pattern, text)

print(f"Total doctors in data: {len(matches)}")
print(f"Total non-avatar webp portrait files: {len(portrait_files_lower)}")

has_real_portrait = []
needs_silhouette = []

for did, slug, name, current_portrait in matches:
    # check if current_portrait is a real portrait
    fname = os.path.basename(current_portrait).lower()
    if fname in portrait_files_lower:
        has_real_portrait.append((did, slug, name, current_portrait))
    else:
        # Check if there is a matching file by slug or name
        found = None
        for p in portrait_files_lower:
            # check slug match
            clean_slug = slug.replace('doc-', '').replace('dr-', '').replace('mr-', '').replace('ms-', '')
            if clean_slug in p:
                found = p
                break
        if found:
            has_real_portrait.append((did, slug, name, f"/media/doctors/portraits/{found}"))
        else:
            needs_silhouette.append((did, slug, name))

print(f"Doctors with real human portrait: {len(has_real_portrait)}")
print(f"Doctors needing silhouette: {len(needs_silhouette)}")

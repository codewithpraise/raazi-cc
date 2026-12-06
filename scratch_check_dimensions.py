import os
from PIL import Image

root_dir = r'd:\raazi'
found_cards = []

for dirpath, dirnames, filenames in os.walk(root_dir):
    if '.git' in dirpath or 'node_modules' in dirpath or '.next' in dirpath:
        continue
    for f in filenames:
        fl = f.lower()
        if fl.endswith(('.jpg', '.jpeg', '.png', '.webp', '.heic')):
            full_path = os.path.join(dirpath, f)
            try:
                im = Image.open(full_path)
                w, h = im.size
                aspect = w / h if h > 0 else 0
                if (w == 900 and h == 506) or (1.70 <= aspect <= 1.85 and w > 400):
                    found_cards.append((f, full_path, (w, h), os.path.getsize(full_path)))
            except Exception:
                pass

print(f"Total potential card images found across d:\\raazi: {len(found_cards)}")
by_dir = {}
for name, path, dims, sz in found_cards:
    d = os.path.dirname(path)
    by_dir.setdefault(d, []).append((name, dims, sz))

for d, files in by_dir.items():
    print(f"\nDirectory: {d} ({len(files)} files)")
    for f, dims, sz in files[:10]:
        print(f"  {f} {dims} ({sz} bytes)")
    if len(files) > 10:
        print(f"  ... and {len(files) - 10} more")

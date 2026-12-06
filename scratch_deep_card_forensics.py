import os

root_dir = r'd:\raazi'
all_cards = []

for dirpath, dirnames, filenames in os.walk(root_dir):
    # skip .git, node_modules, .next
    if '.git' in dirpath or 'node_modules' in dirpath or '.next' in dirpath:
        continue
    for f in filenames:
        fl = f.lower()
        if 'card' in fl and fl.endswith(('.jpg', '.jpeg', '.png', '.webp', '.heic')):
            full_path = os.path.join(dirpath, f)
            all_cards.append((f, full_path, os.path.getsize(full_path)))

print(f"Total card images found across d:\\raazi: {len(all_cards)}")
by_dir = {}
for name, path, sz in all_cards:
    d = os.path.dirname(path)
    by_dir.setdefault(d, []).append((name, sz))

for d, files in by_dir.items():
    print(f"\nDirectory: {d} ({len(files)} card files)")
    if len(files) < 15:
        for f, sz in files:
            print(f"  {f} ({sz} bytes)")
    else:
        print(f"  Sample: {[f[0] for f in files[:5]]} ...")

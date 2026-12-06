import os
import sys
from PIL import Image

sys.stdout.reconfigure(encoding='utf-8')

dir_path = 'public/media/doctors/portraits-normalized'
NEW_WIDTH = 800
NEW_HEIGHT = 700

files = [f for f in sorted(os.listdir(dir_path)) if f.lower().endswith('.webp')]
print(f"Trimming {len(files)} normalized portraits from 800x1000 to {NEW_WIDTH}x{NEW_HEIGHT} (8:7 ratio)...")

processed = 0
errors = []

for filename in files:
    src_path = os.path.join(dir_path, filename)
    try:
        with Image.open(src_path) as img:
            w, h = img.size
            if w == NEW_WIDTH and h == NEW_HEIGHT:
                continue
            
            # Crop to top 700px: (left, upper, right, lower)
            trimmed = img.crop((0, 0, NEW_WIDTH, NEW_HEIGHT))
            trimmed.save(src_path, 'WEBP', quality=95)
            processed += 1
    except Exception as e:
        errors.append((filename, str(e)))

print(f"Successfully trimmed {processed} images to {NEW_WIDTH}x{NEW_HEIGHT}!")
if errors:
    print(f"WARNING: {len(errors)} errors:")
    for f, err in errors:
        print(f"  {f}: {err}")
else:
    print("Zero errors! All portraits are now 800x700.")

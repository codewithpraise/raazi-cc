import os

chunks_dir = r"D:\raazi\raazi-platform\out\_next\static\chunks"
print("Total files in out/_next/static/chunks:", len(os.listdir(chunks_dir)))

# List sample chunks
for f in sorted(os.listdir(chunks_dir))[:20]:
    p = os.path.join(chunks_dir, f)
    if os.path.isfile(p):
        print(f"  {f} ({os.path.getsize(p):,} bytes)")
    else:
        print(f"  [DIR] {f}")

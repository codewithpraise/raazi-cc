import re

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    text = f.read()

m = re.search(r'\{\s*"id":\s*"doc-hidayat-ullah"[^}]+\}', text, re.DOTALL)
m2 = re.search(r'\{\s*"id":\s*"doc-sehar-bano"[^}]+\}', text, re.DOTALL)

with open('scripts/out_docs.txt', 'w', encoding='utf-8') as out:
    if m:
        out.write("--- HIDAYAT ---\n" + m.group(0) + "\n")
    if m2:
        out.write("--- SEHAR ---\n" + m2.group(0) + "\n")

print("Written to scripts/out_docs.txt")

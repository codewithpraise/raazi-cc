with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    text = f.read()

lines = text.split('\n')
with open('scripts/profs_output.txt', 'w', encoding='utf-8') as out:
    for idx, line in enumerate(lines, 1):
        if any(k in line.lower() for k in ['prof', 'associate professor', 'assistant professor', 'academicrank']):
            out.write(f"L{idx}: {line.strip()[:120]}\n")

print("Done")

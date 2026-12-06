with open('raazi-platform/src/lib/data/doctor-card-map.ts', 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_lines = []
for line in lines:
    if '"sadia-ahmed"' in line:
        print("Removed:", line.strip())
        continue
    new_lines.append(line)

with open('raazi-platform/src/lib/data/doctor-card-map.ts', 'w', encoding='utf-8') as f:
    f.writelines(new_lines)

print("Done doctor-card-map.ts")


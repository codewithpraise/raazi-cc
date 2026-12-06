with open('raazi-platform/src/components/ui/DoctorCard.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if 'schedule.weeklyTimingDisplay ? (' in line:
        print(f'Found at line {i+1}:')
        for j in range(i, i+18):
            print(f'{j+1}: {lines[j]}', end='')

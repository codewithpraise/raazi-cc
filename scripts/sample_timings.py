import re

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    code = f.read()

timings = re.findall(r'"displayTimingsEn":\s*"([^"]+)"', code)
days = re.findall(r'"displayDaysEn":\s*"([^"]+)"', code)

for i in range(min(20, len(timings))):
    print(f'Days: {days[i]} | Timings: {timings[i]}')

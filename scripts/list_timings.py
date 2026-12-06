import re

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    text = f.read()

timings = set(re.findall(r'"displayTimings":\s*"([^"]+)"', text))
print('Total distinct displayTimings:', len(timings))
for t in sorted(timings):
    print(' -', repr(t))

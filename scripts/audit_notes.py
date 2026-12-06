import re
import json

with open('raazi-platform/src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    c = f.read()

matches = re.findall(r'scheduleNote:\s*[\'"]([^\'"]+)[\'"]', c)
print('Unique scheduleNote values in doctors.ts:', set(matches))

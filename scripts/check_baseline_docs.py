import json

with open('raazi-platform/public/api/data/doctors_baseline.json', 'r', encoding='utf-8') as fp:
    docs = json.load(fp)

for d in docs:
    name = d.get('name', '')
    if 'Abdul Rehman PT' in name or 'Adnan Qadir' in name:
        print(name)
        print('  timings:', d.get('timings'))
        print('  displayTimings:', d.get('displayTimings'))
        print('  displayDays:', d.get('displayDays'))
        print('  opdSchedule:', d.get('opdSchedule'))

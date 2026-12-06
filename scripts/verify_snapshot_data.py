import json

with open('raazi-platform/public/api/data/authoritative_schedule_snapshot.json', 'r', encoding='utf-8') as f:
    snap = json.load(f)

print('Total doctors in snapshot:', len(snap.get('doctors', [])))
for d in snap.get('doctors', []):
    name = d.get('name', '')
    if any(k in name.lower() for k in ['mateen', 'rehman', 'adnan', 'aamir']):
        print(f"ID: {d.get('id')} | Name: {name} | Schedule count: {len(d.get('opdSchedule', []))}")
        for s in d.get('opdSchedule', []):
            print(f"   Days: {s.get('days')} | Start: {s.get('startTime')} | End: {s.get('endTime')} | Note: {s.get('scheduleNote')}")

import json

with open("src/components/admin/dailyRosterTemplate.json", "r", encoding="utf-8") as f:
    tpl = json.load(f)

with open("public/api/data/default_doctors_seed.json", "r", encoding="utf-8") as f:
    seed = json.load(f)

with open("public/api/data/authoritative_schedule_snapshot.json", "r", encoding="utf-8") as f:
    snap = json.load(f)

with open("public/api/data/doctors_baseline.json", "r", encoding="utf-8") as f:
    pub = json.load(f)

tpl_names = []
for b in tpl:
    for d in b["departments"]:
        for doc in d["doctors"]:
            tpl_names.append(doc["name"].strip())

seed_docs = seed.get("doctors", [])
snap_docs = snap.get("doctors", [])
pub_docs = pub if isinstance(pub, list) else pub.get("doctors", [])

print(f"Template doctor entries: {len(tpl_names)}")
print(f"Seed doctors count: {len(seed_docs)}")
print(f"Snapshot doctors count: {len(snap_docs)}")
print(f"Public baseline doctors count: {len(pub_docs)}")

# Verify all seed doctor IDs are unique
seed_ids = [d["id"] for d in seed_docs]
print(f"Unique seed IDs: {len(set(seed_ids))} of {len(seed_ids)}")

# Check first 5 and last 5 doctors in seed vs snapshot
print("\nFirst 5 in Seed:")
for d in seed_docs[:5]:
    print(f"  {d['id']}: {d['name']} | {d.get('specialty', {}).get('name') if isinstance(d.get('specialty'), dict) else d.get('specialty')}")

print("\nLast 5 in Seed:")
for d in seed_docs[-5:]:
    print(f"  {d['id']}: {d['name']} | {d.get('specialty', {}).get('name') if isinstance(d.get('specialty'), dict) else d.get('specialty')}")

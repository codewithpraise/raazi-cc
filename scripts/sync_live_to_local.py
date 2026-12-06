import json
import shutil
import os

with open(r'd:\raazi\raazi-platform\scripts\live_admin_doctors.json', 'r', encoding='utf-8') as f:
    admin_data = json.load(f)

with open(r'd:\raazi\raazi-platform\scripts\live_public_doctors.json', 'r', encoding='utf-8') as f:
    pub_data = json.load(f)

pub_doctors = pub_data.get('doctors', [])
admin_doctors = admin_data.get('doctors', [])
print(f"Admin doctors: {len(admin_doctors)}, Public doctors: {len(pub_doctors)}")

for target_dir in [r'd:\raazi\raazi-platform\public\api\data', r'd:\raazi\raazi-platform\out\api\data']:
    os.makedirs(target_dir, exist_ok=True)
    
    # 1. Authoritative snapshot
    with open(os.path.join(target_dir, 'authoritative_schedule_snapshot.json'), 'w', encoding='utf-8') as f:
        json.dump(admin_data, f, indent=2, ensure_ascii=False)
    with open(os.path.join(target_dir, '.permanent_vault_schedule_snapshot.json'), 'w', encoding='utf-8') as f:
        json.dump(admin_data, f, indent=2, ensure_ascii=False)
        
    # 2. Admin baseline
    with open(os.path.join(target_dir, 'admin_doctors_baseline.json'), 'w', encoding='utf-8') as f:
        json.dump(admin_data, f, indent=2, ensure_ascii=False)
        
    # 3. Public baseline
    with open(os.path.join(target_dir, 'doctors_baseline.json'), 'w', encoding='utf-8') as f:
        json.dump(pub_doctors, f, indent=2, ensure_ascii=False)
    with open(os.path.join(target_dir, '.permanent_vault_public_baseline.json'), 'w', encoding='utf-8') as f:
        json.dump(pub_doctors, f, indent=2, ensure_ascii=False)
        
    # 4. Default seed for fresh install
    with open(os.path.join(target_dir, 'default_doctors_seed.json'), 'w', encoding='utf-8') as f:
        json.dump(admin_data, f, indent=2, ensure_ascii=False)

print("Successfully populated local authoritative snapshots and baselines!")

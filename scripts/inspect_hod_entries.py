import re

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    code = f.read()

entries = code.split('  {\n    "id":')
all_hods = []
for entry in entries:
    m_hod = re.search(r'"isHOD":\s*(true|false)', entry)
    if m_hod and m_hod.group(1) == 'true':
        m_id = re.search(r'"id":\s*"([^"]+)"', '{"id":' + entry)
        m_name = re.search(r'"displayNameEn":\s*"([^"]+)"', entry)
        m_spec = re.search(r'"displaySpecialtyEn":\s*"([^"]+)"', entry)
        m_dept = re.search(r'"department":\s*"([^"]+)"', entry)
        all_hods.append((
            m_id.group(1) if m_id else '',
            m_name.group(1) if m_name else '',
            m_spec.group(1) if m_spec else '',
            m_dept.group(1) if m_dept else ''
        ))

print(f"Total isHOD === true: {len(all_hods)}")
for h in all_hods:
    print(f"  {h[0]} | {h[1]} | {h[2]} | {h[3]}")

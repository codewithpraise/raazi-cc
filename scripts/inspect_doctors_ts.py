import re

with open('src/lib/data/doctors.ts', encoding='utf-8') as f:
    text = f.read()

names = re.findall(r'"displayName":\s*"([^"]+)"', text)
print(f"Total displayName matches: {len(names)}")
print("First 10 names:")
for n in names[:10]:
    print(" ", n)

print("\nSearch for usman / zafar / saifullah / riaz / asif:")
for target in ['usman', 'zafar', 'saifullah', 'riaz', 'asif', 'iqbal', 'tariq', 'mumtaz', 'danyal']:
    matches = [n for n in names if target in n.lower()]
    print(f"  Target '{target}': {matches}")

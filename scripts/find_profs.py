import re

with open('src/lib/data/doctors.ts', 'r', encoding='utf-8') as f:
    text = f.read()

# find doctors with academicRank or prof in name or designation
import json
blocks = re.findall(r'\{\s*"id":\s*"([^"]+)"[\s\S]*?"displayName":\s*"([^"]+)"[\s\S]*?"designation":\s*"([^"]*)"(?:[\s\S]*?"academicRank":\s*"([^"]*)")?', text)

print(f"Total blocks matched: {len(blocks)}")
for b in blocks:
    did, name, desig, rank = b
    combined = f"{name} {desig} {rank}".lower()
    if 'prof' in combined:
        print(f"{did} | {name} | desig: {desig} | rank: {rank}")

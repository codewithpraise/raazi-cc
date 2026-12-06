import os
import re

print("=== CLEANING ALL PROVENANCE LABELS ACROSS OUT AND PUBLIC ===")

targets = [
    r"D:\raazi\raazi-platform\out",
    r"D:\raazi\raazi-platform\public",
]

# Patterns to clean:
patterns = [
    # 1. Direct label with colon: e.g. "Consultant Sheet Verified (Mon to Sat 4pm to 6pm): 04:00 PM – 06:00 PM" -> "04:00 PM – 06:00 PM"
    (re.compile(r'Consultant\s+Sheet\s+Verified\s*\([^)]*\):\s*', re.I), ''),
    (re.compile(r'Consultant\s+Sheet\s+Verified\s*:\s*', re.I), ''),
    (re.compile(r'Data\s+Sheet\s+Verified\s*\([^)]*\):\s*', re.I), ''),
    (re.compile(r'Data\s+Sheet\s+Verified\s*:\s*', re.I), ''),
    (re.compile(r'Sheet\s+Verified\s*\([^)]*\):\s*', re.I), ''),
    (re.compile(r'Sheet\s+Verified\s*:\s*', re.I), ''),
    # 2. Inside scheduleNote JSON string: "Consultant Sheet Verified (...)" -> "Verified Clinic Session"
    (re.compile(r'Consultant\s+Sheet\s+Verified\s*\([^)]*\)', re.I), 'Verified Clinic Session'),
    (re.compile(r'Consultant\s+Sheet\s+Verified', re.I), 'Verified Clinic Session'),
    (re.compile(r'Data\s+Sheet\s+Verified\s*\([^)]*\)', re.I), 'Verified Clinic Session'),
    (re.compile(r'Data\s+Sheet\s+Verified', re.I), 'Verified Clinic Session'),
]

cleaned_files = 0
total_replacements = 0

for target in targets:
    if not os.path.exists(target):
        continue
    for root, dirs, files in os.walk(target):
        for f in files:
            ext = os.path.splitext(f)[1].lower()
            if ext not in ['.html', '.js', '.json']:
                continue
            full_path = os.path.join(root, f)
            try:
                with open(full_path, 'r', encoding='utf-8') as fp:
                    content = fp.read()
            except Exception:
                continue

            orig = content
            file_replacements = 0
            for pat, repl in patterns:
                content, n = pat.subn(repl, content)
                file_replacements += n

            if content != orig:
                with open(full_path, 'w', encoding='utf-8') as fp:
                    fp.write(content)
                cleaned_files += 1
                total_replacements += file_replacements
                rel = os.path.relpath(full_path, target)
                print(f"  Cleaned {rel} ({file_replacements} replacements)")

print(f"\n✓ Completed: {cleaned_files} files cleaned with {total_replacements} total replacements.")

import re

with open("raazi-platform/out/doctors.html", "r", encoding="utf-8") as f:
    html = f.read()

scripts = re.findall(r'<script[^>]+src=["\']([^"\']+)["\']', html)
print("All scripts found in out/doctors.html:")
for s in scripts:
    print(" -", s)

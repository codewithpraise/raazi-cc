import os
import re

endpoints = set()
for root, dirs, files in os.walk("src"):
    for f in files:
        if f.endswith((".ts", ".tsx", ".js", ".jsx")):
            p = os.path.join(root, f)
            with open(p, "r", encoding="utf-8", errors="ignore") as fp:
                c = fp.read()
            matches = re.findall(r'["\'`](/api/[a-zA-Z0-9_\-\/]+)', c)
            for m in matches:
                endpoints.add(m)

print("Found API endpoints in src/:")
for ep in sorted(endpoints):
    print(" ", ep)

with open("raazi-platform/public/api/proxy.php", "r", encoding="utf-8") as f:
    php = f.read()

import re
matches = re.findall(r'https?://[^\s\'"<>]+', php)
print("URLs in proxy.php:")
for u in sorted(set(matches)):
    print(" -", u)

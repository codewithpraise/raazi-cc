import os, re

p = r"D:\raazi\raazi-platform\out\feedback.html"
with open(p, "r", encoding="utf-8") as f:
    content = f.read()

print("Length of feedback.html:", len(content))
css_links = re.findall(r'<link[^>]+rel=["\']stylesheet["\'][^>]*>', content)
print("CSS links in feedback.html:")
for l in css_links:
    print("  ", l)

hrefs = re.findall(r'<link[^>]+href=["\']([^"\']+\.css[^"\']*)["\']', content)
print("CSS hrefs:")
for h in hrefs:
    print("  ", h)

scripts = re.findall(r'<script[^>]+src=["\']([^"\']+\.js[^"\']*)["\']', content)
print("First 5 scripts:")
for s in scripts[:5]:
    print("  ", s)

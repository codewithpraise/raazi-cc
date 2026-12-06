import urllib.request
import re

url = 'https://alkhidmatraazi.com/doctors'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
resp = urllib.request.urlopen(req)
html = resp.read().decode('utf-8', errors='ignore')
scripts = re.findall(r'<script[^>]+src=["\']([^"\']+)["\']', html)

print(f"Doctors page scripts count: {len(scripts)}")
for s in scripts:
    print(' ', s)

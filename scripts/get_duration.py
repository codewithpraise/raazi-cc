import urllib.request
import re

try:
    req = urllib.request.Request('https://www.youtube.com/watch?v=0c7_AwrUvZk', headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=8) as resp:
        h = resp.read().decode('utf-8', errors='ignore')
        m = re.findall(r'lengthSeconds["\']?\s*:\s*["\']?(\d+)', h)
        print('lengthSeconds matches:', m)
except Exception as e:
    print('Error:', e)

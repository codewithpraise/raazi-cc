import urllib.request
import re

url = 'https://alkhidmatraazi.com/feedback'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
resp = urllib.request.urlopen(req)
html = resp.read().decode('utf-8', errors='ignore')
scripts = re.findall(r'<script[^>]+src=["\']([^"\']+)["\']', html)

print(f"Total scripts: {len(scripts)}")
for s in scripts:
    full_url = f"https://alkhidmatraazi.com{s}"
    try:
        s_req = urllib.request.Request(full_url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(s_req) as s_resp:
            content_type = s_resp.headers.get('Content-Type')
            data = s_resp.read(200) # read first 200 bytes
            status = s_resp.status
            is_html = b'<html' in data or b'<!DOCTYPE' in data or 'text/html' in (content_type or '')
            print(f"[{status}] {s} -> Content-Type: {content_type} | IsHTML Error Page: {is_html}")
    except urllib.error.HTTPError as e:
        print(f"[{e.code} FAIL] {s}")
    except Exception as e:
        print(f"[ERR] {s} : {e}")

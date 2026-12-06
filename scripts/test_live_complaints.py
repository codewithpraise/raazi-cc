import urllib.request, ssl

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

url = 'https://alkhidmatraazi.com/legal/complaints'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})

try:
    with urllib.request.urlopen(req, context=ctx, timeout=15) as resp:
        print('Status:', resp.status)
        print('URL:', resp.geturl())
        content = resp.read().decode('utf-8', errors='ignore')
        print('Length:', len(content))
        print('Has System Notice in HTML:', 'System Notice' in content)
except Exception as e:
    print('Error:', e)

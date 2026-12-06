import urllib.request, ssl

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

url = 'https://alkhidmatraazi.com/_next/static/chunks/app/%5Blocale%5D/doctors/page.js?v=1795181458118'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0', 'Range': 'bytes=4000000-5500000'})
with urllib.request.urlopen(req, timeout=10, context=ctx) as r:
    b = r.read()

print('Bytes read:', len(b))
if b'weeklyTimingDisplay.split' in b:
    print('SUCCESS: FOUND weeklyTimingDisplay.split in live server chunk!')
else:
    print('CHECKING ALL weeklyTimingDisplay in range:')
    curr = 0
    while True:
        p = b.find(b'weeklyTimingDisplay', curr)
        if p == -1:
            break
        print(f'Occur at {p}:', b[max(0, p-40):p+140])
        curr = p + 1

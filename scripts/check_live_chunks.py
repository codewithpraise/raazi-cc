import urllib.request, ssl, re

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

req = urllib.request.Request('https://alkhidmatraazi.com/doctors', headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req, timeout=10, context=ctx) as r:
    html = r.read().decode('utf-8', errors='ignore')

# Find all script src
scripts = re.findall(r'<script[^>]+src=["\']([^"\']+)["\']', html)
print('Found scripts in live HTML:', len(scripts))

chunks_to_check = [s for s in scripts if '_next/static/chunks' in s]
print('Chunks to check:', len(chunks_to_check))

for s in chunks_to_check:
    full_url = 'https://alkhidmatraazi.com' + s if s.startswith('/') else 'https://alkhidmatraazi.com/' + s
    try:
        creq = urllib.request.Request(full_url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(creq, timeout=10, context=ctx) as cr:
            chunk_bytes = cr.read()
            if b'weeklyTimingDisplay' in chunk_bytes:
                print(f'\nFound weeklyTimingDisplay in chunk: {s} (size: {len(chunk_bytes)})')
                idx = chunk_bytes.find(b'weeklyTimingDisplay')
                print('Snippet:', chunk_bytes[max(0, idx-50):idx+250])
    except Exception as e:
        print(f'Error fetching {full_url}: {e}')

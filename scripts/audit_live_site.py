import urllib.request, ssl, re

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

req = urllib.request.Request('https://alkhidmatraazi.com/doctors', headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req, timeout=10, context=ctx) as r:
    html = r.read().decode('utf-8', errors='ignore')

print('Live HTML byte length:', len(html))
print('Found "Verified Clinic" in live HTML?', 'Verified Clinic' in html)
print('Found "Consultant Sheet" in live HTML?', 'Consultant Sheet' in html)
print('Found "Clinical Session" in live HTML?', 'Clinical Session' in html)

# Find all OPD lines:
opd_matches = re.findall(r'OPD:</span><span[^>]*>([^<]+)</span></div><div[^>]*>([^<]+)</div>', html)
print(f'Total OPD cards found: {len(opd_matches)}')

bad_cards = []
for timing, days in opd_matches:
    for d in ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']:
        if d in timing:
            bad_cards.append((timing, days))
            break

print(f'Bad cards with day inside timing: {len(bad_cards)}')
for b in bad_cards:
    print('  BAD:', b)

# Also check "OPD Today:" matches
opd_today_matches = re.findall(r'OPD Today:</span><span[^>]*>([^<]+)</span></div><div[^>]*>([^<]+)</div>', html)
print(f'Total OPD Today cards found: {len(opd_today_matches)}')
bad_today = []
for timing, days in opd_today_matches:
    for d in ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']:
        if d in timing:
            bad_today.append((timing, days))
            break

print(f'Bad OPD Today cards with day inside timing: {len(bad_today)}')
for b in bad_today:
    print('  BAD TODAY:', b)

import urllib.request
import re

headers = {'User-Agent': 'Mozilla/5.0'}

# 1. Test Homepage
req_home = urllib.request.Request('https://alkhidmat-raazi.vercel.app/en', headers=headers)
with urllib.request.urlopen(req_home) as res:
    html_home = res.read().decode('utf-8')

print("="*60)
print("LIVE HOMEPAGE SMOKE TEST:")

# Count homepage doctor cards
cards_home = re.findall(r'data-homepage-doctor-card', html_home)
print(f"Homepage cards found: {len(cards_home)} (Expected: exactly 8)")

# Check if any placeholder or avatar image in homepage
has_placeholder = 'consultant-avatar' in html_home or 'default-avatar' in html_home
print(f"Placeholder / avatar images in homepage: {has_placeholder} (Expected: False)")

# Check HOD badges on homepage
hod_badges = re.findall(r'HOD\s*—\s*[^<]+', html_home)
print(f"HOD badges rendered on homepage: {len(hod_badges)}")
for b in set(hod_badges):
    print(f"  {b}")

# Check "View all consultants" CTA
has_view_all = 'View all consultants' in html_home
print(f"'View all consultants' CTA present: {has_view_all}")

# Check YouTube IFrame API integration
has_yt_api = '0c7_AwrUvZk' in html_home or 'hero-yt-player-container' in html_home
print(f"YouTube hero integration present: {has_yt_api}")

# 2. Test Directory Page
req_dir = urllib.request.Request('https://alkhidmat-raazi.vercel.app/en/doctors', headers=headers)
with urllib.request.urlopen(req_dir) as res:
    html_dir = res.read().decode('utf-8')

print("\n" + "="*60)
print("LIVE /en/doctors DIRECTORY SMOKE TEST:")

has_sec1 = 'Consultants' in html_dir
has_sec2 = 'Additional Consultants' in html_dir
print(f"Section 1 ('Consultants') present: {has_sec1}")
print(f"Section 2 ('Additional Consultants') present: {has_sec2}")

# Check Dr Rukhsana Afridi
has_rukhsana = 'Dr Rukhsana Afridi' in html_dir
has_visiting_note = 'Visiting Surgeon — OT only' in html_dir
print(f"Dr Rukhsana Afridi present: {has_rukhsana}")
print(f"'Visiting Surgeon — OT only' note present: {has_visiting_note}")

# Check Dr Muhammad Saqib Butt specialty
has_saqib = 'Dr Muhammad Saqib Butt' in html_dir
has_anaesth = 'Anaesthesiology' in html_dir
print(f"Dr Muhammad Saqib Butt present: {has_saqib}")
print(f"Specialty 'Anaesthesiology' present: {has_anaesth}")

print("="*60)

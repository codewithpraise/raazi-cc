import zipfile, re

zip_path = r'D:\raazi\raazi-platform\out\raazi-production-cpanel.zip'
with zipfile.ZipFile(zip_path, 'r') as zf:
    for target in ['doctors.html', 'ur/doctors.html']:
        html = zf.read(target).decode('utf-8')
        print(f'=== Verifying {target} inside ZIP ===')
        print('  Length:', len(html))
        print('  Contains "Verified Clinic"?', 'Verified Clinic' in html)
        print('  Contains "Consultant Sheet"?', 'Consultant Sheet' in html)
        
        # Check redundant days
        matches = re.findall(r'OPD:</span><span[^>]*>([^<]+)</span>', html)
        bad = []
        for m in matches:
            for d in ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']:
                if d in m:
                    bad.append(m)
        print('  Bad OPD timing lines:', bad)
        
        # Test specific doctors
        for name in ['Abdul Rehman PT', 'Adnan Qadir', 'Abdul Mateen PT', 'Aamir Nawaz Khan']:
            idx = html.find(name)
            if idx != -1:
                snip = html[idx:idx+800]
                t_matches = re.findall(r'(OPD[^<]*:</span><span[^>]*>[^<]+</span></div><div[^>]*>[^<]+</div>)', snip)
                if t_matches:
                    clean = re.sub(r'<[^>]+>', ' ', t_matches[0]).strip()
                    clean = re.sub(r'\s+', ' ', clean)
                    print(f'    [{name}]: {clean}')

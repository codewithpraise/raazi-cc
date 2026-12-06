import urllib.request, ssl, re

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE

url = 'https://alkhidmatraazi.com/feedback'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})

try:
    with urllib.request.urlopen(req, context=ctx, timeout=15) as resp:
        print('Status:', resp.status)
        print('URL:', resp.geturl())
        content = resp.read().decode('utf-8', errors='ignore')
        print('Length:', len(content))
        print('Has System Notice in HTML:', 'System Notice' in content)
        title_lines = [line.strip() for line in content.splitlines() if '<title>' in line]
        print('Title:', title_lines)
        h1_lines = [line.strip() for line in content.splitlines() if '<h1' in line]
        print('H1:', h1_lines)
        
        scripts = re.findall(r'<script[^>]*src=["\']([^"\']+)["\']', content)
        print('Scripts count:', len(scripts))
        for s in scripts:
            print('  ', s)
            
        # Check flight data
        pushes = re.findall(r'self\.__next_f\.push\(\[(.*?)\]\)', content, re.DOTALL)
        print('Total flight pushes:', len(pushes))
        for i, p in enumerate(pushes):
            if '"c":' in p or 'feedback' in p or 'complaints' in p:
                print(f'Push {i} snippet:', p[:200])
except Exception as e:
    print('Error fetching live URL:', e)

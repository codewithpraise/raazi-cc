import urllib.request
import re

url = 'https://alkhidmatraazi.com/feedback'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
try:
    with urllib.request.urlopen(req) as resp:
        html = resp.read().decode('utf-8', errors='ignore')
        print('HTTP Status:', resp.status)
        print('HTML Length:', len(html))
        m_title = re.search(r'<title>(.*?)</title>', html, re.I)
        print('Title:', m_title.group(1) if m_title else 'None')
        m_h1 = re.search(r'<h1[^>]*>(.*?)</h1>', html, re.I)
        print('H1:', m_h1.group(1) if m_h1 else 'None')
        scripts = re.findall(r'<script[^>]+src=["\']([^"\']+)["\']', html)
        print('Total scripts:', len(scripts))
        for s in scripts:
            print('  Script:', s)
        print('System Notice present in static HTML?:', 'System Notice' in html)
except Exception as e:
    print('Request error:', e)

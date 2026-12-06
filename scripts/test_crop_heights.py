import os
from PIL import Image

dir_path = 'public/media/doctors/portraits-normalized'
focus_files = [
    'dr-riaz-anwar-bashir.webp',
    'dr-saqib-butt.webp',
    'hod-dr-raffia-shahid.webp',
    'dr-hassan-zia.webp',
    'dr-naveed-butt-peads.webp',
    'dr-madiha-maryam.webp',
    'dr-usman-zafar.webp',
    'dr-asif-rasheed-rana.webp'
]

print(f"{'File':<30} | Head Y | Bot Y | Non-bg at 700 | Non-bg at 720 | Non-bg at 725")
print("-" * 75)
for f in focus_files:
    im = Image.open(os.path.join(dir_path, f)).convert('RGBA')
    w, h = im.size
    data = im.load()
    th = None
    for y in range(h):
        cnt = sum(1 for x in range(w) if data[x, y][3] > 35)
        if cnt / w >= 0.04 and th is None:
            th = y
    
    bot = 0
    for y in range(h - 1, -1, -1):
        cnt = sum(1 for x in range(w) if data[x, y][3] > 35)
        if cnt / w >= 0.02:
            bot = y
            break
            
    c700 = sum(1 for x in range(w) if data[x, 700][3] > 35) / w
    c720 = sum(1 for x in range(w) if data[x, 720][3] > 35) / w
    c725 = sum(1 for x in range(w) if data[x, 725][3] > 35) / w
    print(f"{f:<30} | {th:<6} | {bot:<5} | {c700*100:5.1f}%       | {c720*100:5.1f}%       | {c725*100:5.1f}%")

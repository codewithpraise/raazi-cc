import os
import json
from PIL import Image

output_dir = 'public/media/doctors/portraits-normalized'

def analyze_normalized(img_path):
    im = Image.open(img_path).convert('RGBA')
    w, h = im.size
    data = im.load()
    top_head = None
    row_stats = []
    for y in range(h):
        cnt = sum(1 for x in range(w) if data[x, y][3] > 35)
        row_stats.append((y, cnt))
        if top_head is None and (cnt / w) >= 0.04:
            top_head = y
            
    # shoulder
    shoulder_y = None
    max_w = max(cnt for _, cnt in row_stats)
    for y in range(top_head + 60, min(h, top_head + 400)):
        cur_w = row_stats[y][1]
        prev_w = sum(row_stats[py][1] for py in range(max(top_head, y-10), y)) / 10.0
        if prev_w > 0 and cur_w >= 1.25 * prev_w and cur_w >= 0.45 * max_w:
            shoulder_y = y
            break
        if cur_w >= 0.60 * max_w and shoulder_y is None:
            shoulder_y = y
            break
    return top_head, shoulder_y, (shoulder_y - top_head) if shoulder_y and top_head else None

checks = [
    ('Dr Riaz Anwar Bashir', 'dr-riaz-anwar-bashir.webp'),
    ('Dr Muhammad Saqib Butt', 'dr-saqib-butt.webp'),
    ('Dr Raffia Shahid', 'hod-dr-raffia-shahid.webp'),
    ('Dr Hassan Zia', 'dr-hassan-zia.webp'),
    ('Dr Naveed Butt', 'dr-naveed-butt-peads.webp'),
    ('Dr Madiha Maryum Azam', 'dr-madiha-maryam.webp'),
    ('Asso Prof Dr Usman Zafar', 'dr-usman-zafar.webp'),
    ('Asif Rasheed Rana', 'dr-asif-rasheed-rana.webp')
]

print(f"{'Doctor Name':<28} | {'Top Head Y':<10} | {'Shoulder Y':<10} | {'Head-to-Shoulder':<16}")
print("-" * 72)
for name, filename in checks:
    path = os.path.join(output_dir, filename)
    th, sh, h2s = analyze_normalized(path)
    print(f"{name:<28} | {str(th):<10} | {str(sh):<10} | {str(h2s):<16}")

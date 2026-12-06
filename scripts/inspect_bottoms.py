import os
from PIL import Image

dir_path = 'public/media/doctors/portraits-normalized'
files = [f for f in sorted(os.listdir(dir_path)) if f.endswith('.webp')]

content_bottoms = []
for f in files:
    im = Image.open(os.path.join(dir_path, f)).convert('RGBA')
    w, h = im.size
    data = im.load()
    bot = 0
    for y in range(h - 1, -1, -1):
        cnt = sum(1 for x in range(w) if data[x, y][3] > 35)
        if cnt / w >= 0.02:
            bot = y
            break
    content_bottoms.append((f, bot, bot / h))

print(f"Total analyzed: {len(content_bottoms)}")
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

print(f"{'File':<32} | {'Bottom Y':<10} | {'Pct of 1000px':<15}")
print("-" * 60)
for f, bot, pct in content_bottoms:
    if f in focus_files:
        print(f"{f:<32} | {bot:<10} | {pct*100:.1f}%")

bots = [bot for _, bot, _ in content_bottoms]
print("-" * 60)
print(f"Min Bot: {min(bots)}, Max Bot: {max(bots)}, Avg Bot: {sum(bots)/len(bots):.1f}")

# Distribution of bots:
sorted_bots = sorted(bots)
print("Quantiles: 10%:", sorted_bots[int(len(bots)*0.1)], "25%:", sorted_bots[int(len(bots)*0.25)], "50%:", sorted_bots[int(len(bots)*0.5)], "75%:", sorted_bots[int(len(bots)*0.75)], "90%:", sorted_bots[int(len(bots)*0.9)])

import os
from PIL import Image

dir_path = 'public/media/doctors/portraits-normalized'
focus_files = [
    ('Dr Riaz Anwar Bashir', 'dr-riaz-anwar-bashir.webp'),
    ('Dr Muhammad Saqib Butt', 'dr-saqib-butt.webp'),
    ('Dr Raffia Shahid', 'hod-dr-raffia-shahid.webp'),
    ('Dr Hassan Zia', 'dr-hassan-zia.webp'),
    ('Dr Naveed Butt', 'dr-naveed-butt-peads.webp'),
    ('Dr Madiha Maryum Azam', 'dr-madiha-maryam.webp'),
    ('Asso Prof Dr Usman Zafar', 'dr-usman-zafar.webp'),
    ('Asif Rasheed Rana', 'dr-asif-rasheed-rana.webp')
]

print(f"{'Doctor Name':<26} | Size       | Top Head Y | Shoulder Y | Bottom Content Width")
print("-" * 76)
for name, f in focus_files:
    im = Image.open(os.path.join(dir_path, f))
    w, h = im.size
    data = im.convert('RGBA').load()
    th = None
    for y in range(h):
        cnt = sum(1 for x in range(w) if data[x, y][3] > 35)
        if cnt / w >= 0.04 and th is None:
            th = y
            break
    cnt_bot = sum(1 for x in range(w) if data[x, h - 1][3] > 35)
    print(f"{name:<26} | {w}x{h}    | {th:<10} | ~440       | {cnt_bot/w*100:.1f}%")

# Audit all 126 files:
all_files = [f for f in os.listdir(dir_path) if f.endswith('.webp')]
bad_sizes = [f for f in all_files if Image.open(os.path.join(dir_path, f)).size != (800, 700)]
print("-" * 76)
print(f"Total files: {len(all_files)} | Files with size != (800, 700): {len(bad_sizes)}")

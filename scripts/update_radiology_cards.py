import os
import shutil
from PIL import Image, ImageFilter

MAPPING = [
    ("DR ASHFAQ AHMED copy.jpg", "dr-ashfaq-ahmed-card.jpg"),
    ("DR MADIHA MARYUM copy.jpg", "dr-madiha-maryum-card.jpg"),
    ("DR MASHROOF ABDULLAH copy.jpg", "dr-mashroof-abdullah-card.jpg"),
    ("dr rahman ali khan copy.jpg", "dr-rahman-ali-khan-card.jpg"),
    ("DR SIDRA MINHAS copy.jpg", "dr-sidra-minhas-card.jpg"),
    ("dr. qurat ul ain radio copy.jpg", "dr-qurat-ul-ain-radio-card.jpg"),
    ("dr. tayaba kanwal amir copy.jpg", "dr-tayaba-kanwal-amir-card.jpg"),
]

SRC_DIR = r"D:\raazi\REMAINING PICTURES\RADIOLOGY"
DST_DIR = r"public\media\doctors\cards"
OLD_FOLDER = r"D:\raazi\REMAINING PICTURES\CAHNGE PROFILE RADIOLOGY"

def update_cards():
    print(f"Starting card update from {SRC_DIR} to {DST_DIR}...")
    assert os.path.exists(SRC_DIR), f"Source directory {SRC_DIR} not found!"
    assert os.path.exists(DST_DIR), f"Destination directory {DST_DIR} not found!"

    for src_file, dst_file in MAPPING:
        src_path = os.path.join(SRC_DIR, src_file)
        dst_path = os.path.join(DST_DIR, dst_file)

        if not os.path.exists(src_path):
            raise FileNotFoundError(f"Missing source file: {src_path}")

        print(f"Processing: {src_file} -> {dst_file}")
        with Image.open(src_path) as img:
            rgb_img = img.convert("RGB")
            # Upscale from 1920x1080 to standard 2560x1440 high-DPI
            upscaled = rgb_img.resize((2560, 1440), Image.Resampling.LANCZOS)
            # Apply subtle unsharp mask for razor sharp text rendering on Retina/4K
            sharpened = upscaled.filter(ImageFilter.UnsharpMask(radius=1.2, percent=70, threshold=2))
            sharpened.save(dst_path, "JPEG", quality=95, subsampling=0, optimize=True)

        size = os.path.getsize(dst_path)
        with Image.open(dst_path) as verified:
            print(f"  [OK] {dst_file}: {verified.size}, {size:,} bytes")
            assert verified.size == (2560, 1440)

    # Clean up old typo/duplicate folder if present
    if os.path.exists(OLD_FOLDER):
        print(f"Removing old folder: {OLD_FOLDER}")
        shutil.rmtree(OLD_FOLDER)
        print("  [OK] Old folder removed.")
    else:
        print("Old folder already cleaned up.")

if __name__ == "__main__":
    update_cards()

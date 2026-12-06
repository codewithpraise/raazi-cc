import os
import sys
import json
from PIL import Image

sys.stdout.reconfigure(encoding='utf-8')

TARGET_WIDTH = 800
TARGET_HEIGHT = 1000
TARGET_TOP_HEAD = 80      # 8.0% of 1000px
TARGET_H_TO_S = 360       # Head-to-shoulder height in pixels (~36% of 1000px, shoulders at 440px = 44%)

input_dir = 'd:/raazi/raazi-platform/public/media/doctors/portraits'
output_dir = 'd:/raazi/raazi-platform/public/media/doctors/portraits-normalized'
os.makedirs(output_dir, exist_ok=True)

def detect_head_and_shoulders(img_rgba):
    w, h = img_rgba.size
    data = img_rgba.load()
    
    top_head = None
    bottom_body = None
    left_body = w
    right_body = 0
    
    row_stats = []
    for y in range(h):
        non_bg_count = 0
        lx = w
        rx = 0
        for x in range(w):
            r, g, b, a = data[x, y]
            is_bg = (a < 35) or (r > 248 and g > 248 and b > 248 and a > 200)
            if not is_bg:
                non_bg_count += 1
                if x < lx: lx = x
                if x > rx: rx = x
                if x < left_body: left_body = x
                if x > right_body: right_body = x
        
        pct_row = non_bg_count / w
        row_stats.append((y, non_bg_count, lx, rx, pct_row))
        if top_head is None and pct_row >= 0.04:
            top_head = y
        if pct_row >= 0.04:
            bottom_body = y

    if top_head is None:
        top_head = int(h * 0.05)
    if bottom_body is None:
        bottom_body = h

    # Shoulder detection:
    head_height_estimate = int((bottom_body - top_head) * 0.28)
    min_search_y = top_head + int(head_height_estimate * 0.7)
    
    max_w = max([(rx - lx) for _, cnt, lx, rx, _ in row_stats if rx > lx] or [w])
    shoulder_y = None
    
    for y in range(min_search_y, min(bottom_body, top_head + int((bottom_body - top_head) * 0.65))):
        cur_w = row_stats[y][3] - row_stats[y][2] if row_stats[y][3] > row_stats[y][2] else 0
        prev_rows = [row_stats[py][3] - row_stats[py][2] for py in range(max(top_head, y - 10), y) if row_stats[py][3] > row_stats[py][2]]
        avg_prev_w = sum(prev_rows) / len(prev_rows) if prev_rows else cur_w
        
        if avg_prev_w > 0 and cur_w >= 1.25 * avg_prev_w and cur_w >= 0.45 * max_w:
            shoulder_y = y
            break
        if cur_w >= 0.60 * max_w and shoulder_y is None:
            shoulder_y = y
            break

    if shoulder_y is None:
        shoulder_y = top_head + int((bottom_body - top_head) * 0.35)

    head_to_shoulder = max(50, shoulder_y - top_head)

    return {
        "width": w,
        "height": h,
        "top_head": top_head,
        "shoulder_y": shoulder_y,
        "head_to_shoulder": head_to_shoulder,
        "bottom_body": bottom_body,
        "subject_width": right_body - left_body
    }

def process_image(src_path, dest_path):
    try:
        with Image.open(src_path) as orig_img:
            orig_rgba = orig_img.convert('RGBA')
            meta = detect_head_and_shoulders(orig_rgba)
            
            # Avoid extreme upscaling (> 1.8x) or extreme downscaling (< 0.7x)
            scale = TARGET_H_TO_S / meta['head_to_shoulder']
            scale = max(0.65, min(1.85, scale))
            
            new_w = int(meta['width'] * scale)
            new_h = int(meta['height'] * scale)
            
            resized = orig_rgba.resize((new_w, new_h), Image.Resampling.LANCZOS)
            
            scaled_top_head = int(meta['top_head'] * scale)
            paste_y = TARGET_TOP_HEAD - scaled_top_head
            paste_x = (TARGET_WIDTH - new_w) // 2
            
            canvas = Image.new('RGBA', (TARGET_WIDTH, TARGET_HEIGHT), (255, 255, 255, 0))
            canvas.paste(resized, (paste_x, paste_y), resized)
            
            canvas.save(dest_path, 'WEBP', quality=95)
            
            return {
                "success": True,
                "orig_w": meta['width'],
                "orig_h": meta['height'],
                "top_head": meta['top_head'],
                "shoulder_y": meta['shoulder_y'],
                "h_to_s": meta['head_to_shoulder'],
                "scale": round(scale, 3),
                "dest_file": os.path.basename(dest_path)
            }
    except Exception as e:
        return {"success": False, "error": str(e)}

def main():
    report_data = []
    failed_files = []
    
    # Process all image files in portraits folder
    valid_exts = ('.webp', '.png', '.jpg', '.jpeg')
    files = [f for f in sorted(os.listdir(input_dir)) if f.lower().endswith(valid_exts)]
    
    print(f"Starting batch normalization of {len(files)} portraits...")
    print(f"Target Canvas: {TARGET_WIDTH}x{TARGET_HEIGHT} | Target Head Y: {TARGET_TOP_HEAD}px (8%) | Target H-to-S: {TARGET_H_TO_S}px\n")
    
    for filename in files:
        # Skip avatar placeholders, but process male-demi and female-demi
        if 'consultant-avatar' in filename or 'default-avatar' in filename:
            continue
            
        src = os.path.join(input_dir, filename)
        dest_filename = os.path.splitext(filename)[0] + '.webp'
        dest = os.path.join(output_dir, dest_filename)
        
        res = process_image(src, dest)
        if res['success']:
            report_data.append((filename, res))
        else:
            failed_files.append((filename, res.get('error')))

    print(f"Successfully normalized {len(report_data)} doctor portraits to {output_dir}")
    if failed_files:
        print(f"WARNING: {len(failed_files)} files failed head detection / processing:")
        for f, err in failed_files:
            print(f"  {f}: {err}")
    else:
        print("Zero failures! All portraits normalized successfully.")

    # Save audit report json for REPORT.md
    with open('d:/raazi/raazi-platform/scripts/normalization_audit.json', 'w', encoding='utf-8') as f:
        json.dump({
            "target": {"width": TARGET_WIDTH, "height": TARGET_HEIGHT, "top_head": TARGET_TOP_HEAD, "h_to_s": TARGET_H_TO_S},
            "total_processed": len(report_data),
            "failures": failed_files,
            "items": report_data
        }, f, indent=2)

if __name__ == '__main__':
    main()

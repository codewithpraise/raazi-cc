import glob, os

files = glob.glob('d:/raazi/**/*', recursive=True)
for f in files:
    name = os.path.basename(f).lower()
    if 'hidayat' in name or 'sehar' in name:
        print(f"Found file: {f}")

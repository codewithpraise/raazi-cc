import os

chunks_dir = r"D:\raazi\raazi-platform\out\_next\static\chunks"
files = os.listdir(chunks_dir)

for prefix in ["main-app", "webpack", "global-error", "4217", "600", "792", "2704", "111"]:
    matches = [f for f in files if f.startswith(prefix)]
    print(f"Prefix '{prefix}': {matches}")

app_dir = os.path.join(chunks_dir, "app")
if os.path.exists(app_dir):
    print("Files in app/:", os.listdir(app_dir)[:10])

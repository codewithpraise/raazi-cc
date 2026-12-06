import os, re, json

rootDir = r"D:\raazi\raazi-platform"
nextDir = os.path.join(rootDir, ".next")

print("=== CSS FILES IN .NEXT/STATIC/CSS ===")
cssDir = os.path.join(nextDir, "static", "css")
if os.path.exists(cssDir):
    for f in os.listdir(cssDir):
        size = os.path.getsize(os.path.join(cssDir, f)) if os.path.isfile(os.path.join(cssDir, f)) else 0
        print(f"  {f} ({size:,} bytes)")

print("\n=== CHECKING NEXT.JS MANIFESTS ===")
for mf in ["subresource-integrity-manifest.json", "build-manifest.json", "app-build-manifest.json"]:
    mf_path = os.path.join(nextDir, mf)
    if os.path.exists(mf_path):
        with open(mf_path, "r", encoding="utf-8") as fp:
            data = json.load(fp)
        print(f"\n--- {mf} ---")
        if mf == "app-build-manifest.json":
            pages = data.get("pages", {})
            for p, chunks in list(pages.items())[:15]:
                css_chunks = [c for c in chunks if c.endswith(".css")]
                print(f"  {p}: {css_chunks}")
        elif mf == "build-manifest.json":
            pages = data.get("pages", {})
            for p, chunks in list(pages.items())[:10]:
                css_chunks = [c for c in chunks if c.endswith(".css")]
                print(f"  {p}: {css_chunks}")

print("\n=== CHECKING HTML FILES IN .NEXT/SERVER/APP ===")
serverApp = os.path.join(nextDir, "server", "app")
for root, dirs, files in os.walk(serverApp):
    for f in files:
        if f.endswith(".html"):
            p = os.path.join(root, f)
            with open(p, "r", encoding="utf-8") as fp:
                c = fp.read()
            css_matches = re.findall(r'<link[^>]+href=["\']([^"\']+\.css[^"\']*)["\'][^>]*>', c)
            rel = os.path.relpath(p, serverApp)
            print(f"  {rel}: {css_matches}")

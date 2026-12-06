import http.server
import socketserver
import threading
import time
from playwright.sync_api import sync_playwright

PORT = 8085
Handler = http.server.SimpleHTTPRequestHandler
Handler.directory = r"D:\raazi\raazi-platform\out"

httpd = socketserver.TCPServer(("", PORT), Handler)
t = threading.Thread(target=httpd.serve_forever)
t.daemon = True
t.start()

time.sleep(1)

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 1200})
    
    console_errors = []
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda err: console_errors.append(str(err)))

    page.goto(f"http://localhost:{PORT}/feedback.html", wait_until="networkidle")
    page.screenshot(path="scratch/http_local_feedback.png", full_page=True)
    
    has_notice = page.evaluate("() => document.body.innerText.includes('System Notice')")
    print("Has System Notice on local HTTP:", has_notice)
    print("Console errors:", console_errors)
    browser.close()

httpd.shutdown()

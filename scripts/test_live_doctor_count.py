import urllib.request, json, hmac, hashlib, base64, time

secret = os.environ.get("PAYLOAD_SECRET", "")
header = {"alg": "HS256", "typ": "JWT"}
payload = {
    "sub": "1",
    "name": "Admin",
    "email": "admin@alkhidmatraazi.com",
    "role": "super_admin",
    "iat": int(time.time()),
    "exp": int(time.time()) + 86400 * 30
}

def b64url(data):
    return base64.urlsafe_b64encode(json.dumps(data).encode()).rstrip(b'=').decode()

h_b64 = b64url(header)
p_b64 = b64url(payload)
sig = hmac.new(secret.encode(), f"{h_b64}.{p_b64}".encode(), hashlib.sha256).digest()
s_b64 = base64.urlsafe_b64encode(sig).rstrip(b'=').decode()
jwt_token = f"{h_b64}.{p_b64}.{s_b64}"

print("=== CHECKING LIVE PUBLIC DOCTORS ===")
try:
    req = urllib.request.Request("https://alkhidmatraazi.com/api/public/doctors")
    with urllib.request.urlopen(req, timeout=10) as resp:
        pub = json.loads(resp.read().decode())
        print(f"Public doctors count: {len(pub) if isinstance(pub, list) else pub.get('total')}")
        if isinstance(pub, list):
            print("First 3 public doctors:", [d.get("name") for d in pub[:3]])
except Exception as e:
    print("Error fetching public doctors:", e)

print("\n=== CHECKING LIVE ADMIN SCHEDULE DOCTORS ===")
try:
    req = urllib.request.Request("https://alkhidmatraazi.com/api/admin/schedule/doctors", headers={
        "Authorization": f"Bearer {jwt_token}",
        "X-Staff-Auth-Key": "raazi_staff_secret_2026_operations_auth"
    })
    with urllib.request.urlopen(req, timeout=10) as resp:
        adm = json.loads(resp.read().decode())
        docs = adm.get("doctors", [])
        print(f"Admin doctors count: {len(docs)}")
        print("First 5 admin doctors:", [d.get("name") for d in docs[:5]])
        print("Departments count:", len(adm.get("departments", [])))
        print("Specialties count:", len(adm.get("specialties", [])))
except Exception as e:
    print("Error fetching admin doctors:", e)

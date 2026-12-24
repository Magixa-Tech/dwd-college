# -*- coding: utf-8 -*-
"""Create the Supabase project (if needed), apply schema+seed, create demo auth users,
then prove tenant isolation with a real signed-in user."""
import json, os, sys, time, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOKEN = open("/home/sandbox/.vault/supabase-access-token-dwd-demo-965d7e/password").read().strip()
DB_PASS = open("/tmp/sbpass.txt").read().strip()
ORG_SLUG = "drswbrivcneybnwcyoir"   # DWD
NAME = "dwd-college"
PASSWORD = "DwdDemo#2026"

def api(url, data=None, method="GET", token=None, base="https://api.supabase.com"):
    body = json.dumps(data).encode() if data is not None else None
    headers = {"Authorization": "Bearer " + (token or TOKEN), "Content-Type": "application/json", "User-Agent": "x"}
    req = urllib.request.Request(base + url, data=body, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            raw = r.read().decode()
            return r.status, (json.loads(raw) if raw.strip() else {})
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:500]

def find_project():
    s, d = api("/v1/projects")
    if isinstance(d, list):
        for p in d:
            if p["name"] == NAME:
                return p
    return None

proj = find_project()
if not proj:
    print("creating project in", ORG_SLUG)
    s, d = api("/v1/projects", {"organization_slug": ORG_SLUG, "name": NAME, "db_pass": DB_PASS,
                                "region": "eu-central-1", "plan": "free"}, "POST")
    print("create:", s, str(d)[:400])
    if s not in (200, 201):
        sys.exit(1)
    proj = d
REF = proj["ref"]
print("project ref:", REF)

for i in range(60):
    s, d = api("/v1/projects/" + REF)
    st = d.get("status") if isinstance(d, dict) else "?"
    print("status:", st)
    if st == "ACTIVE_HEALTHY":
        break
    time.sleep(10)
else:
    sys.exit("project did not become healthy")

s, keys = api("/v1/projects/%s/api-keys?reveal=true" % REF)
if isinstance(keys, list):
    anon = next((k["api_key"] for k in keys if k.get("name") == "anon"), None)
    service = next((k["api_key"] for k in keys if k.get("name") == "service_role"), None)
else:
    print("keys error", s, keys); sys.exit(1)
print("anon key:", (anon or "")[:12] + "...", "service:", bool(service))

def run_sql(sql, label):
    s, d = api("/v1/projects/%s/database/query" % REF, {"query": sql}, "POST")
    print(label, s, str(d)[:200])
    return s, d

schema = open(os.path.join(ROOT, "supabase", "schema.sql"), encoding="utf-8").read()
run_sql(schema, "schema:")

seed_json = json.load(open(os.path.join(ROOT, "tools", "seed.json"), encoding="utf-8"))
URL = "https://%s.supabase.co" % REF

def create_user(uid, email):
    s, d = api("/auth/v1/admin/users", {"id": uid, "email": email, "password": PASSWORD,
                                       "email_confirm": True}, "POST", token=service, base=URL)
    return s, d

ok = 0
for p in seed_json["doctors"] + seed_json["students"]:
    s, d = create_user(p["id"], p["email"])
    if s in (200, 201):
        ok += 1
    elif s == 422 and "already" in str(d).lower():
        ok += 1
    else:
        print("user fail", p["email"], s, str(d)[:160])
print("auth users created:", ok, "of", len(seed_json["doctors"]) + len(seed_json["students"]))

seed = open(os.path.join(ROOT, "supabase", "seed.sql"), encoding="utf-8").read()
s, d = run_sql(seed, "seed:")
print("seed done")

# ---------------- proof of isolation ----------------
s, tok = api("/auth/v1/token?grant_type=password", {"email": "s001@dwd.demo", "password": PASSWORD},
             "POST", token=anon, base=URL)
if s != 200:
    print("login failed", s, tok); sys.exit(1)
jwt = tok["access_token"]
print("signed in as s001@dwd.demo")

def rest(path):
    s, d = api(path, token=jwt, base=URL)
    return d

mine = rest("/rest/v1/profiles?select=full_name,college_id")
print("my profile rows:", mine)
other = rest("/rest/v1/courses?select=code,college_id")
print("courses visible:", other)
leak = rest("/rest/v1/profiles?select=full_name,college_id&college_id=eq.engineering")
print("cross-college profiles (expect []):", leak)
leak2 = rest("/rest/v1/submissions?select=id,college_id&college_id=eq.business&limit=5")
print("cross-college submissions (expect []):", leak2)
leak3 = rest("/rest/v1/attendance_records?select=session_id,college_id&college_id=eq.engineering&limit=5")
print("cross-college attendance (expect []):", leak3)

json.dump({"ref": REF, "url": URL, "anon": anon, "service": service},
          open("/tmp/supabase-creds.json", "w"))
print("saved /tmp/supabase-creds.json")

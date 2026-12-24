# -*- coding: utf-8 -*-
"""Apply demo_* schema + seed to the existing DWD project, create demo auth users,
then prove row-level tenant isolation with a real signed-in user."""
import json, os, sys, urllib.request, urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOKEN = open("/home/sandbox/.vault/supabase-access-token-dwd-demo-965d7e/password").read().strip()
REF = "suziirfasrahhaqffymz"
URL = "https://%s.supabase.co" % REF
PASSWORD = "DwdDemo#2026"

def api(path, data=None, method="GET", token=None, base="https://api.supabase.com", apikey=None):
    body = json.dumps(data).encode() if data is not None else None
    headers = {"Authorization": "Bearer " + (token or TOKEN),
               "Content-Type": "application/json", "User-Agent": "x"}
    if apikey:
        headers["apikey"] = apikey
    req = urllib.request.Request(base + path, data=body, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            raw = r.read().decode()
            return r.status, (json.loads(raw) if raw.strip() else {})
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:600]

def sql(query, label=""):
    s, d = api("/v1/projects/%s/database/query" % REF, {"query": query}, "POST")
    if label: print(label, s, str(d)[:160])
    return s, d

s, keys = api("/v1/projects/%s/api-keys?reveal=true" % REF)
if s != 200 or not isinstance(keys, list):
    print("keys error", s, keys); sys.exit(1)
anon = next(k["api_key"] for k in keys if k.get("name") == "anon")
service = next(k["api_key"] for k in keys if k.get("name") == "service_role")
print("keys ok")

schema = open(os.path.join(ROOT, "supabase", "demo_schema.sql"), encoding="utf-8").read()
s, d = sql(schema, "schema:")
if s not in (200, 201): sys.exit("schema failed")

seed_json = json.load(open(os.path.join(ROOT, "tools", "seed.json"), encoding="utf-8"))
people = seed_json["doctors"] + seed_json["students"]
created = 0
for p in people:
    st, d = api("/auth/v1/admin/users", {"id": p["id"], "email": p["email"], "password": PASSWORD,
                                         "email_confirm": True}, "POST", token=service, base=URL, apikey=anon)
    if st in (200, 201): created += 1
    elif st == 422 and ("already" in str(d).lower() or "exists" in str(d).lower()): created += 1
    else: print("user fail", p["email"], st, str(d)[:140])
print("auth users ready:", created, "/", len(people))

seed = open(os.path.join(ROOT, "supabase", "demo_seed.sql"), encoding="utf-8").read()
s, d = sql(seed, "seed:")
if s not in (200, 201): sys.exit("seed failed")

s, d = sql("""select 'demo_profiles' t, count(*) n from demo_profiles
 union all select 'demo_courses', count(*) from demo_courses
 union all select 'demo_assignments', count(*) from demo_assignments
 union all select 'demo_submissions', count(*) from demo_submissions
 union all select 'demo_sessions', count(*) from demo_sessions
 union all select 'demo_attendance', count(*) from demo_attendance""")
print("rowcounts:", json.dumps(d, ensure_ascii=False))

def login(email):
    s, d = api("/auth/v1/token?grant_type=password", {"email": email, "password": PASSWORD},
               "POST", token=anon, base=URL, apikey=anon)
    return d.get("access_token") if isinstance(d, dict) else None

def rest(path, jwt):
    s, d = api(path, token=jwt, base=URL, apikey=anon)
    return d

for who, email in [("student-computing", "s001@dwd.demo"), ("doctor-computing", "d001@dwd.demo")]:
    jwt = login(email)
    if not jwt:
        print(who, "login failed"); continue
    print("\n--- signed in as", who, email)
    print(" my profile:", rest("/rest/v1/demo_profiles?select=full_name,college_id", jwt))
    print(" my courses:", [c["code"] + "/" + c["college_id"] for c in (rest("/rest/v1/demo_courses?select=code,college_id", jwt) or [])])
    print(" cross-college profiles(engineering) ->", rest("/rest/v1/demo_profiles?select=full_name,college_id&college_id=eq.engineering", jwt))
    print(" cross-college courses(engineering) ->", rest("/rest/v1/demo_courses?select=code,college_id&college_id=eq.engineering", jwt))
    print(" cross-college submissions(business) ->", rest("/rest/v1/demo_submissions?select=id,college_id&college_id=eq.business&limit=3", jwt))
    print(" cross-college attendance(engineering) ->", rest("/rest/v1/demo_attendance?select=session_id,college_id&college_id=eq.engineering&limit=3", jwt))

s, d = sql("select college_id, count(*) n from demo_profiles group by 1 order by 1")
print("\nprofiles per college:", json.dumps(d, ensure_ascii=False))
json.dump({"url": URL, "ref": REF, "anon": anon}, open("/tmp/supabase-demo.json", "w"))
print("saved creds")

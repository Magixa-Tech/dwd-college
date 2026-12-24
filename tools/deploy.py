# -*- coding: utf-8 -*-
"""Deploy the static site to Vercel through the REST API (inline files)."""
import base64, json, os, sys, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOKEN = open("/home/sandbox/.vault/vercel-token-6060-account-dwd-vercel-9b9a22/password").read().strip()
NAME = "dwd-college"

def api(path, data=None, method="GET", host="https://api.vercel.com"):
    req = urllib.request.Request(host + path, data=json.dumps(data).encode() if data is not None else None,
                                 method=method, headers={"Authorization": "Bearer " + TOKEN,
                                                         "Content-Type": "application/json", "User-Agent": "x"})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.status, json.loads(r.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:600]

SKIP_DIRS = {".git", "node_modules", "tools", "supabase"}
files = []
for dirpath, dirnames, filenames in os.walk(ROOT):
    dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
    for fn in filenames:
        full = os.path.join(dirpath, fn)
        rel = os.path.relpath(full, ROOT).replace(os.sep, "/")
        files.append({"file": rel, "data": base64.b64encode(open(full, "rb").read()).decode(), "encoding": "base64"})
files.sort(key=lambda x: x["file"])
print("files:", len(files))

body = {"name": NAME, "project": NAME, "target": "production", "files": files,
        "projectSettings": {"framework": None, "buildCommand": None, "outputDirectory": None, "installCommand": None}}
s, r = api("/v13/deployments?forceNew=1", body, "POST")
print("create:", s)
if s not in (200, 201):
    print(r); sys.exit(1)
dep = r
print("id:", dep.get("id"), "url:", dep.get("url"))

for i in range(40):
    time.sleep(5)
    s2, d = api("/v13/deployments/" + dep["id"])
    state = d.get("readyState") or d.get("status")
    print("state:", state)
    if state in ("READY", "ERROR", "CANCELED"):
        print(json.dumps({"url": "https://" + d.get("url", ""), "state": state,
                          "alias": d.get("alias", []), "error": d.get("errorMessage")}, ensure_ascii=False))
        break

# -*- coding: utf-8 -*-
"""Push the site to GitHub through the Git Data API (no git remote needed)."""
import base64, json, os, sys, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OWNER, REPO = "Magixa-Tech", "dwd-college"
TOKEN = open("/home/sandbox/.vault/github-classic-token-drive-archive-exp-jan-2-2027-80d1a4/password").read().strip()
MSG = sys.argv[1] if len(sys.argv) > 1 else "Update site"

def api(path, data=None, method="GET"):
    url = "https://api.github.com" + path
    body = json.dumps(data).encode() if data is not None else None
    req = urllib.request.Request(url, data=body, method=method, headers={
        "Authorization": "Bearer " + TOKEN,
        "Accept": "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": "magixa-dwd",
    })
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        print("HTTP", e.code, e.read().decode()[:400]); raise

SKIP_DIRS = {".git", "node_modules"}
SKIP_FILES = {"tools/seed.json"}

files = []
for dirpath, dirnames, filenames in os.walk(ROOT):
    dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
    for fn in filenames:
        full = os.path.join(dirpath, fn)
        rel = os.path.relpath(full, ROOT).replace(os.sep, "/")
        if rel in SKIP_FILES:
            continue
        files.append((rel, full))
files.sort()

tree = []
for rel, full in files:
    data = open(full, "rb").read()
    blob = api("/repos/%s/%s/git/blobs" % (OWNER, REPO),
               {"content": base64.b64encode(data).decode(), "encoding": "base64"}, "POST")
    tree.append({"path": rel, "mode": "100644", "type": "blob", "sha": blob["sha"]})
    print("blob", rel, len(data))

new_tree = api("/repos/%s/%s/git/trees" % (OWNER, REPO), {"tree": tree}, "POST")

parents = []
try:
    ref = api("/repos/%s/%s/git/ref/heads/main" % (OWNER, REPO))
    parents = [ref["object"]["sha"]]
except Exception:
    pass

commit = api("/repos/%s/%s/git/commits" % (OWNER, REPO),
             {"message": MSG, "tree": new_tree["sha"], "parents": parents}, "POST")

if parents:
    api("/repos/%s/%s/git/refs/heads/main" % (OWNER, REPO), {"sha": commit["sha"], "force": True}, "PATCH")
else:
    api("/repos/%s/%s/git/refs" % (OWNER, REPO), {"ref": "refs/heads/main", "sha": commit["sha"]}, "POST")

print("COMMIT", commit["sha"], commit["html_url"])

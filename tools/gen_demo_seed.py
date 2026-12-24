# -*- coding: utf-8 -*-
"""Emit supabase/demo_seed.sql (demo_* tables) from tools/seed.json."""
import json, io, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(io.open(os.path.join(ROOT, "tools", "seed.json"), encoding="utf-8"))

def q(v):
    if v is None: return "NULL"
    if isinstance(v, (int, float)): return str(v)
    return "'" + str(v).replace("'", "''") + "'"

course_col = {c["id"]: c["college"] for c in d["courses"]}
assign_col = {a["id"]: course_col[a["course_id"]] for a in d["assignments"]}
sess_col = {x["id"]: course_col[x["course_id"]] for x in d["sessions"]}

L = ["-- demo data (fictional) for the demo_* tables", "begin;"]
for c in d["meta"]["colleges"]:
    L.append("insert into demo_colleges (id,name_ar,name_en,color,tagline) values (%s,%s,%s,%s,%s) on conflict do nothing;"
             % (q(c["id"]), q(c["name"]), q(c["en"]), q(c["color"]), q(c["tagline"])))
for p in d["meta"]["programs"]:
    L.append("insert into demo_programs (id,college_id,name_ar) values (%s,%s,%s) on conflict do nothing;"
             % (q(p["id"]), q(p["college"]), q(p["name"])))
for x in d["doctors"]:
    L.append("insert into demo_profiles (id,full_name,role,college_id,title,email,initials,color) values (%s,%s,'doctor',%s,%s,%s,%s,%s) on conflict do nothing;"
             % (q(x["id"]), q(x["name"]), q(x["college"]), q(x["title"]), q(x["email"]), q(x["initials"]), q(x["color"])))
for x in d["students"]:
    L.append("insert into demo_profiles (id,full_name,role,college_id,program_id,level,student_no,email,initials,color,gpa) values (%s,%s,'student',%s,%s,%s,%s,%s,%s,%s,%s) on conflict do nothing;"
             % (q(x["id"]), q(x["name"]), q(x["college"]), q(x["program"]), x["level"], q(x["student_no"]), q(x["email"]), q(x["initials"]), q(x["color"]), x["gpa"]))
for x in d["courses"]:
    L.append("insert into demo_courses (id,college_id,code,name_ar,doctor_id,credits,level,room,day,slot) values (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) on conflict do nothing;"
             % (q(x["id"]), q(x["college"]), q(x["code"]), q(x["name"]), q(x["doctor_id"]), x["credits"], x["level"], q(x["room"]), q(x["day"]), q(x["slot"])))
for x in d["enrollments"]:
    L.append("insert into demo_enrollments (college_id,student_id,course_id) values (%s,%s,%s) on conflict do nothing;"
             % (q(course_col[x["course_id"]]), q(x["student_id"]), q(x["course_id"])))
for x in d["assignments"]:
    L.append("insert into demo_assignments (id,college_id,course_id,title,kind,due_at,max_score) values (%s,%s,%s,%s,%s,%s,%s) on conflict do nothing;"
             % (q(x["id"]), q(assign_col[x["id"]]), q(x["course_id"]), q(x["title"]), q(x["kind"]), q(x["due_at"]), x["max_score"]))
for x in d["submissions"]:
    L.append("insert into demo_submissions (id,college_id,assignment_id,student_id,score,status) values (%s,%s,%s,%s,%s,%s) on conflict do nothing;"
             % (q(x["id"]), q(assign_col[x["assignment_id"]]), q(x["assignment_id"]), q(x["student_id"]), x["score"], q(x["status"])))
for x in d["sessions"]:
    L.append("insert into demo_sessions (id,college_id,course_id,session_date,opens_at,closes_at,radius_m) values (%s,%s,%s,%s,%s,%s,%s) on conflict do nothing;"
             % (q(x["id"]), q(sess_col[x["id"]]), q(x["course_id"]), q(x["date"]), q(x["opens_at"]), q(x["closes_at"]), x["radius_m"]))
for x in d["attendance"]:
    L.append("insert into demo_attendance (college_id,session_id,student_id,status,distance_m) values (%s,%s,%s,%s,%s) on conflict do nothing;"
             % (q(sess_col[x["session_id"]]), q(x["session_id"]), q(x["student_id"]), q(x["status"]), q(x["distance_m"])))
for x in d["announcements"]:
    L.append("insert into demo_announcements (id,college_id,title,body,created_at) values (%s,%s,%s,%s,%s) on conflict do nothing;"
             % (q(x["id"]), q(x["college"]), q(x["title"]), q(x["body"]), q(x["created_at"])))
L.append("commit;")
io.open(os.path.join(ROOT, "supabase", "demo_seed.sql"), "w", encoding="utf-8").write("\n".join(L) + "\n")
print("demo_seed.sql written:", len(L) - 2, "statements")
print("sessions", len(d["sessions"]), "attendance", len(d["attendance"]), "submissions", len(d["submissions"]))

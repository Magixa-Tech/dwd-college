#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Builds the demo dataset for the DWD college demo site.

Everything here is fictional: names, numbers, grades. Output:
  assets/js/seed.js   (window.DWD_SEED = {...})
  supabase/seed.sql   (INSERT statements, deterministic UUIDs)
"""
import json, random, uuid, datetime, os

random.seed(20261224)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

NS = uuid.UUID("6f1c2b3a-0000-4000-8000-000000000000")
def uid(key: str) -> str:
    return str(uuid.uuid5(NS, key))

COLLEGES = [
    {"id": "computing", "name": "كلية الحاسبات وتكنولوجيا المعلومات", "short": "الحاسبات",
     "en": "College of Computing & Information Technology", "color": "#3B82F6", "icon": "cpu",
     "tagline": "برمجيات، بيانات، وأمن سيبراني",
     "desc": "الكلية اللي بتخرّج مهندسي برمجيات ومحللي بيانات ومتخصصي أمن معلومات، بمعامل حديثة ومناهج مبنية على مشاريع حقيقية."},
    {"id": "engineering", "name": "كلية الهندسة", "short": "الهندسة",
     "en": "College of Engineering", "color": "#F59E0B", "icon": "gear",
     "tagline": "مدني، ميكانيكا، وكهرباء",
     "desc": "أقسام الهندسة المدنية والميكانيكية والكهربائية، بتدريب عملي في ورش ومعامل مجهزة وربط مباشر بسوق العمل."},
    {"id": "business", "name": "كلية إدارة الأعمال", "short": "إدارة الأعمال",
     "en": "College of Business Administration", "color": "#10B981", "icon": "chart",
     "tagline": "محاسبة، إدارة، وتسويق",
     "desc": "برامج المحاسبة وإدارة الأعمال والتسويق، بدراسات حالة وشراكات مع شركات لتدريب الطلاب قبل التخرج."},
]

PROGRAMS = [
    {"id": "cs", "college": "computing", "name": "علوم الحاسب"},
    {"id": "se", "college": "computing", "name": "هندسة البرمجيات"},
    {"id": "cy", "college": "computing", "name": "الأمن السيبراني"},
    {"id": "ai", "college": "computing", "name": "الذكاء الاصطناعي"},
    {"id": "civ", "college": "engineering", "name": "الهندسة المدنية"},
    {"id": "mec", "college": "engineering", "name": "الهندسة الميكانيكية"},
    {"id": "ele", "college": "engineering", "name": "الهندسة الكهربائية"},
    {"id": "acc", "college": "business", "name": "المحاسبة"},
    {"id": "bua", "college": "business", "name": "إدارة الأعمال"},
    {"id": "mkt", "college": "business", "name": "التسويق"},
]

DOCTOR_NAMES = [
    ("أحمد", "سامي"), ("منى", "عبد الرحمن"), ("خالد", "الشريف"), ("هالة", "منصور"),
    ("مصطفى", "كامل"), ("رانيا", "فؤاد"), ("طارق", "زكي"), ("سارة", "الجندي"),
    ("عمرو", "حسن"), ("نهى", "إبراهيم"), ("شريف", "عاطف"), ("دينا", "مرسي"),
    ("وليد", "سعيد"), ("ياسمين", "طه"),
]
DOCTOR_BY_COLLEGE = {"computing": 6, "engineering": 4, "business": 4}

FIRST_M = ["محمد", "أحمد", "عمر", "يوسف", "كريم", "مصطفى", "زياد", "أنس", "مروان", "طه",
           "عبد الرحمن", "حسام", "أيمن", "سيف", "إسلام", "بسام", "نادر", "شادي"]
FIRST_F = ["مريم", "سلمى", "نور", "حبيبة", "فاطمة", "جنى", "دعاء", "آية", "روان", "هنا",
           "لمار", "شهد", "ملك", "رنا", "إيمان", "بسنت"]
LAST = ["عبد الله", "السيد", "حسن", "الطيب", "فهمي", "شعبان", "العشري", "منصور", "سالم",
        "الجوهري", "بدر", "النجار", "الشامي", "زهران", "قنديل", "عبد المقصود", "الصياد",
        "الحديدي", "مرزوق", "أبو زيد", "الخولي", "راضي", "سليمان", "عوض"]

AVATAR_COLORS = ["#3B82F6", "#6366F1", "#8B5CF6", "#EC4899", "#F97316", "#F59E0B",
                 "#10B981", "#14B8A6", "#0EA5E9", "#EF4444"]

def initials(name: str) -> str:
    parts = [p for p in name.split() if p]
    return (parts[0][0] + (parts[1][0] if len(parts) > 1 else "")).strip()

def email_for(name: str, role: str, n: int) -> str:
    local = {"student": "s", "doctor": "d"}[role] + f"{n:03d}"
    return f"{local}@dwd.demo"

# ---------- doctors ----------
doctors = []
di = 0
for c in COLLEGES:
    for _ in range(DOCTOR_BY_COLLEGE[c["id"]]):
        f, l = DOCTOR_NAMES[di % len(DOCTOR_NAMES)]
        di += 1
        full = f"{f} {l}"
        doctors.append({
            "id": uid(f"doctor:{di}"),
            "role": "doctor",
            "name": f"د. {full}",
            "title": random.choice(["أستاذ مساعد", "أستاذ", "مدرس", "أستاذ مشارك"]),
            "college": c["id"],
            "email": email_for(full, "doctor", di),
            "initials": initials(full),
            "color": AVATAR_COLORS[di % len(AVATAR_COLORS)],
        })

# ---------- courses ----------
COURSE_DEFS = {
    "computing": [
        ("CS201", "هياكل البيانات والخوارزميات", 3, 2),
        ("CS202", "قواعد البيانات", 3, 2),
        ("SE301", "هندسة البرمجيات", 3, 3),
        ("CY302", "أمن الشبكات", 3, 3),
        ("AI401", "تعلّم الآلة", 3, 4),
        ("WEB101", "تطوير الويب", 2, 1),
        ("OS210", "نظم التشغيل", 3, 2),
        ("MATH150", "رياضيات متقطعة", 3, 1),
    ],
    "engineering": [
        ("CIV201", "ميكانيكا المواد", 3, 2),
        ("CIV310", "تحليل إنشائي", 3, 3),
        ("MEC220", "الديناميكا الحرارية", 3, 2),
        ("ELE230", "الدوائر الكهربائية", 3, 2),
        ("ENG150", "رسم هندسي", 2, 1),
    ],
    "business": [
        ("ACC101", "مبادئ المحاسبة", 3, 1),
        ("ACC210", "محاسبة التكاليف", 3, 2),
        ("BUA230", "إدارة المشروعات", 3, 2),
        ("MKT201", "أساسيات التسويق", 3, 2),
        ("FIN310", "الإدارة المالية", 3, 3),
    ],
}
ROOMS = ["قاعة 101", "قاعة 102", "معمل 3", "معمل 4", "قاعة 205", "مدرج أ", "مدرج ب"]
DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس"]
SLOTS = ["8:30 – 10:00", "10:15 – 11:45", "12:00 – 1:30", "2:00 – 3:30"]

# توزيع المواد على الدكاترة: أول دكتور في كل كلية بياخد 3 مواد (عشان بوابة العرض)
DOC_MAP = {
    "computing":   [0, 0, 0, 1, 1, 2, 3, 4],
    "engineering": [0, 0, 1, 1, 2],
    "business":    [0, 0, 1, 1, 2],
}

courses = []
ci = 0
for col, defs in COURSE_DEFS.items():
    col_docs = [d for d in doctors if d["college"] == col]
    mapping = DOC_MAP[col]
    for idx, (code, name, credits, level) in enumerate(defs):
        ci += 1
        doc = col_docs[mapping[idx] % len(col_docs)]
        courses.append({
            "id": uid(f"course:{code}"),
            "code": code,
            "name": name,
            "college": col,
            "doctor_id": doc["id"],
            "credits": credits,
            "level": level,
            "room": random.choice(ROOMS),
            "day": random.choice(DAYS),
            "slot": random.choice(SLOTS),
        })

# ---------- students ----------
STUDENTS_PER = {"computing": 18, "engineering": 11, "business": 11}
students = []
si = 0
for col, count in STUDENTS_PER.items():
    progs = [p["id"] for p in PROGRAMS if p["college"] == col]
    for _ in range(count):
        si += 1
        female = random.random() < 0.5
        full = f"{random.choice(FIRST_F if female else FIRST_M)} {random.choice(LAST)}"
        level = random.choice([1, 2, 3, 4])
        students.append({
            "id": uid(f"student:{si}"),
            "role": "student",
            "name": full,
            "email": email_for(full, "student", si),
            "college": col,
            "program": random.choice(progs),
            "level": level,
            "student_no": f"2024{si:04d}",
            "gpa": round(random.uniform(2.35, 3.94), 2),
            "initials": initials(full),
            "color": AVATAR_COLORS[si % len(AVATAR_COLORS)],
        })

# ---------- enrollments ----------
enrollments = []
for s in students:
    pool = [c for c in courses if c["college"] == s["college"]]
    pick = random.sample(pool, min(4, len(pool)))
    for c in pick:
        enrollments.append({"student_id": s["id"], "course_id": c["id"]})

# ---------- assignments ----------
today = datetime.date(2026, 12, 24)
ASSIGN_TITLES = {
    "computing": ["مشروع تطبيق ويب", "تكليف قواعد بيانات", "تحليل خوارزمية", "تقرير أمني", "نموذج تعلّم آلي"],
    "engineering": ["تقرير معمل", "لوحة رسم هندسي", "مسألة تحليل إنشائي", "مشروع تصميم"],
    "business": ["دراسة حالة", "قائمة مالية", "خطة تسويق", "بحث إداري"],
}
assignments = []
ai_ = 0
for c in courses:
    titles = ASSIGN_TITLES[c["college"]]
    for k in range(random.choice([2, 3])):
        ai_ += 1
        due = today + datetime.timedelta(days=random.choice([1, 2, 3, 4, 5, 7, 9, 12, 15]) if random.random() < 0.45
                                        else -random.randint(3, 21))
        assignments.append({
            "id": uid(f"assign:{c['code']}:{k}"),
            "course_id": c["id"],
            "title": f"{random.choice(titles)} {k+1}",
            "due_at": due.isoformat() + "T23:59:00",
            "max_score": random.choice([10, 20, 30]),
            "kind": random.choice(["تكليف", "مشروع", "كويز"]),
        })

# ---------- submissions / grades ----------
# كل طالب عنده مادة واحدة "ضعيفة" بنسبة 12% (عشان يبقى فيه رسوب واقعي، مش كل الطلبة شاطرين)
WEAK = {}
for st in students:
    pool = [c for c in courses if c["college"] == st["college"]]
    if pool and random.random() < 0.12:
        WEAK[st["id"]] = random.choice(pool)["id"]

submissions = []
for a in assignments:
    roster = [e["student_id"] for e in enrollments if e["course_id"] == a["course_id"]]
    for sid in roster:
        r = random.random()
        a_due = datetime.date.fromisoformat(a["due_at"][:10])
        if a_due >= today:
            if random.random() < 0.55:
                continue
        elif r < 0.12:
            continue  # not submitted
        if WEAK.get(sid) == a["course_id"]:
            score = round(random.uniform(0.42, 0.56) * a["max_score"], 1)
        else:
            score = round(random.uniform(0.66, 1.0) * a["max_score"], 1)
        submissions.append({
            "id": uid(f"sub:{a['id']}:{sid}"),
            "assignment_id": a["id"],
            "student_id": sid,
            "score": score,
            "status": "مصحّح" if random.random() < 0.82 else "تم التسليم",
        })

# ---------- attendance ----------
sessions = []
records = []
for c in courses:
    for k in range(4):
        d = today - datetime.timedelta(days=7 * k + random.randint(0, 4))
        sid_ = uid(f"session:{c['code']}:{k}")
        sessions.append({
            "id": sid_,
            "course_id": c["id"],
            "date": d.isoformat(),
            "opens_at": d.isoformat() + "T08:30:00",
            "closes_at": d.isoformat() + "T08:45:00",
            "radius_m": 150,
        })
        roster = [e["student_id"] for e in enrollments if e["course_id"] == c["id"]]
        for st in roster:
            if random.random() < 0.38:
                continue  # مش كل الطلبة مسجلين حضور في كل جلسة
            r = random.random()
            if r < 0.78:
                records.append({"session_id": sid_, "student_id": st, "status": "حاضر",
                                "distance_m": random.randint(8, 140)})
            elif r < 0.9:
                records.append({"session_id": sid_, "student_id": st, "status": "متأخر",
                                "distance_m": random.randint(10, 200)})
            else:
                records.append({"session_id": sid_, "student_id": st, "status": "غائب",
                                "distance_m": None})

# ---------- announcements ----------
announcements = [
    {"id": uid("ann:1"), "college": "computing", "title": "فتح باب التسجيل لمشروع التخرج",
     "body": "التسجيل مفتوح لطلاب المستوى الرابع حتى نهاية الشهر. الفرق من 3 إلى 4 طلاب.",
     "created_at": "2026-12-21T09:00:00"},
    {"id": uid("ann:2"), "college": "engineering", "title": "زيارة ميدانية لمشروع إنشائي",
     "body": "الزيارة يوم الثلاثاء الساعة 9 صباحًا، التجمع أمام مبنى الكلية. الحضور إجباري.",
     "created_at": "2026-12-20T13:30:00"},
    {"id": uid("ann:3"), "college": "business", "title": "محاضرة ضيف عن التسويق الرقمي",
     "body": "محاضرة مفتوحة في المدرج الكبير الأربعاء الساعة 12 ظهرًا، بحضور فريق من إحدى الشركات.",
     "created_at": "2026-12-19T11:15:00"},
    {"id": uid("ann:4"), "college": None, "title": "جدول الامتحانات النهائية",
     "body": "تم نشر جدول امتحانات الفصل الحالي في صفحة كل كلية. راجع موادك قبل نهاية الأسبوع.",
     "created_at": "2026-12-18T08:00:00"},
]

# ---------- GPA من الدرجات الفعلية ----------
GRADE_POINT = [(90, 4.0), (85, 3.7), (80, 3.3), (75, 3.0), (70, 2.7), (65, 2.4), (60, 2.0), (0, 0.0)]
ASSIGN_MAX = {a["id"]: a["max_score"] for a in assignments}
ASSIGN_COURSE = {a["id"]: a["course_id"] for a in assignments}
COURSE_CREDITS = {c["id"]: c["credits"] for c in courses}

for st in students:
    per_course = {}
    for sub in submissions:
        if sub["student_id"] != st["id"] or sub["score"] is None:
            continue
        cid = ASSIGN_COURSE[sub["assignment_id"]]
        got, mx = per_course.get(cid, (0.0, 0.0))
        per_course[cid] = (got + sub["score"], mx + ASSIGN_MAX[sub["assignment_id"]])
    total_pts, total_cr = 0.0, 0
    for cid, (got, mx) in per_course.items():
        if not mx:
            continue
        pct = 100.0 * got / mx
        gp = next(g for lim, g in GRADE_POINT if pct >= lim)
        cr = COURSE_CREDITS.get(cid, 3)
        total_pts += gp * cr
        total_cr += cr
    st["gpa"] = round(total_pts / total_cr, 2) if total_cr else 2.0

# ---------- per-student aggregates (for the portal) ----------
def student_stats(sid):
    att = [r for r in records if r["student_id"] == sid]
    present = sum(1 for r in att if r["status"] in ("حاضر", "متأخر"))
    pct = round(100 * present / len(att)) if att else 0
    subs = [x for x in submissions if x["student_id"] == sid and x["status"] == "مصحّح"]
    return {"attendance_pct": pct, "graded": len(subs)}

for s in students:
    st = student_stats(s["id"])
    s["attendance_pct"] = st["attendance_pct"]

seed = {
    "meta": {
        "colleges": COLLEGES,
        "programs": PROGRAMS,
        "generated_at": "2026-12-24",
        "note": "بيانات تجريبية بالكامل — أسماء وأرقام وهمية.",
    },
    "doctors": doctors,
    "students": students,
    "courses": courses,
    "enrollments": enrollments,
    "assignments": assignments,
    "submissions": submissions,
    "sessions": sessions,
    "attendance": records,
    "announcements": announcements,
}

with open(os.path.join(ROOT, "assets", "js", "seed.js"), "w", encoding="utf-8") as f:
    f.write("/* demo dataset — fictional. generated by tools/gen_seed.py */\n")
    f.write("window.DWD_SEED = ")
    json.dump(seed, f, ensure_ascii=False, indent=1)
    f.write(";\n")

with open(os.path.join(ROOT, "tools", "seed.json"), "w", encoding="utf-8") as f:
    json.dump(seed, f, ensure_ascii=False)

def q(v):
    if v is None:
        return "NULL"
    if isinstance(v, (int, float)):
        return str(v)
    return "'" + str(v).replace("'", "''") + "'"

COURSE_COLLEGE = {c["id"]: c["college"] for c in courses}
ASSIGN_COLLEGE = {a["id"]: COURSE_COLLEGE[a["course_id"]] for a in assignments}
SESSION_COLLEGE = {x["id"]: COURSE_COLLEGE[x["course_id"]] for x in sessions}
lines = ["-- demo data (fictional). generated by tools/gen_seed.py", "begin;"]
for c in COLLEGES:
    lines.append(f"insert into colleges (id, name_ar, name_en, color, tagline) values "
                 f"({q(c['id'])}, {q(c['name'])}, {q(c['en'])}, {q(c['color'])}, {q(c['tagline'])});")
for p in PROGRAMS:
    lines.append(f"insert into programs (id, college_id, name_ar) values ({q(p['id'])}, {q(p['college'])}, {q(p['name'])});")
for d in doctors:
    lines.append(f"insert into profiles (id, full_name, role, college_id, title, email, initials, color) values "
                 f"({q(d['id'])}, {q(d['name'])}, 'doctor', {q(d['college'])}, {q(d['title'])}, {q(d['email'])}, {q(d['initials'])}, {q(d['color'])});")
for s in students:
    lines.append(f"insert into profiles (id, full_name, role, college_id, program_id, level, student_no, email, initials, color, gpa) values "
                 f"({q(s['id'])}, {q(s['name'])}, 'student', {q(s['college'])}, {q(s['program'])}, {s['level']}, {q(s['student_no'])}, {q(s['email'])}, {q(s['initials'])}, {q(s['color'])}, {s['gpa']});")
for c in courses:
    lines.append(f"insert into courses (id, college_id, code, name_ar, doctor_id, credits, level, room, day, slot) values "
                 f"({q(c['id'])}, {q(c['college'])}, {q(c['code'])}, {q(c['name'])}, {q(c['doctor_id'])}, {c['credits']}, {c['level']}, {q(c['room'])}, {q(c['day'])}, {q(c['slot'])});")
for e in enrollments:
    lines.append(f"insert into enrollments (college_id, student_id, course_id) values ({q(COURSE_COLLEGE[e['course_id']])}, {q(e['student_id'])}, {q(e['course_id'])}) on conflict do nothing;")
for a in assignments:
    lines.append(f"insert into assignments (id, college_id, course_id, title, kind, due_at, max_score) values "
                 f"({q(a['id'])}, {q(COURSE_COLLEGE[a['course_id']])}, {q(a['course_id'])}, {q(a['title'])}, {q(a['kind'])}, {q(a['due_at'])}, {a['max_score']});")
for s in submissions:
    lines.append(f"insert into submissions (id, college_id, assignment_id, student_id, score, status) values "
                 f"({q(s['id'])}, {q(ASSIGN_COLLEGE[s['assignment_id']])}, {q(s['assignment_id'])}, {q(s['student_id'])}, {s['score']}, {q(s['status'])});")
for s in sessions:
    lines.append(f"insert into attendance_sessions (id, college_id, course_id, session_date, opens_at, closes_at, radius_m) values "
                 f"({q(s['id'])}, {q(COURSE_COLLEGE[s['course_id']])}, {q(s['course_id'])}, {q(s['date'])}, {q(s['opens_at'])}, {q(s['closes_at'])}, {s['radius_m']});")
for r in records:
    lines.append(f"insert into attendance_records (college_id, session_id, student_id, status, distance_m) values "
                 f"({q(SESSION_COLLEGE[r['session_id']])}, {q(r['session_id'])}, {q(r['student_id'])}, {q(r['status'])}, {q(r['distance_m'])});")
for a in announcements:
    lines.append(f"insert into announcements (id, college_id, title, body, created_at) values "
                 f"({q(a['id'])}, {q(a['college'])}, {q(a['title'])}, {q(a['body'])}, {q(a['created_at'])});")
lines.append("commit;")

with open(os.path.join(ROOT, "supabase", "seed.sql"), "w", encoding="utf-8") as f:
    f.write("\n".join(lines) + "\n")

print("students", len(students), "doctors", len(doctors), "courses", len(courses),
      "enroll", len(enrollments), "assign", len(assignments), "subs", len(submissions),
      "sessions", len(sessions), "att", len(records))

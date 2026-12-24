# -*- coding: utf-8 -*-
import os, io
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

TPL = """<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>{short} — DWD</title>
<meta name="description" content="{desc}" />
<link rel="icon" href="../assets/img/favicon.svg" />
<link rel="stylesheet" href="../assets/css/style.css" />
</head>
<body>
<div data-demo-bar></div>
<header data-nav data-root="../"></header>

<section class="hero" style="padding-bottom:10px">
  <div class="wrap">
    <a href="../index.html#colleges" style="color:var(--muted);font-size:13.5px">→ كل الكليات</a>
    <div style="display:flex;align-items:center;gap:16px;margin:18px 0 8px;flex-wrap:wrap">
      <div class="cc-icon" style="--c:{color};margin:0" id="college-icon"></div>
      <h1 class="hero-title" style="font-size:clamp(26px,3.4vw,40px);margin:0" id="college-name"></h1>
    </div>
    <p class="lead" id="college-desc" style="max-width:70ch"></p>
    <div class="stats" style="margin-top:26px">
      <div class="stat"><div class="n" id="s-students">—</div><div class="l">طالب</div></div>
      <div class="stat"><div class="n" id="s-doctors">—</div><div class="l">عضو هيئة تدريس</div></div>
      <div class="stat"><div class="n" id="s-courses">—</div><div class="l">مادة</div></div>
      <div class="stat"><div class="n">4</div><div class="l">سنين دراسية</div></div>
    </div>
  </div>
</section>

<section class="block" style="padding-top:40px">
  <div class="wrap">
    <div class="sec-head reveal"><span class="eyebrow">البرامج</span><h2>برامج الكلية</h2></div>
    <div class="features" id="programs"></div>
  </div>
</section>

<section class="block" style="padding-top:0">
  <div class="wrap">
    <div class="grid-2">
      <div class="panel reveal">
        <div class="panel-head"><h3>المواد الدراسية</h3><span style="font-size:12.5px;color:var(--dim)" id="courses-count"></span></div>
        <div style="overflow-x:auto"><table class="tbl" id="courses-table"></table></div>
      </div>
      <div class="panel reveal">
        <div class="panel-head"><h3>أعضاء هيئة التدريس</h3></div>
        <div id="doctors-list" class="course-list"></div>
      </div>
    </div>
  </div>
</section>

<section class="block" style="padding-top:0">
  <div class="wrap">
    <div class="cta-band reveal">
      <div><h3>ادخل على بوابة الكلية</h3><p>حساب طالب أو دكتور — البيانات تجريبية بالكامل.</p></div>
      <a class="btn btn-primary" href="../login.html">تسجيل الدخول</a>
    </div>
  </div>
</section>

<footer data-footer data-root="../"></footer>

<script src="../assets/js/config.js"></script>
<script src="../assets/js/seed.js"></script>
<script src="../assets/js/data.js"></script>
<script src="../assets/js/ui.js"></script>
<script>
  var CID = "{cid}";
  document.addEventListener("DOMContentLoaded", function () {{
    var c = DWD.college(CID);
    document.title = c.name + " — DWD";
    document.getElementById("college-icon").innerHTML = DWDUI.ICONS[c.icon] || "";
    document.getElementById("college-name").textContent = c.name;
    document.getElementById("college-desc").textContent = c.desc;
    document.getElementById("s-students").textContent = c.stats.students.toLocaleString("ar-EG");
    document.getElementById("s-doctors").textContent = c.stats.doctors;
    document.getElementById("s-courses").textContent = c.stats.courses;

    document.getElementById("programs").innerHTML = c.programs.map(function (p) {{
      return '<div class="feature"><div class="fi" style="background:color-mix(in srgb,' + c.color + ' 14%,transparent);border-color:color-mix(in srgb,' + c.color + ' 32%,transparent);color:' + c.color + '">' + DWDUI.ICONS.book + "</div><h4>" + p + "</h4><p>برنامج بكالوريوس 4 سنين، بمناهج مبنية على مشاريع.</p></div>";
    }}).join("");

    var S = DWD.seed();
    var courses = (S.courses || []).filter(function (x) {{ return x.college === CID; }});
    document.getElementById("courses-count").textContent = courses.length + " مادة";
    var rows = courses.map(function (co) {{
      var d = DWD.doctorOf(co);
      return "<tr><td><b>" + co.code + "</b></td><td>" + co.name + "</td><td>" + d.name + "</td><td>" + co.credits + "</td><td>" + co.day + " · " + co.slot + "</td><td>" + co.room + "</td></tr>";
    }}).join("");
    document.getElementById("courses-table").innerHTML =
      "<thead><tr><th>الكود</th><th>المادة</th><th>الدكتور</th><th>ساعات</th><th>الميعاد</th><th>القاعة</th></tr></thead><tbody>" + rows + "</tbody>";

    var docs = (S.doctors || []).filter(function (d) {{ return d.college === CID; }});
    document.getElementById("doctors-list").innerHTML = docs.map(function (d) {{
      return '<div class="course-item">' + DWDUI.avatar(d.name, d.color) +
        '<div><div class="ci-name">' + d.name + '</div><div class="ci-doc">' + d.title + "</div></div>" +
        '<div class="spacer"></div><span class="badge mute">' + ((S.courses || []).filter(function (x) {{ return x.doctor_id === d.id; }}).length) + " مواد</span></div>";
    }}).join("");
    DWDUI.reveal();
  }});
</script>
</body>
</html>
"""

COLLEGES = {
    "computing": ("computing", "كلية الحاسبات وتكنولوجيا المعلومات", "#3B82F6",
                  "برامج علوم الحاسب وهندسة البرمجيات والأمن السيبراني والذكاء الاصطناعي في كلية DWD للحاسبات."),
    "engineering": ("engineering", "كلية الهندسة", "#F59E0B",
                    "أقسام الهندسة المدنية والميكانيكية والكهربائية في كلية DWD للهندسة."),
    "business": ("business", "كلية إدارة الأعمال", "#10B981",
                 "برامج المحاسبة وإدارة الأعمال والتسويق في كلية DWD لإدارة الأعمال."),
}

for cid, (_, short, color, desc) in COLLEGES.items():
    html = TPL.format(cid=cid, short=short, color=color, desc=desc)
    with io.open(os.path.join(ROOT, "colleges", cid + ".html"), "w", encoding="utf-8") as f:
        f.write(html)
print("wrote", len(COLLEGES), "college pages")

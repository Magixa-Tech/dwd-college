
(async function () {
  /* وضع المعاينة: ?demo=1 بيدخل بحساب العرض (في وضع العرض المحلي بس) */
  if (new URLSearchParams(location.search).get("demo")) {
    var a = (DWD_CONFIG.demoAccounts || []).find(function (x) { return x.role === "student"; });
    if (a) { try { await DWD.signIn(a.email, a.password); } catch (e) {} }
  }
  var me = await DWD.requireRole("student");
  if (!me) return;
  var col = DWD.college(me.college);

  document.querySelectorAll("[data-i]").forEach(function (el) { el.innerHTML = DWDUI.ICONS[el.dataset.i] || ""; });
  document.getElementById("demo-bar").innerHTML =
    "⚠️ <span><b>بيانات تجريبية:</b> " + DWD_CONFIG.brand.demoNotice + "</span>";

  document.getElementById("hello").textContent = "أهلًا " + me.name.split(" ")[0];
  document.getElementById("subline").textContent =
    col.short + " · " + (me.program || "") + " · المستوى " + (me.level || 1) + " · رقم الطالب " + (me.student_no || "—");
  document.getElementById("user-chip").innerHTML =
    '<div style="text-align:start"><div class="nm">' + me.name + '</div><div class="rl">طالب · ' + col.short + "</div></div>" +
    DWDUI.avatar(me.name, me.color);

  /* ---- KPIs ---- */
  var att = DWD.studentAttendance(me.id);
  var courses = DWD.studentCourses(me.id);
  var tasks = DWD.studentAssignments(me.id);
  var due = tasks.filter(function (t) { return !t.score && new Date(t.due_at) >= new Date(); });

  document.getElementById("k-gpa").textContent = (me.gpa || 0).toFixed(2);
  document.getElementById("k-att").textContent = att.pct + "%";
  document.getElementById("k-att-d").textContent = att.present + " من " + att.total + " محاضرة";
  document.getElementById("k-due").textContent = due.length;
  document.getElementById("k-courses").textContent = courses.length;
  document.getElementById("k-courses-d").textContent = courses.reduce(function (t, c) { return t + (c.credits || 0); }, 0) + " ساعة معتمدة";

  /* ---- courses ---- */
  document.getElementById("courses-sub").textContent = courses.length + " مواد";
  document.getElementById("course-list").innerHTML = courses.map(function (c) {
    var d = DWD.doctorOf(c);
    return '<div class="course-item">' +
      '<div style="width:6px;height:38px;border-radius:99px;background:' + col.color + '"></div>' +
      '<div><div class="ci-code">' + c.code + ' · ' + c.credits + ' ساعات</div><div class="ci-name">' + c.name + '</div>' +
      '<div class="ci-doc">' + d.name + " · " + c.day + " " + c.slot + "</div></div>" +
      '<div class="spacer"></div><span class="badge mute">' + c.room + "</span></div>";
  }).join("") || '<div class="empty">مفيش مواد مسجّلة</div>';

  /* ---- tasks ---- */
  var upcoming = tasks.filter(function (t) { return new Date(t.due_at) >= new Date(Date.now() - 3 * 864e5); }).slice(0, 6);
  document.getElementById("task-list").innerHTML = upcoming.map(function (t) {
    var late = new Date(t.due_at) < new Date();
    var done = t.score != null;
    var cls = done ? "ok" : late ? "bad" : "warn";
    var txt = done ? "تم التصحيح" : late ? "متأخر" : DWD.daysLeft(t.due_at);
    return '<div class="course-item">' +
      '<div><div class="ci-name">' + t.title + '</div><div class="ci-doc">' + t.course.code + " · " + t.course.name + " · " + DWD.fmtDate(t.due_at) + "</div></div>" +
      '<div class="spacer"></div>' +
      '<span class="badge ' + cls + '">' + txt + "</span>" +
      (done ? '<span style="font-size:12.5px;color:var(--muted);min-width:52px;text-align:end">' + t.score + "/" + t.max_score + "</span>" : "") +
      "</div>";
  }).join("") || '<div class="empty">مفيش تكليفات قريبة</div>';

  /* ---- attendance ---- */
  document.getElementById("att-badge").textContent = att.pct + "% حضور";
  document.getElementById("att-table").innerHTML =
    "<thead><tr><th>التاريخ</th><th>المادة</th><th>الحالة</th><th>المسافة</th></tr></thead><tbody>" +
    att.rows.slice(0, 10).map(function (r) {
      var cls = r.status === "حاضر" ? "ok" : r.status === "متأخر" ? "warn" : "bad";
      return "<tr><td>" + DWD.fmtDate(r.date) + "</td><td>" + r.code + " · " + r.course + '</td><td><span class="badge ' + cls + '">' + r.status + "</span></td><td>" +
        (r.distance != null ? r.distance + " م" : "—") + "</td></tr>";
    }).join("") + "</tbody>";

  /* ---- news ---- */
  document.getElementById("news-list").innerHTML = DWD.announcementsFor(me.college).map(function (a) {
    return '<div class="course-item" style="align-items:flex-start">' +
      '<div><div class="ci-name">' + a.title + '</div><div class="ci-doc" style="line-height:1.6">' + a.body + "</div>" +
      '<div class="ci-code" style="margin-top:6px">' + DWD.fmtDate(a.created_at) + "</div></div></div>";
  }).join("") || '<div class="empty">مفيش إعلانات</div>';

  /* ---- grades ---- */
  var grades = DWD.studentGrades(me.id);
  document.getElementById("grades-table").innerHTML =
    "<thead><tr><th>المادة</th><th>الكود</th><th>الدرجة</th><th>النسبة</th><th>التقدير</th></tr></thead><tbody>" +
    grades.map(function (g) {
      var cls = g.pct >= 80 ? "ok" : g.pct >= 60 ? "warn" : "bad";
      return "<tr><td>" + g.course.name + "</td><td>" + g.course.code + '</td><td dir="ltr" style="text-align:start">' + g.got + " / " + g.max +
        '</td><td><div class="progress" style="min-width:90px"><span style="width:' + g.pct + '%"></span></div></td>' +
        '<td><span class="badge ' + cls + '">' + g.grade + "</span></td></tr>";
    }).join("") + "</tbody>";

  /* ---- nav active state + logout ---- */
  document.querySelectorAll(".side-nav a").forEach(function (a) {
    a.addEventListener("click", function () {
      document.querySelectorAll(".side-nav a").forEach(function (x) { x.classList.remove("on"); });
      a.classList.add("on");
    });
  });
  document.getElementById("logout").addEventListener("click", function () { DWD.signOut(); });
})();

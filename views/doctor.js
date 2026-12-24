
(async function () {
  /* وضع المعاينة: ?demo=1 بيدخل بحساب العرض (في وضع العرض المحلي بس) */
  if (new URLSearchParams(location.search).get("demo")) {
    var a = (DWD_CONFIG.demoAccounts || []).find(function (x) { return x.role === "doctor"; });
    if (a) { try { await DWD.signIn(a.email, a.password); } catch (e) {} }
  }
  var me = await DWD.requireRole("doctor");
  if (!me) return;
  var col = DWD.college(me.college);
  var S = DWD.seed();

  document.querySelectorAll("[data-i]").forEach(function (el) { el.innerHTML = DWDUI.ICONS[el.dataset.i] || ""; });
  document.getElementById("demo-bar").innerHTML =
    "⚠️ <span><b>بيانات تجريبية:</b> " + DWD_CONFIG.brand.demoNotice + "</span>";

  document.getElementById("hello").textContent = "أهلًا " + me.name.replace("د. ", "").split(" ")[0];
  document.getElementById("subline").textContent = col.name + " · " + (me.title || "عضو هيئة تدريس");
  document.getElementById("user-chip").innerHTML =
    '<div style="text-align:start"><div class="nm">' + me.name + '</div><div class="rl">' + (me.title || "دكتور") + "</div></div>" +
    DWDUI.avatar(me.name, me.color);
  document.getElementById("radius").textContent = DWD_CONFIG.platform.attendanceRadius;

  var myCourses = DWD.doctorCourses(me.id);
  var allStudents = [];
  myCourses.forEach(function (c) { allStudents = allStudents.concat(DWD.courseStudents(c.id)); });
  var uniq = {};
  allStudents.forEach(function (s) { uniq[s.id] = s; });
  var totalStudents = Object.keys(uniq).length;

  var attTotals = { present: 0, total: 0 };
  allStudents.forEach(function (s) {
    var a = DWD.studentAttendance(s.id);
    attTotals.present += a.present; attTotals.total += a.total;
  });
  var taskCount = myCourses.reduce(function (t, c) {
    return t + (S.assignments || []).filter(function (a) { return a.course_id === c.id; }).length;
  }, 0);

  document.getElementById("k-courses").textContent = myCourses.length;
  document.getElementById("k-students").textContent = totalStudents;
  document.getElementById("k-att").textContent = attTotals.total ? Math.round(100 * attTotals.present / attTotals.total) + "%" : "—";
  document.getElementById("k-tasks").textContent = taskCount;

  document.getElementById("course-list").innerHTML = myCourses.map(function (c) {
    var n = DWD.courseStudents(c.id).length;
    return '<div class="course-item" data-course="' + c.id + '" style="cursor:pointer">' +
      '<div style="width:6px;height:38px;border-radius:99px;background:' + col.color + '"></div>' +
      '<div><div class="ci-code">' + c.code + ' · ' + c.credits + ' ساعات</div><div class="ci-name">' + c.name + '</div>' +
      '<div class="ci-doc">' + c.day + " " + c.slot + " · " + c.room + "</div></div>" +
      '<div class="spacer"></div><span class="badge mute">' + n + " طالب</span></div>";
  }).join("") || '<div class="empty">مفيش مواد مسندة ليك</div>';

  function renderRoster(courseId) {
    var c = myCourses.find(function (x) { return x.id === courseId; }) || myCourses[0];
    if (!c) return;
    var students = DWD.courseStudents(c.id);
    document.getElementById("roster-title").textContent = "طلبة " + c.code + " — " + c.name;
    document.getElementById("roster-sub").textContent = students.length + " طالب";

    var rows = students.map(function (s) {
      var a = DWD.studentAttendance(s.id);
      var g = DWD.studentGrades(s.id).find(function (x) { return x.course.id === c.id; }) || { pct: 0, grade: "—" };
      var cls = a.pct >= 80 ? "ok" : a.pct >= 60 ? "warn" : "bad";
      return "<tr><td>" + DWDUI.avatar(s.name, s.color, "sm") + "</td><td>" + s.name + "</td><td>" + s.student_no +
        '</td><td><span class="badge ' + cls + '">' + a.pct + "%</span></td><td>" + g.pct + "% · " + g.grade + "</td></tr>";
    }).join("");

    document.getElementById("roster-table").innerHTML =
      "<thead><tr><th></th><th>الطالب</th><th>رقم الطالب</th><th>الحضور</th><th>الدرجة</th></tr></thead><tbody>" + rows + "</tbody>";
  }

  document.querySelectorAll("[data-course]").forEach(function (el) {
    el.addEventListener("click", function () {
      document.querySelectorAll("[data-course]").forEach(function (x) { x.style.borderColor = ""; });
      el.style.borderColor = col.color;
      renderRoster(el.dataset.course);
      document.getElementById("roster").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  if (myCourses.length) renderRoster(myCourses[0].id);

  /* ---- demo attendance session ---- */
  var timer = null;
  var total = DWD_CONFIG.platform.attendanceWindowMinutes * 60;
  document.getElementById("start-session").addEventListener("click", function () {
    var code = String(Math.floor(100000 + Math.random() * 899999));
    document.getElementById("session-code").textContent = code;
    document.getElementById("live").style.display = "block";
    document.getElementById("start-session").style.display = "none";
    var left = total;
    document.getElementById("checkins").textContent = "0";
    if (timer) clearInterval(timer);
    timer = setInterval(function () {
      left--;
      var m = String(Math.floor(left / 60)).padStart(2, "0");
      var s = String(left % 60).padStart(2, "0");
      document.getElementById("countdown").textContent = m + ":" + s;
      document.getElementById("cd-bar").style.width = Math.max(0, (left / total) * 100) + "%";
      if (left <= 0) { clearInterval(timer); stopSession(); }
    }, 1000);
    /* محاكاة تسجيل الطلبة */
    var roster = DWD.courseStudents((myCourses[0] || {}).id);
    var n = 0;
    var sim = setInterval(function () {
      if (document.getElementById("live").style.display === "none") { clearInterval(sim); return; }
      n++;
      document.getElementById("checkins").textContent = n;
      if (n >= Math.min(roster.length, 14)) clearInterval(sim);
    }, 1400);
  });

  function stopSession() {
    if (timer) clearInterval(timer);
    document.getElementById("live").style.display = "none";
    document.getElementById("start-session").style.display = "inline-flex";
  }
  document.getElementById("stop-session").addEventListener("click", stopSession);

  document.querySelectorAll(".side-nav a").forEach(function (a) {
    a.addEventListener("click", function () {
      document.querySelectorAll(".side-nav a").forEach(function (x) { x.classList.remove("on"); });
      a.classList.add("on");
    });
  });
  document.getElementById("logout").addEventListener("click", function () { DWD.signOut(); });
})();

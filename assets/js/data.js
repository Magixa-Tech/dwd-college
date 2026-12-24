/* ============================================================================
   DWD — طبقة البيانات
   - لو سوبابيز متظبطة في config.js: الدخول والقراءة من سوبابيز فعلاً.
   - لو لأ: وضع عرض محلي بيقرأ من seed.js (نفس الشكل) عشان الصفحات تبان مليانة.
   ========================================================================== */
(function () {
  const CFG = window.DWD_CONFIG || {};
  const SB = CFG.supabase || {};
  const live = !!(SB.url && SB.anonKey);
  let sb = null;

  function client() {
    if (!live) return null;
    if (!sb && window.supabase) {
      sb = window.supabase.createClient(SB.url, SB.anonKey);
    }
    return sb;
  }

  /* ---------- colleges: config هو المصدر، seed بيكمّله ---------- */
  function colleges() {
    const seedCols = (window.DWD_SEED && window.DWD_SEED.meta.colleges) || [];
    return (CFG.colleges || []).map((c) => {
      const s = seedCols.find((x) => x.id === c.id) || {};
      return Object.assign({}, s, c);
    });
  }
  function college(id) {
    return colleges().find((c) => c.id === id) || colleges()[0];
  }

  const seed = () => window.DWD_SEED || {};

  /* ============================ AUTH ============================ */
  const SESSION_KEY = "dwd.session";

  function saveSession(profile) {
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(profile)); } catch (e) {}
  }
  function readSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch (e) { return null; }
  }
  function clearSession() {
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
  }

  async function signIn(email, password) {
    email = (email || "").trim().toLowerCase();
    if (!email || !password) throw new Error("اكتب البريد وكلمة المرور.");

    if (live) {
      const c = client();
      const { data, error } = await c.auth.signInWithPassword({ email, password });
      if (error) throw new Error("البريد أو كلمة المرور غير صحيحة.");
      const { data: prof, error: perr } = await c
        .from("profiles").select("*").eq("id", data.user.id).single();
      if (perr || !prof) throw new Error("الحساب مش مربوط بملف طالب أو دكتور.");
      const p = normalise(prof);
      saveSession(p);
      return p;
    }

    /* ---- وضع العرض المحلي ---- */
    const accounts = CFG.demoAccounts || [];
    const allowed = accounts.some((a) => a.email.toLowerCase() === email && a.password === password)
      || password === (accounts[0] && accounts[0].password);
    if (!allowed) throw new Error("البريد أو كلمة المرور غير صحيحة.");

    const S = seed();
    let found = (S.students || []).find((s) => s.email.toLowerCase() === email);
    if (!found) found = (S.doctors || []).find((d) => d.email.toLowerCase() === email);
    if (!found) {
      // أي بريد @dwd.demo بكلمة المرور التجريبية يدخل كطالب
      const s = (S.students || [])[0];
      found = Object.assign({}, s, { email });
    }
    const p = normalise(found, found.title ? "doctor" : "student");
    saveSession(p);
    return p;
  }

  async function signOut() {
    if (live) { try { await client().auth.signOut(); } catch (e) {} }
    clearSession();
    location.href = relRoot() + "login.html";
  }

  function normalise(row, fallbackRole) {
    return {
      id: row.id,
      name: row.full_name || row.name,
      role: row.role || fallbackRole || (row.title ? "doctor" : "student"),
      college: row.college_id || row.college,
      program: row.program_id || row.program,
      level: row.level,
      student_no: row.student_no,
      email: row.email,
      title: row.title,
      initials: row.initials,
      color: row.color,
      gpa: row.gpa,
    };
  }

  async function currentUser() {
    const s = readSession();
    if (s) return s;
    if (live) {
      const c = client();
      const { data } = await c.auth.getUser();
      if (data && data.user) {
        const { data: prof } = await c.from("profiles").select("*").eq("id", data.user.id).single();
        if (prof) { const p = normalise(prof); saveSession(p); return p; }
      }
    }
    return null;
  }

  async function requireRole(role) {
    const u = await currentUser();
    if (!u) { location.href = relRoot() + "login.html"; return null; }
    if (role && u.role !== role) { location.href = relRoot() + "portal/" + (u.role === "doctor" ? "doctor.html" : "student.html"); return null; }
    return u;
  }

  function relRoot() {
    return location.pathname.includes("/portal/") || location.pathname.includes("/colleges/") ? "../" : "";
  }

  /* ============================ DATA ============================ */
  function byCourse(courseId) {
    const S = seed();
    return {
      course: (S.courses || []).find((c) => c.id === courseId),
      assignments: (S.assignments || []).filter((a) => a.course_id === courseId),
      submissions: (S.submissions || []).filter((s) => (S.assignments || []).some((a) => a.id === s.assignment_id && a.course_id === courseId)),
      sessions: (S.sessions || []).filter((x) => x.course_id === courseId),
    };
  }

  function doctorOf(course) {
    const S = seed();
    return (S.doctors || []).find((d) => d.id === course.doctor_id) || { name: "—", initials: "—" };
  }

  function studentCourses(studentId) {
    const S = seed();
    const ids = (S.enrollments || []).filter((e) => e.student_id === studentId).map((e) => e.course_id);
    return (S.courses || []).filter((c) => ids.includes(c.id));
  }

  function courseStudents(courseId) {
    const S = seed();
    const ids = (S.enrollments || []).filter((e) => e.course_id === courseId).map((e) => e.student_id);
    return (S.students || []).filter((s) => ids.includes(s.id));
  }

  function studentAssignments(studentId) {
    const S = seed();
    const courses = studentCourses(studentId);
    const out = [];
    courses.forEach((c) => {
      (S.assignments || []).filter((a) => a.course_id === c.id).forEach((a) => {
        const sub = (S.submissions || []).find((s) => s.assignment_id === a.id && s.student_id === studentId);
        out.push({
          id: a.id, title: a.title, kind: a.kind, due_at: a.due_at, max_score: a.max_score,
          course: c, score: sub ? sub.score : null, status: sub ? sub.status : "لم يُسلَّم",
        });
      });
    });
    return out.sort((x, y) => new Date(x.due_at) - new Date(y.due_at));
  }

  function studentAttendance(studentId) {
    const S = seed();
    const rows = (S.attendance || []).filter((r) => r.student_id === studentId);
    const out = rows.map((r) => {
      const sess = (S.sessions || []).find((s) => s.id === r.session_id) || {};
      const course = (S.courses || []).find((c) => c.id === sess.course_id) || {};
      return { date: sess.date, course: course.name || "—", code: course.code || "", status: r.status, distance: r.distance_m };
    }).filter((r) => r.date).sort((a, b) => (a.date < b.date ? 1 : -1));
    const present = out.filter((r) => r.status === "حاضر" || r.status === "متأخر").length;
    return { rows: out, pct: out.length ? Math.round((present / out.length) * 100) : 0, total: out.length, present };
  }

  function studentGrades(studentId) {
    const courses = studentCourses(studentId);
    const S = seed();
    return courses.map((c) => {
      const subs = (S.submissions || []).filter((s) => s.student_id === studentId
        && (S.assignments || []).some((a) => a.id === s.assignment_id && a.course_id === c.id && s.score != null));
      const got = subs.reduce((t, s) => t + (s.score || 0), 0);
      const max = subs.reduce((t, s) => t + (((S.assignments || []).find((a) => a.id === s.assignment_id) || {}).max_score || 0), 0);
      const pct = max ? Math.round((got / max) * 100) : 0;
      const grade = pct >= 90 ? "A" : pct >= 85 ? "A-" : pct >= 80 ? "B+" : pct >= 75 ? "B"
        : pct >= 70 ? "C+" : pct >= 65 ? "C" : pct >= 60 ? "D" : "F";
      return { course: c, got: Math.round(got), max, pct, grade, graded: subs.length };
    });
  }

  function announcementsFor(collegeId) {
    return (seed().announcements || [])
      .filter((a) => !a.college || a.college === collegeId)
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }

  function doctorCourses(doctorId) {
    return (seed().courses || []).filter((c) => c.doctor_id === doctorId);
  }

  function liveSessions(courseIds) {
    const now = Date.now();
    return (seed().sessions || []).filter((s) => courseIds.includes(s.course_id)
      && new Date(s.opens_at).getTime() <= now && new Date(s.closes_at).getTime() >= now);
  }

  /* ============================ HELPERS ============================ */
  function fmtDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    const months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
                    "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
    return d.getDate() + " " + months[d.getMonth()];
  }
  function daysLeft(iso) {
    const d = Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
    if (d === 0) return "النهاردة";
    if (d === 1) return "بكرة";
    if (d > 1) return "باقي " + d + " يوم";
    return "فات " + Math.abs(d) + " يوم";
  }

  window.DWD = {
    live,
    colleges, college, signIn, signOut, currentUser, requireRole,
    doctorOf, studentCourses, courseStudents, studentAssignments, studentAttendance,
    studentGrades, announcementsFor, doctorCourses, liveSessions, byCourse,
    fmtDate, daysLeft, seed,
  };
})();

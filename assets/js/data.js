/* ============================================================================
   DWD — طبقة البيانات
   - سوبابيز متظبطة: الدخول والقراءة من جداول demo_* بصلاحيات RLS.
   - لو مش متظبطة: وضع عرض محلي من seed.js (نفس الشكل) عشان الصفحات تبان مليانة.
   ========================================================================== */
(function () {
  const CFG = window.DWD_CONFIG || {};
  const SB = CFG.supabase || {};
  const live = !!(SB.url && SB.anonKey);
  const P = "demo_";
  let sb = null;
  let LIVE = null;          // بيانات المستخدم الحالي من سوبابيز
  let me = null;

  function client() {
    if (!live) return null;
    if (!sb && window.supabase) sb = window.supabase.createClient(SB.url, SB.anonKey);
    return sb;
  }

  /* ---------- الكليات: config هو المصدر ---------- */
  function colleges() {
    const seedCols = (window.DWD_SEED && window.DWD_SEED.meta.colleges) || [];
    return (CFG.colleges || []).map((c) => {
      const s = seedCols.find((x) => x.id === c.id) || {};
      return Object.assign({}, s, c);
    });
  }
  function college(id) { return colleges().find((c) => c.id === id) || colleges()[0]; }

  /* ---------- مصدر البيانات الحالي ---------- */
  function ds() {
    if (LIVE) return LIVE;
    const s = window.DWD_SEED || {};
    return {
      students: s.students || [], doctors: s.doctors || [], courses: s.courses || [],
      enrollments: s.enrollments || [], assignments: s.assignments || [],
      submissions: s.submissions || [], sessions: s.sessions || [],
      attendance: s.attendance || [], announcements: s.announcements || [],
    };
  }

  /* ---------- الجلسة ---------- */
  const KEY = "dwd.session";
  const save = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {} };
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } };
  const clear = () => { try { localStorage.removeItem(KEY); } catch (e) {} };

  function mapProfile(row, role) {
    return {
      id: row.id, name: row.full_name, role: row.role || role,
      college: row.college_id, program: row.program_id, level: row.level,
      student_no: row.student_no, email: row.email, title: row.title,
      initials: row.initials, color: row.color, gpa: row.gpa,
    };
  }

  async function signIn(email, password) {
    email = (email || "").trim().toLowerCase();
    if (!email || !password) throw new Error("اكتب البريد وكلمة المرور.");

    if (live) {
      const c = client();
      const { data, error } = await c.auth.signInWithPassword({ email, password });
      if (error) throw new Error("البريد أو كلمة المرور غير صحيحة.");
      const { data: prof, error: perr } = await c.from(P + "profiles").select("*").eq("id", data.user.id).single();
      if (perr || !prof) throw new Error("الحساب مش مربوط بملف طالب أو دكتور.");
      const p = mapProfile(prof);
      save(p); me = p;
      return p;
    }

    const accs = CFG.demoAccounts || [];
    const allowed = accs.some((a) => a.email.toLowerCase() === email && a.password === password)
      || password === (accs[0] && accs[0].password);
    if (!allowed) throw new Error("البريد أو كلمة المرور غير صحيحة.");

    const S = window.DWD_SEED || {};
    let found = (S.students || []).find((s) => s.email.toLowerCase() === email)
      || (S.doctors || []).find((d) => d.email.toLowerCase() === email);
    if (!found) found = Object.assign({}, (S.students || [])[0], { email });
    const p = mapProfile(found, found.title ? "doctor" : "student");
    save(p); me = p;
    return p;
  }

  async function signOut() {
    if (live) { try { await client().auth.signOut(); } catch (e) {} }
    clear(); LIVE = null; me = null;
    location.href = root() + "login.html";
  }

  async function currentUser() {
    if (me) return me;
    const s = read();
    if (s) { me = s; return s; }
    if (live) {
      const c = client();
      const { data } = await c.auth.getUser();
      if (data && data.user) {
        const { data: prof } = await c.from(P + "profiles").select("*").eq("id", data.user.id).single();
        if (prof) { me = mapProfile(prof); save(me); return me; }
      }
    }
    return null;
  }

  async function requireRole(role) {
    const u = await currentUser();
    if (!u) { location.href = root() + "login.html"; return null; }
    if (role && u.role !== role) {
      location.href = root() + "portal/" + (u.role === "doctor" ? "doctor.html" : "student.html");
      return null;
    }
    await loadUserData(u);
    return u;
  }

  function root() {
    return location.pathname.includes("/portal/") || location.pathname.includes("/colleges/") ? "../" : "";
  }

  /* ---------- تحميل بيانات المستخدم من سوبابيز ---------- */
  async function loadUserData(profile) {
    if (!live) return null;
    const c = client();
    const [courses, enrolls, profs, anns] = await Promise.all([
      c.from(P + "courses").select("*"),
      c.from(P + "enrollments").select("*"),
      c.from(P + "profiles").select("*"),
      c.from(P + "announcements").select("*"),
    ]);
    const coursesRows = courses.data || [];
    const ids = coursesRows.map((x) => x.id);
    const [assigns, subs, sess] = await Promise.all([
      c.from(P + "assignments").select("*").in("course_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]),
      c.from(P + "submissions").select("*"),
      c.from(P + "sessions").select("*").in("course_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]),
    ]);
    const sessRows = sess.data || [];
    const sid = sessRows.map((x) => x.id);
    const att = await c.from(P + "attendance").select("*")
      .in("session_id", sid.length ? sid : ["00000000-0000-0000-0000-000000000000"]);

    const people = (profs.data || []).map((r) => mapProfile(r));
    LIVE = {
      doctors: people.filter((p) => p.role === "doctor"),
      students: people.filter((p) => p.role === "student"),
      courses: coursesRows.map((r) => ({
        id: r.id, code: r.code, name: r.name_ar, college: r.college_id, doctor_id: r.doctor_id,
        credits: r.credits, level: r.level, room: r.room, day: r.day, slot: r.slot,
      })),
      enrollments: (enrolls.data || []).map((r) => ({ student_id: r.student_id, course_id: r.course_id })),
      assignments: (assigns.data || []).map((r) => ({
        id: r.id, course_id: r.course_id, title: r.title, kind: r.kind,
        due_at: r.due_at, max_score: r.max_score,
      })),
      submissions: (subs.data || []).map((r) => ({
        id: r.id, assignment_id: r.assignment_id, student_id: r.student_id,
        score: r.score === null ? null : Number(r.score), status: r.status,
      })),
      sessions: sessRows.map((r) => ({
        id: r.id, course_id: r.course_id, date: r.session_date,
        opens_at: r.opens_at, closes_at: r.closes_at,
      })),
      attendance: (att.data || []).map((r) => ({
        session_id: r.session_id, student_id: r.student_id, status: r.status, distance_m: r.distance_m,
      })),
      announcements: (anns.data || []).map((r) => ({
        id: r.id, college: r.college_id, title: r.title, body: r.body, created_at: r.created_at,
      })),
    };
    return LIVE;
  }

  /* ---------- استعلامات ---------- */
  function doctorOf(course) {
    return ds().doctors.find((d) => d.id === course.doctor_id) || { name: "—", initials: "—" };
  }
  function studentCourses(studentId) {
    const d = ds();
    const ids = d.enrollments.filter((e) => e.student_id === studentId).map((e) => e.course_id);
    return d.courses.filter((c) => ids.includes(c.id));
  }
  function courseStudents(courseId) {
    const d = ds();
    const ids = d.enrollments.filter((e) => e.course_id === courseId).map((e) => e.student_id);
    return d.students.filter((s) => ids.includes(s.id));
  }
  function studentAssignments(studentId) {
    const d = ds();
    const out = [];
    studentCourses(studentId).forEach((c) => {
      d.assignments.filter((a) => a.course_id === c.id).forEach((a) => {
        const sub = d.submissions.find((s) => s.assignment_id === a.id && s.student_id === studentId);
        out.push({
          id: a.id, title: a.title, kind: a.kind, due_at: a.due_at, max_score: a.max_score,
          course: c, score: sub ? sub.score : null, status: sub ? sub.status : "لم يُسلَّم",
        });
      });
    });
    return out.sort((x, y) => new Date(x.due_at) - new Date(y.due_at));
  }
  function studentAttendance(studentId) {
    const d = ds();
    const rows = d.attendance.filter((r) => r.student_id === studentId).map((r) => {
      const sess = d.sessions.find((s) => s.id === r.session_id) || {};
      const course = d.courses.find((c) => c.id === sess.course_id) || {};
      return { date: sess.date, course: course.name || "—", code: course.code || "", status: r.status, distance: r.distance_m };
    }).filter((r) => r.date).sort((a, b) => (a.date < b.date ? 1 : -1));
    const present = rows.filter((r) => r.status === "حاضر" || r.status === "متأخر").length;
    return { rows, pct: rows.length ? Math.round((present / rows.length) * 100) : 0, total: rows.length, present };
  }
  const gradeOf = (pct) => pct >= 90 ? "A" : pct >= 85 ? "A-" : pct >= 80 ? "B+" : pct >= 75 ? "B"
    : pct >= 70 ? "C+" : pct >= 65 ? "C" : pct >= 60 ? "D" : "F";

  function studentGrades(studentId) {
    const d = ds();
    return studentCourses(studentId).map((c) => {
      const subs = d.submissions.filter((s) => s.student_id === studentId && s.score != null
        && d.assignments.some((a) => a.id === s.assignment_id && a.course_id === c.id));
      const got = subs.reduce((t, s) => t + (s.score || 0), 0);
      const max = subs.reduce((t, s) => t + ((d.assignments.find((a) => a.id === s.assignment_id) || {}).max_score || 0), 0);
      const pct = max ? Math.round((got / max) * 100) : 0;
      return { course: c, got: Math.round(got), max, pct, grade: gradeOf(pct), graded: subs.length };
    });
  }
  function announcementsFor(collegeId) {
    return ds().announcements.filter((a) => !a.college || a.college === collegeId)
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }
  function doctorCourses(doctorId) { return ds().courses.filter((c) => c.doctor_id === doctorId); }
  function liveSessions(courseIds) {
    const now = Date.now();
    return ds().sessions.filter((s) => courseIds.includes(s.course_id)
      && new Date(s.opens_at).getTime() <= now && new Date(s.closes_at).getTime() >= now);
  }

  /* ---------- تنسيق ---------- */
  const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
                  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  function fmtDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    return d.getDate() + " " + MONTHS[d.getMonth()];
  }
  function daysLeft(iso) {
    const d = Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
    if (d === 0) return "النهاردة";
    if (d === 1) return "بكرة";
    if (d > 1) return "باقي " + d + " يوم";
    return "فات " + Math.abs(d) + " يوم";
  }

  window.DWD = {
    live, colleges, college, signIn, signOut, currentUser, requireRole, loadUserData,
    doctorOf, studentCourses, courseStudents, studentAssignments, studentAttendance,
    studentGrades, announcementsFor, doctorCourses, liveSessions, byCourse: null,
    fmtDate, daysLeft, gradeOf, seed: ds,
  };
})();

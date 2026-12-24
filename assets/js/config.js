/* ============================================================================
   DWD — ملف الإعداد الوحيد
   كل حاجة بتتغير من هنا: أسماء الكليات، الألوان، بيانات الاتصال بسوبابيز.
   ========================================================================== */
window.DWD_CONFIG = {

  /* ======================================================================
     المتغير الوحيد اللي بيتغير لكل نشر: الجهة (tenant)
     نفس الكود بيتنشر لكل جهة، والفرق بس في الداتا والاسم واللون.
     ====================================================================== */
  tenant: "dwd",   // dwd | workers-un | batu

  tenants: {
    dwd: {
      name: "DWD",
      nameAr: "مجمع DWD التعليمي",
      tagline: "ثلاث كليات، منصة واحدة",
    },
    // الجهات التانية بتتضاف هنا لما يبقى ليها داتا معتمدة — الكود مش بيتغير
    // "workers-un": { name: "...", nameAr: "...", tagline: "..." },
    // "batu":       { name: "...", nameAr: "...", tagline: "..." },
  },

  /* ---- الهوية ---- */
  brand: {
    name: "DWD",
    nameAr: "مجمع DWD التعليمي",
    tagline: "ثلاث كليات، منصة واحدة",
    founded: 2021,
    // نص بيان التجربة اللي بيظهر في الفوتر وفي شريط أعلى كل صفحة
    demoNotice: "بيانات تجريبية بالكامل — الموقع ده عرض توضيحي لمنصة تعليمية، وليس مؤسسة تعليمية حقيقية.",
  },

  /* ---- الكليات: غيّر الاسم من هنا وبس، كل الصفحات بتقراه ---- */
  colleges: [
    {
      id: "computing",
      name: "كلية الحاسبات وتكنولوجيا المعلومات",
      short: "الحاسبات",
      en: "College of Computing & IT",
      color: "#3B82F6",
      icon: "cpu",
      tagline: "برمجيات، بيانات، وأمن سيبراني",
      desc: "برامج علوم الحاسب وهندسة البرمجيات والأمن السيبراني والذكاء الاصطناعي، بمعامل حديثة ومناهج مبنية على مشاريع.",
      programs: ["علوم الحاسب", "هندسة البرمجيات", "الأمن السيبراني", "الذكاء الاصطناعي"],
      stats: { students: 110, doctors: 14, courses: 8 },
    },
    {
      id: "engineering",
      name: "كلية الهندسة",
      short: "الهندسة",
      en: "College of Engineering",
      color: "#F59E0B",
      icon: "gear",
      tagline: "مدني، ميكانيكا، وكهرباء",
      desc: "أقسام الهندسة المدنية والميكانيكية والكهربائية، بتدريب عملي في ورش ومعامل مجهزة وربط مباشر بسوق العمل.",
      programs: ["الهندسة المدنية", "الهندسة الميكانيكية", "الهندسة الكهربائية"],
      stats: { students: 70, doctors: 10, courses: 5 },
    },
    {
      id: "business",
      name: "كلية إدارة الأعمال",
      short: "إدارة الأعمال",
      en: "College of Business Administration",
      color: "#10B981",
      icon: "chart",
      tagline: "محاسبة، إدارة، وتسويق",
      desc: "برامج المحاسبة وإدارة الأعمال والتسويق، بدراسات حالة وشراكات مع شركات لتدريب الطلاب قبل التخرج.",
      programs: ["المحاسبة", "إدارة الأعمال", "التسويق"],
      stats: { students: 60, doctors: 8, courses: 5 },
    },
  ],

  /* ---- قيادة الكلية (أسماء وهمية للعرض) ---- */
  leadership: [
    { name: "عبدالله محمد علي حسن",     title: "رئيس الكلية",                        color: "#6C8CFF" },
    { name: "عبدالرحمن علي",            title: "نائب رئيس الكلية للشؤون الأكاديمية",   color: "#A855F7" },
    { name: "عبدالله احمد عبدالمنعم",   title: "عميد شؤون الطلاب",                   color: "#38BDF8" },
  ],

  /* ---- سوبابيز (الدخول والبيانات الحقيقية) ---- */
  supabase: {
    url: "https://suziirfasrahhaqffymz.supabase.co",
    anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN1emlpcmZhc3JhaGhhcWZmeW16Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjYzNDcwODUsImV4cCI6MjA4MTkyMzA4NX0.ev0RubDLAVtnPxaTfQotPGN01dCFymBAwytLwebuN9Y",
  },

  /* ---- حسابات العرض التجريبية اللي بتظهر في صفحة الدخول ---- */
  demoAccounts: [
    { role: "student", label: "طالب", email: "s001@dwd.demo", password: "DwdDemo#2026" },
    { role: "doctor",  label: "دكتور", email: "d001@dwd.demo", password: "DwdDemo#2026" },
  ],

  /* ---- إعدادات المنصة ---- */
  platform: {
    attendanceRadius: 150,     // متر
    attendanceWindowMinutes: 15,
    passMark: 50,
  },

  /* تطبيق الجهة المختارة — مفيش أي كود تاني محتاج يتغير */
  applyTenant: function () {
    const t = (this.tenants || {})[this.tenant];
    if (!t) return;
    this.brand.name = t.name || this.brand.name;
    this.brand.nameAr = t.nameAr || this.brand.nameAr;
    this.brand.tagline = t.tagline || this.brand.tagline;
  },
};

window.DWD_CONFIG.applyTenant();

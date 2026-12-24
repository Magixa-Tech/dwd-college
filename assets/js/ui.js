/* ============================================================================
   DWD — عناصر مشتركة (أيقونات، نافبار، حركة، أفاتار)
   ========================================================================== */
(function () {
  const CFG = window.DWD_CONFIG || {};

  const ICONS = {
    cpu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.9 19.3a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.7 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.7 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.7a1.7 1.7 0 0 0 1-1.56V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.3 9v.09a1.7 1.7 0 0 0 1.56 1.03H21a2 2 0 1 1 0 4h-.09A1.7 1.7 0 0 0 19.4 15z"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5V5.5"/></svg>',
    task: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l2.5 2.5L16 9"/><rect x="4" y="4" width="16" height="16" rx="3"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9.5 12l1.8 1.8L15 10"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>',
    grade: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.2l5.9-.9z"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M17.5 20a6.4 6.4 0 0 0-2-4.6"/></svg>',
    logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M15 17l5-5-5-5"/><path d="M20 12H9"/><path d="M12 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6"/></svg>',
  };

  function icon(name, cls) {
    return '<span class="' + (cls || "") + '">' + (ICONS[name] || "") + "</span>";
  }

  function avatar(name, color, size) {
    const initials = (name || "")
      .replace(/^د\.\s*/, "")
      .split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("");
    return '<div class="avatar ' + (size || "") + '" style="--ac:' + (color || "#3b82f6") + '">' + initials + "</div>";
  }

  /* nav + demo bar injection so every page stays in sync */
  function renderChrome() {
    const bar = document.querySelector("[data-demo-bar]");
    if (bar) {
      bar.className = "demo-bar";
      bar.innerHTML = "⚠️ <span><b>بيانات تجريبية:</b> " + (CFG.brand ? CFG.brand.demoNotice : "") + "</span>";
    }
    const nav = document.querySelector("[data-nav]");
    if (nav) {
      const root = nav.dataset.root || "";
      nav.className = "nav";
      nav.innerHTML =
        '<div class="wrap nav-in">' +
        '<a class="brand" href="' + root + 'index.html">' +
        '<img src="' + root + 'assets/img/logo.svg" alt="DWD" />' +
        "<span>" + CFG.brand.name + "<small>" + CFG.brand.tagline + "</small></span></a>" +
        '<div class="nav-links">' +
        '<a href="' + root + 'index.html#colleges">الكليات</a>' +
        '<a href="' + root + 'index.html#platform">المنصة</a>' +
        '<a href="' + root + 'index.html#how">إزاي بتشتغل</a>' +
        '<a href="' + root + 'colleges/computing.html">البرامج</a>' +
        "</div>" +
        '<div class="nav-cta">' +
        '<a class="btn btn-ghost btn-sm" href="' + root + 'login.html">دخول</a>' +
        '<a class="btn btn-primary btn-sm" href="' + root + 'login.html">جرّب المنصة</a>' +
        "</div></div>";
    }
    const foot = document.querySelector("[data-footer]");
    if (foot) {
      const root = foot.dataset.root || "";
      foot.innerHTML =
        '<div class="wrap">' +
        '<div class="foot-grid">' +
        "<div>" +
        '<a class="brand" href="' + root + 'index.html"><img src="' + root + 'assets/img/logo.svg" alt="DWD" /><span>' + CFG.brand.name + "<small>" + CFG.brand.tagline + "</small></span></a>" +
        '<p style="margin-top:14px;max-width:34ch">منصة تعليمية متكاملة: مواد، تكليفات، حضور بالـGPS، ودرجات — في مكان واحد.</p>' +
        "</div>" +
        "<div><h5>الكليات</h5>" +
        CFG.colleges.map((c) => '<a href="' + root + 'colleges/' + c.id + '.html">' + c.name + "</a>").join("") +
        "</div>" +
        "<div><h5>المنصة</h5>" +
        '<a href="' + root + 'login.html">تسجيل الدخول</a>' +
        '<a href="' + root + 'index.html#platform">المزايا</a>' +
        '<a href="' + root + 'index.html#how">طريقة الاستخدام</a>' +
        "</div>" +
        "</div>" +
        '<div class="disclaimer">' + CFG.brand.demoNotice + " كل الأسماء والدرجات والأرقام في الموقع ده وهمية ومولّدة للعرض فقط.</div>" +
        '<div class="foot-bottom"><span>© ' + new Date().getFullYear() + " " + CFG.brand.name + " — عرض توضيحي</span><span>صُمّم للعرض على الشاشات الكبيرة والموبايل</span></div>" +
        "</div>";
    }
  }

  /* scroll reveal */
  function reduced() {
    if (/[?&]static=1/.test(location.search)) return true;
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function reveal() {
    const els = document.querySelectorAll(".reveal");
    if (reduced()) { els.forEach((e) => e.classList.add("in")); return; }
    if (!("IntersectionObserver" in window)) {
      els.forEach((e) => e.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    els.forEach((e, i) => {
      e.style.transitionDelay = Math.min(i * 40, 240) + "ms";
      io.observe(e);
    });
  }

  /* animated counters */
  function counters() {
    document.querySelectorAll("[data-count]").forEach((el) => {
      const target = parseInt(el.dataset.count, 10);
      const suffix = el.dataset.suffix || "";
      if (reduced()) { el.textContent = target.toLocaleString("en-US") + suffix; return; }
      let start = null;
      const dur = 1400;
      function step(ts) {
        if (!start) start = ts;
        const p = Math.min((ts - start) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased).toLocaleString("en-US") + suffix;
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  window.DWDUI = { icon, avatar, renderChrome, reveal, counters, ICONS };

  document.addEventListener("DOMContentLoaded", function () {
    renderChrome();
    reveal();
    counters();
  });
})();

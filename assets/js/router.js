/* ============================================================================
   DWD — SPA router
   مسارات نضيفة بدون .html، والمسارات القديمة بتتحول للمسار النضيف.
   ========================================================================== */
(function () {
  const VIEW = () => document.getElementById("view");
  let current = null;

  const ROUTES = [
    { path: "/",                    view: "home" },
    { path: "/login",               view: "login" },
    { path: "/portal",              view: "portal" },
    { path: "/portal/login",        view: "login" },
    { path: "/portal/student",      view: "student" },
    { path: "/portal/doctor",       view: "doctor" },
    { path: "/colleges",            view: "home", hash: "#colleges" },
    { path: "/404",                 view: "404" },
  ];

  const LEGACY = {
    "/index.html": "/", "/login.html": "/login", "/portal/login.html": "/login",
    "/portal/student.html": "/portal/student", "/portal/doctor.html": "/portal/doctor",
    "/colleges/computing.html": "/colleges/computing",
    "/colleges/engineering.html": "/colleges/engineering",
    "/colleges/business.html": "/colleges/business",
  };

  function parse(path) {
    if (LEGACY[path]) return { redirect: LEGACY[path] };
    const collegeMatch = path.match(/^\/colleges\/(computing|engineering|business)$/);
    if (collegeMatch) return { view: "college", college: collegeMatch[1] };
    const hit = ROUTES.find((r) => r.path === path);
    return hit ? { view: hit.view, hash: hit.hash } : { view: "404", missing: true };
  }

  function loadScript(src) {
    return new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = resolve;
      document.body.appendChild(s);
    });
  }

  let rendering = false;
  async function render(route) {
    if (rendering) return;
    rendering = true;
    try { await renderView(route); } finally { rendering = false; }
  }

  async function renderView(route) {
    const name = route.view === "portal" ? "portal-gate" : route.view;
    const host = VIEW();
    host.innerHTML = '<div style="min-height:60vh;display:grid;place-items:center;color:#64748b">بيتحمّل…</div>';

    if (name === "portal-gate") {
      const u = await DWD.currentUser();
      return navigate(u ? (u.role === "doctor" ? "/portal/doctor" : "/portal/student") : "/login", true);
    }

    const res = await fetch("/views/" + name + ".html", { cache: "no-store" });
    if (!res.ok) { host.innerHTML = ""; return; }
    host.innerHTML = await res.text();

    if (route.college) window.DWD_ROUTE = { college: route.college };
    else window.DWD_ROUTE = {};

    await loadScript("/views/" + name + ".js?v=" + Date.now());
    try { document.dispatchEvent(new Event("DOMContentLoaded")); } catch (e) { console.error(e); }
    /* الشبكة والفوتار بيتولّدوا هنا صراحةً بعد حقن الصفحة */
    try {
      if (window.DWDUI) {
        DWDUI.renderChrome();
        DWDUI.reveal();
        DWDUI.counters();
      }
    } catch (e) { console.error("chrome render failed", e); }

    if (route.hash) {
      const el = document.querySelector(route.hash);
      if (el) el.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }
    document.title = document.title || "DWD";
  }

  function navigate(path, replace) {
    if (replace) history.replaceState({}, "", path);
    else history.pushState({}, "", path);
    const route = parse(path);
    if (route.redirect) return navigate(route.redirect, true);
    current = route;
    render(route);
  }

  document.addEventListener("click", function (e) {
    const a = e.target.closest && e.target.closest("a");
    if (!a) return;
    const href = a.getAttribute("href");
    if (!href || !href.startsWith("/") || href.startsWith("//")) return;
    if (a.target === "_blank" || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    const [path, hash] = href.split("#");
    navigate(path || "/");
    if (hash) setTimeout(() => { const el = document.getElementById(hash); if (el) el.scrollIntoView(); }, 60);
  });

  window.addEventListener("popstate", function () {
    const route = parse(location.pathname);
    if (route.redirect) return navigate(route.redirect, true);
    render(route);
  });

  window.DWD_NAV = navigate;

  /* البداية مرة واحدة بس — عشان ما يحصلش loop مع حدث DOMContentLoaded اللي بنبعته بعد كل صفحة */
  let started = false;
  function start() {
    if (started) return;
    started = true;
    navigate(location.pathname + location.search, true);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();

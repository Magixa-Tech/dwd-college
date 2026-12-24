
  document.addEventListener("DOMContentLoaded", function () {
    /* أيقونات المزايا */
    document.querySelectorAll("[data-icon]").forEach(function (el) {
      el.innerHTML = DWDUI.ICONS[el.dataset.icon] || "";
    });

    /* كروت الكليات من ملف الإعداد */
    var grid = document.getElementById("colleges-grid");
    grid.innerHTML = DWD_CONFIG.colleges.map(function (c) {
      return '<a class="college-card reveal" style="--c:' + c.color + '" href="colleges/' + c.id + '.html">' +
        '<div class="cc-icon">' + (DWDUI.ICONS[c.icon] || "") + "</div>" +
        "<h3>" + c.name + "</h3>" +
        '<span class="tag">' + c.tagline + "</span>" +
        "<p>" + c.desc + "</p>" +
        '<div class="cc-meta"><span><b>' + c.stats.students.toLocaleString("en-US") + "</b> طالب</span>" +
        "<span><b>" + c.stats.doctors + "</b> دكتور</span>" +
        "<span><b>" + c.stats.courses + "</b> مادة</span></div>" +
        '<span class="cc-link">برامج الكلية ←</span></a>';
    }).join("");

    /* قيادة الكلية */
    var lg = document.getElementById("leadership-grid");
    if (lg) {
      lg.innerHTML = (DWD_CONFIG.leadership || []).map(function (p) {
        return '<div class="feature leader reveal" style="--c:' + p.color + '">' +
          '<div class="leader-avatar" style="--c:' + p.color + '">' +
            p.name.split(" ").filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join("") +
          "</div>" +
          '<h4 style="margin-top:14px">' + p.name + "</h4>" +
          '<p style="color:' + p.color + ';font-weight:700;font-size:13.5px;margin-bottom:8px">' + p.title + "</p>" +
          '<p style="font-size:13px">مكتب الكلية — المواعيد من الأحد للخميس، 9ص إلى 2م.</p>' +
          "</div>";
      }).join("");
    }

    /* صفوف الكارد في الهيرو */
    var rows = document.getElementById("hero-rows");
    rows.innerHTML = DWD_CONFIG.colleges.map(function (c, i) {
      var pct = [92, 81, 88][i] || 85;
      return '<div class="mini-row">' +
        '<span style="width:8px;height:8px;border-radius:50%;background:' + c.color + '"></span>' +
        '<span style="font-size:13px;min-width:104px">' + c.short + "</span>" +
        '<span class="bar"><span style="width:' + pct + '%;background:' + c.color + '"></span></span>' +
        '<span class="val">' + pct + "%</span></div>";
    }).join("");

    DWDUI.reveal();
  });

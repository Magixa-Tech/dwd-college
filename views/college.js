
  var CID = (window.DWD_ROUTE && window.DWD_ROUTE.college) || "computing";
  document.addEventListener("DOMContentLoaded", function () {
    var c = DWD.college(CID);
    document.title = c.name + " — DWD";
    document.getElementById("college-icon").innerHTML = DWDUI.ICONS[c.icon] || "";
    document.getElementById("college-name").textContent = c.name;
    document.getElementById("college-desc").textContent = c.desc;
    document.getElementById("s-students").textContent = c.stats.students.toLocaleString("en-US");
    document.getElementById("s-doctors").textContent = c.stats.doctors;
    document.getElementById("s-courses").textContent = c.stats.courses;

    document.getElementById("programs").innerHTML = c.programs.map(function (p) {
      return '<div class="feature"><div class="fi" style="background:color-mix(in srgb,' + c.color + ' 14%,transparent);border-color:color-mix(in srgb,' + c.color + ' 32%,transparent);color:' + c.color + '">' + DWDUI.ICONS.book + "</div><h4>" + p + "</h4><p>برنامج بكالوريوس 4 سنين، بمناهج مبنية على مشاريع.</p></div>";
    }).join("");

    var S = DWD.seed();
    var courses = (S.courses || []).filter(function (x) { return x.college === CID; });
    document.getElementById("courses-count").textContent = courses.length + " مادة";
    var rows = courses.map(function (co) {
      var d = DWD.doctorOf(co);
      return "<tr><td><b>" + co.code + "</b></td><td>" + co.name + "</td><td>" + d.name + "</td><td>" + co.credits + "</td><td>" + co.day + " · " + co.slot + "</td><td>" + co.room + "</td></tr>";
    }).join("");
    document.getElementById("courses-table").innerHTML =
      "<thead><tr><th>الكود</th><th>المادة</th><th>الدكتور</th><th>ساعات</th><th>الميعاد</th><th>القاعة</th></tr></thead><tbody>" + rows + "</tbody>";

    var docs = (S.doctors || []).filter(function (d) { return d.college === CID; });
    document.getElementById("doctors-list").innerHTML = docs.map(function (d) {
      return '<div class="course-item">' + DWDUI.avatar(d.name, d.color) +
        '<div><div class="ci-name">' + d.name + '</div><div class="ci-doc">' + d.title + "</div></div>" +
        '<div class="spacer"></div><span class="badge mute">' + ((S.courses || []).filter(function (x) { return x.doctor_id === d.id; }).length) + " مواد</span></div>";
    }).join("");
    DWDUI.reveal();
  });

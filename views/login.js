
  document.addEventListener("DOMContentLoaded", function () {
    var accs = DWD_CONFIG.demoAccounts || [];
    var pass = (accs[0] && accs[0].password) || "";
    document.getElementById("demo-pass").textContent = pass;

    var email = document.getElementById("email");
    var password = document.getElementById("password");
    var err = document.getElementById("err");
    var btn = document.getElementById("submit-btn");

    function pick(role) {
      var a = accs.find(function (x) { return x.role === role; }) || accs[0];
      email.value = a.email;
      password.value = a.password;
      document.querySelectorAll(".role-switch button").forEach(function (b) {
        b.classList.toggle("on", b.dataset.role === role);
      });
    }
    document.querySelectorAll(".role-switch button").forEach(function (b) {
      b.addEventListener("click", function () { pick(b.dataset.role); });
    });
    document.querySelectorAll("[data-fill]").forEach(function (b) {
      b.addEventListener("click", function () { pick(b.dataset.fill); });
    });

    document.getElementById("login-form").addEventListener("submit", async function (e) {
      e.preventDefault();
      err.classList.remove("show");
      btn.disabled = true;
      btn.textContent = "بيتحقق…";
      try {
        var p = await DWD.signIn(email.value, password.value);
        location.href = p.role === "doctor" ? "portal/doctor.html" : "portal/student.html";
      } catch (ex) {
        err.textContent = ex.message || "حصل خطأ، جرّب تاني.";
        err.classList.add("show");
        btn.disabled = false;
        btn.textContent = "دخول";
      }
    });

    /* لو داخل بالفعل */
    DWD.currentUser().then(function (u) {
      if (!u) return;
      if (window.DWD_NAV) window.DWD_NAV(u.role === "doctor" ? "/portal/doctor" : "/portal/student", true);
      else location.href = u.role === "doctor" ? "/portal/doctor" : "/portal/student";
    }).catch(function () {});
  });

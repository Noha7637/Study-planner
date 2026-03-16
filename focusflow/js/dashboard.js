/**
 * FocusFlow — Dashboard entry: auth check, show user, logout, init planner and timer.
 */

(function () {
  "use strict";

  function init() {
    if (!window.FocusFlowAuth) return;
    if (!window.FocusFlowAuth.requireAuth()) return;

    var user = window.FocusFlowAuth.getCurrentUser();
    var navUser = document.getElementById("nav-user");
    if (navUser && user) {
      navUser.textContent = user.name || user.email;
    }

    var greetingEl = document.getElementById("dashboard-greeting");
    if (greetingEl) {
      var hour = new Date().getHours();
      var greeting = "Good Evening";
      if (hour < 12) greeting = "Good Morning";
      else if (hour < 17) greeting = "Good Afternoon";
      var name = user && user.name ? user.name.split(" ")[0] : "";
      greetingEl.textContent = name ? greeting + ", " + name : greeting;
    }

    var logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", function () {
        window.FocusFlowAuth.logout();
        window.location.href = "index.html";
      });
    }

    if (window.FocusFlowPlanner) window.FocusFlowPlanner.init();
    if (window.FocusFlowTimer) window.FocusFlowTimer.init();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

/**
 * FocusFlow — Theme toggle (light / dark)
 * Saves preference to localStorage and applies data-theme to <html>.
 */
(function () {
  "use strict";

  var STORAGE_KEY = "focusflow_theme";

  function getTheme() {
    return localStorage.getItem(STORAGE_KEY) || "dark";
  }

  function setTheme(theme) {
    theme = theme === "dark" ? "dark" : "light";
    localStorage.setItem(STORAGE_KEY, theme);
    document.documentElement.setAttribute("data-theme", theme);
    updateToggleLabel();
  }

  function updateToggleLabel() {
    var btn = document.getElementById("theme-toggle");
    if (!btn) return;
    var isDark = getTheme() === "dark";
    btn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    btn.title = isDark ? "Light mode" : "Dark mode";
    btn.innerHTML = isDark ? "☀️" : "🌙";
  }

  function init() {
    var navLinks = document.querySelector(".nav-links");
    if (!navLinks) return;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "theme-toggle";
    btn.className = "theme-toggle";
    btn.setAttribute("aria-label", "Toggle theme");
    navLinks.insertBefore(btn, navLinks.firstChild);

    updateToggleLabel();

    btn.addEventListener("click", function () {
      setTheme(getTheme() === "dark" ? "light" : "dark");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

/**
 * FocusFlow — Authentication (localStorage)
 * Simple account storage: users and current user. No server.
 */

(function () {
  "use strict";

  var STORAGE_USERS = "focusflow_users";
  var STORAGE_CURRENT = "focusflow_current_user";

  function getStored(key, defaultValue) {
    try {
      var raw = localStorage.getItem(key);
      if (raw === null) return defaultValue !== undefined ? defaultValue : null;
      return JSON.parse(raw);
    } catch (e) {
      return defaultValue !== undefined ? defaultValue : null;
    }
  }

  function setStored(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  /**
   * Get all registered users (array of { name, email, password }).
   * Passwords stored in plain text for simplicity; for real apps use a backend.
   */
  function getUsers() {
    return getStored(STORAGE_USERS, []);
  }

  function setUsers(users) {
    setStored(STORAGE_USERS, users);
  }

  /**
   * Get currently logged-in user or null.
   */
  function getCurrentUser() {
    return getStored(STORAGE_CURRENT, null);
  }

  function setCurrentUser(user) {
    if (user) setStored(STORAGE_CURRENT, user);
    else localStorage.removeItem(STORAGE_CURRENT);
  }

  /**
   * Log in with email and password.
   * Returns { success: true } or { success: false, message: "..." }.
   */
  function login(email, password) {
    email = (email || "").trim().toLowerCase();
    if (!email || !password) {
      return { success: false, message: "Please enter email and password." };
    }
    var users = getUsers();
    var user = users.find(function (u) {
      return u.email.toLowerCase() === email && u.password === password;
    });
    if (!user) {
      return { success: false, message: "Invalid email or password." };
    }
    setCurrentUser({ name: user.name, email: user.email });
    return { success: true };
  }

  /**
   * Sign up: create account and log in.
   * Returns { success: true } or { success: false, message: "..." }.
   */
  function signup(name, email, password) {
    name = (name || "").trim();
    email = (email || "").trim().toLowerCase();
    if (!name || !email || !password) {
      return { success: false, message: "Please fill in all fields." };
    }
    if (password.length < 6) {
      return { success: false, message: "Password must be at least 6 characters." };
    }
    var users = getUsers();
    if (users.some(function (u) { return u.email.toLowerCase() === email; })) {
      return { success: false, message: "An account with this email already exists." };
    }
    users.push({ name: name, email: email, password: password });
    setUsers(users);
    setCurrentUser({ name: name, email: email });
    return { success: true };
  }

  /**
   * Log out and clear current user.
   */
  function logout() {
    setCurrentUser(null);
  }

  /**
   * On dashboard: redirect to login if not logged in.
   * On login/signup: redirect to dashboard if already logged in.
   * Call from the page that needs it (dashboard checks auth; login/signup check "if logged in").
   */
  function requireAuth() {
    if (!getCurrentUser()) {
      window.location.href = "login.html";
      return false;
    }
    return true;
  }

  window.FocusFlowAuth = {
    getCurrentUser: getCurrentUser,
    login: login,
    signup: signup,
    logout: logout,
    requireAuth: requireAuth,
  };
})();

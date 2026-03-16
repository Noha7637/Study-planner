/**
 * FocusFlow — Planner logic (schedule, subjects, progress, streak, risk)
 * Storage is scoped per user (current user email) so each account has its own data.
 */

var FocusFlowPlanner = (function () {
  "use strict";

  var STORAGE_KEYS = {
    SUBJECTS: "focusflow_subjects",
    AVAILABILITY: "focusflow_availability",
    SCHEDULE: "focusflow_schedule",
    COMPLETED: "focusflow_completed",
    LONGEST_STREAK: "focusflow_longest_streak",
  };

  var DIFFICULTY_WEIGHTS = { easy: 1, medium: 2, hard: 3 };

  function getStorageKey(key) {
    var user = window.FocusFlowAuth && window.FocusFlowAuth.getCurrentUser();
    if (!user || !user.email) return key;
    var suffix = user.email.replace(/[^a-zA-Z0-9]/g, "_");
    return key + "_" + suffix;
  }

  function getStored(key, defaultValue) {
    try {
      var k = getStorageKey(key);
      var raw = localStorage.getItem(k);
      if (raw === null) return defaultValue !== undefined ? defaultValue : null;
      return JSON.parse(raw);
    } catch (e) {
      return defaultValue !== undefined ? defaultValue : null;
    }
  }

  function setStored(key, value) {
    var k = getStorageKey(key);
    localStorage.setItem(k, JSON.stringify(value));
  }

  var subjects = [];
  var availability = {};
  var schedule = [];
  var completedSessions = [];

  var subjectForm, subjectNameInput, examDateInput, difficultySelect, subjectsListEl;
  var hoursPerDayInput, startDateInput, generateBtn, adaptiveBtn;
  var scheduleContainer, scheduleHint, progressStats, riskList;

  function escapeHtml(text) {
    var div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  function formatDate(dateStr) {
    if (!dateStr) return "";
    var d = new Date(dateStr + "T12:00:00");
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  function getTodayStr() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function parseDate(dateStr) {
    return new Date(dateStr + "T12:00:00").getTime();
  }

  function initDates() {
    if (!startDateInput || !startDateInput.value) {
      var today = new Date();
      if (startDateInput) startDateInput.value = today.toISOString().slice(0, 10);
    }
    if (availability.startDate && startDateInput) startDateInput.value = availability.startDate;
    if (availability.hoursPerDay != null && hoursPerDayInput) hoursPerDayInput.value = availability.hoursPerDay;
  }

  function renderSubjects() {
    if (!subjectsListEl) return;
    subjectsListEl.innerHTML = "";
    subjects.forEach(function (subject, index) {
      var li = document.createElement("li");
      var difficultyClass = "difficulty-" + subject.difficulty;
      li.innerHTML =
        '<div><span class="subject-info">' +
        escapeHtml(subject.name) +
        "</span><div class=\"subject-meta\">Exam: " +
        formatDate(subject.examDate) +
        " — <span class=\"difficulty-badge " +
        difficultyClass +
        "\">" +
        subject.difficulty +
        "</span></div></div>" +
        '<button type="button" class="btn btn-small" data-remove="' +
        index +
        '" aria-label="Remove subject">Remove</button>';
      subjectsListEl.appendChild(li);
    });
    subjectsListEl.querySelectorAll("[data-remove]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        removeSubject(Number(btn.getAttribute("data-remove")));
      });
    });
  }

  function removeSubject(index) {
    subjects.splice(index, 1);
    setStored(STORAGE_KEYS.SUBJECTS, subjects);
    renderSubjects();
    renderExamRisk();
  }

  function saveAvailability() {
    if (!hoursPerDayInput || !startDateInput) return;
    availability = {
      hoursPerDay: Number(hoursPerDayInput.value) || 3,
      startDate: startDateInput.value || null,
    };
    setStored(STORAGE_KEYS.AVAILABILITY, availability);
  }

  function generateSchedule() {
    saveAvailability();
    var hoursPerDay = availability.hoursPerDay;
    var startDateStr = availability.startDate;
    if (!subjects.length || !hoursPerDay || !startDateStr) {
      alert("Please add at least one subject, set hours per day, and a start date.");
      return;
    }
    var start = new Date(startDateStr + "T12:00:00");
    var examDates = subjects.map(function (s) {
      return new Date(s.examDate + "T23:59:59").getTime();
    });
    var lastExam = new Date(Math.max.apply(null, examDates));
    var scheduleResult = [];
    var totalDays = Math.ceil((lastExam - start) / (24 * 60 * 60 * 1000)) + 1;
    if (totalDays <= 0) {
      alert("Start date must be before your last exam date.");
      return;
    }
    for (var dayOffset = 0; dayOffset < totalDays; dayOffset++) {
      var currentDate = new Date(start);
      currentDate.setDate(start.getDate() + dayOffset);
      var dateStr = currentDate.toISOString().slice(0, 10);
      var activeSubjects = subjects.filter(function (s) {
        var examDate = new Date(s.examDate + "T23:59:59");
        return currentDate <= examDate;
      });
      if (activeSubjects.length === 0) break;
      var priorities = activeSubjects.map(function (s) {
        var examDate = new Date(s.examDate + "T12:00:00");
        var daysUntilExam = Math.max(0, Math.ceil((examDate - currentDate) / (24 * 60 * 60 * 1000)));
        var urgency = 1 / (daysUntilExam + 1);
        return DIFFICULTY_WEIGHTS[s.difficulty] * urgency;
      });
      var totalPriority = priorities.reduce(function (a, b) {
        return a + b;
      }, 0);
      var daySessions = [];
      activeSubjects.forEach(function (subject, i) {
        var hours = (hoursPerDay * priorities[i]) / totalPriority;
        hours = Math.round(hours * 2) / 2;
        if (hours > 0) {
          daySessions.push({
            subjectId: subject.id,
            subjectName: subject.name,
            hours: hours,
            date: dateStr,
            sessionId: dateStr + "-" + subject.id,
          });
        }
      });
      var dayTotal = daySessions.reduce(function (sum, s) {
        return sum + s.hours;
      }, 0);
      if (daySessions.length && dayTotal < hoursPerDay) {
        daySessions[0].hours = Math.round((daySessions[0].hours + (hoursPerDay - dayTotal)) * 2) / 2;
      }
      scheduleResult.push({ date: dateStr, dayNumber: dayOffset + 1, sessions: daySessions });
    }
    schedule = scheduleResult;
    setStored(STORAGE_KEYS.SCHEDULE, schedule);
    renderSchedule();
    updateDashboard();
    updateStreak();
    renderExamRisk();
  }

  function redistributeMissedHours() {
    if (!schedule.length) {
      alert("Generate a schedule first.");
      return;
    }
    var todayStr = getTodayStr();
    var todayTime = parseDate(todayStr);
    var missedHours = 0;
    var futureDays = [];
    schedule.forEach(function (day) {
      var dayTime = parseDate(day.date);
      if (dayTime < todayTime) {
        day.sessions.forEach(function (s) {
          if (completedSessions.indexOf(s.sessionId) === -1) missedHours += s.hours;
        });
      } else {
        futureDays.push(day);
      }
    });
    if (missedHours <= 0 || futureDays.length === 0) {
      alert("No missed hours to redistribute, or no future days in your schedule.");
      return;
    }
    var extraPerDay = missedHours / futureDays.length;
    futureDays.forEach(function (day) {
      if (day.sessions.length === 0) return;
      var activeSubjectIds = [];
      day.sessions.forEach(function (s) {
        if (activeSubjectIds.indexOf(s.subjectId) === -1) activeSubjectIds.push(s.subjectId);
      });
      var subjectIds = subjects.filter(function (s) {
        return activeSubjectIds.indexOf(s.id) !== -1;
      });
      var priorities = subjectIds.map(function (s) {
        var examDate = new Date(s.examDate + "T12:00:00");
        var currentDate = new Date(day.date + "T12:00:00");
        var daysUntilExam = Math.max(0, Math.ceil((examDate - currentDate) / (24 * 60 * 60 * 1000)));
        return DIFFICULTY_WEIGHTS[s.difficulty] * (1 / (daysUntilExam + 1));
      });
      var totalP = priorities.reduce(function (a, b) {
        return a + b;
      }, 0);
      priorities.forEach(function (p, i) {
        var addHours = Math.round(extraPerDay * (p / totalP) * 2) / 2;
        if (addHours > 0) {
          var existing = day.sessions.find(function (s) {
            return s.subjectId === subjectIds[i].id;
          });
          if (existing) {
            existing.hours += addHours;
          } else {
            day.sessions.push({
              subjectId: subjectIds[i].id,
              subjectName: subjectIds[i].name,
              hours: addHours,
              date: day.date,
              sessionId: day.date + "-" + subjectIds[i].id,
            });
          }
        }
      });
    });
    setStored(STORAGE_KEYS.SCHEDULE, schedule);
    renderSchedule();
    updateDashboard();
    renderExamRisk();
  }

  function renderSchedule() {
    if (!scheduleContainer) return;
    scheduleContainer.innerHTML = "";
    if (!schedule.length) {
      if (scheduleHint) scheduleHint.style.display = "block";
      renderProgress();
      updateDashboard();
      return;
    }
    if (scheduleHint) scheduleHint.style.display = "none";
    schedule.forEach(function (day) {
      var dayBlock = document.createElement("div");
      dayBlock.className = "day-block";
      dayBlock.innerHTML = "<h4>Day " + day.dayNumber + " — " + formatDate(day.date) + "</h4>";
      var list = document.createElement("div");
      day.sessions.forEach(function (session) {
        var isCompleted = completedSessions.indexOf(session.sessionId) !== -1;
        var sessionEl = document.createElement("div");
        sessionEl.className = "session-item";
        sessionEl.setAttribute("data-session-id", session.sessionId);
        sessionEl.innerHTML =
          '<span class="session-name">' +
          session.hours +
          " hour" +
          (session.hours !== 1 ? "s" : "") +
          " " +
          escapeHtml(session.subjectName) +
          '</span><button type="button" class="btn ' +
          (isCompleted ? "btn-done completed" : "btn-done") +
          '" data-session-id="' +
          session.sessionId +
          '">' +
          (isCompleted ? "Done ✓" : "Mark done") +
          "</button>";
        list.appendChild(sessionEl);
      });
      dayBlock.appendChild(list);
      scheduleContainer.appendChild(dayBlock);
    });
    scheduleContainer.querySelectorAll(".btn-done").forEach(function (btn) {
      btn.addEventListener("click", function () {
        toggleSessionCompleted(btn.getAttribute("data-session-id"));
      });
    });
    renderProgress();
    updateDashboard();
    updateStreak();
  }

  function toggleSessionCompleted(sessionId) {
    var index = completedSessions.indexOf(sessionId);
    if (index === -1) completedSessions.push(sessionId);
    else completedSessions.splice(index, 1);
    setStored(STORAGE_KEYS.COMPLETED, completedSessions);
    renderSchedule();
    renderExamRisk();
  }

  function markSessionCompleted(sessionId) {
    if (!sessionId || completedSessions.indexOf(sessionId) !== -1) return;
    completedSessions.push(sessionId);
    setStored(STORAGE_KEYS.COMPLETED, completedSessions);
    renderSchedule();
    renderExamRisk();
  }

  function updateDashboard() {
    var totalHours = 0,
      completedHours = 0;
    schedule.forEach(function (day) {
      day.sessions.forEach(function (s) {
        totalHours += s.hours;
        if (completedSessions.indexOf(s.sessionId) !== -1) completedHours += s.hours;
      });
    });
    var remainingHours = Math.max(0, totalHours - completedHours);
    var percent = totalHours > 0 ? Math.round((completedHours / totalHours) * 100) : 0;
    var bar = document.getElementById("dashboard-progress-bar");
    if (document.getElementById("stat-total-hours")) document.getElementById("stat-total-hours").textContent = totalHours.toFixed(1);
    if (document.getElementById("stat-completed-hours")) document.getElementById("stat-completed-hours").textContent = completedHours.toFixed(1);
    if (document.getElementById("stat-remaining-hours")) document.getElementById("stat-remaining-hours").textContent = remainingHours.toFixed(1);
    if (document.getElementById("stat-percent")) document.getElementById("stat-percent").textContent = percent + "%";
    if (bar) bar.style.width = percent + "%";
    var section = document.getElementById("dashboard-section");
    if (section) section.style.setProperty("--progress-percent", String(percent));
  }

  function getStudiedDates() {
    var set = {};
    completedSessions.forEach(function (id) {
      var parts = id.split("-");
      if (parts.length >= 3) {
        var date = parts[0] + "-" + parts[1] + "-" + parts[2];
        if (date.length >= 10) set[date] = true;
      }
    });
    return Object.keys(set).sort();
  }

  function computeStreaks() {
    var dates = getStudiedDates();
    if (dates.length === 0) return { current: 0, longest: 0 };
    var todayStr = getTodayStr();
    var oneDay = 24 * 60 * 60 * 1000;
    var longest = 1,
      currentRun = 1;
    for (var i = 1; i < dates.length; i++) {
      var prev = parseDate(dates[i - 1]);
      var curr = parseDate(dates[i]);
      if (curr - prev <= oneDay + 1000) currentRun++;
      else currentRun = 1;
      if (currentRun > longest) longest = currentRun;
    }
    var current = 0;
    if (dates.length > 0) {
      var lastDate = dates[dates.length - 1];
      var lastTime = parseDate(lastDate);
      var todayTime = parseDate(todayStr);
      var diffDays = Math.round((todayTime - lastTime) / oneDay);
      if (diffDays <= 1) {
        current = 1;
        var streakEnd = lastTime;
        for (var j = dates.length - 2; j >= 0; j--) {
          var prevTime = parseDate(dates[j]);
          if (streakEnd - prevTime <= oneDay + 1000) {
            current++;
            streakEnd = prevTime;
          } else break;
        }
      }
    }
    var savedLongest = getStored(STORAGE_KEYS.LONGEST_STREAK, 0);
    var longestEver = Math.max(longest, savedLongest);
    if (longestEver > savedLongest) setStored(STORAGE_KEYS.LONGEST_STREAK, longestEver);
    return { current: current, longest: longestEver };
  }

  var STREAK_MESSAGES = [
    "Great job! You're on a {{n}}-day study streak.",
    "Keep it up! {{n}} days in a row.",
    "You're on fire! {{n}}-day streak.",
    "Consistency wins. {{n}} days and counting!",
  ];

  function updateStreak() {
    var streaks = computeStreaks();
    var curEl = document.getElementById("streak-current");
    var longEl = document.getElementById("streak-longest");
    var msgEl = document.getElementById("streak-message");
    if (curEl) curEl.textContent = streaks.current;
    if (longEl) longEl.textContent = streaks.longest;
    if (msgEl) {
      if (streaks.current > 0) {
        var template = STREAK_MESSAGES[streaks.current % STREAK_MESSAGES.length] || STREAK_MESSAGES[0];
        msgEl.textContent = template.replace("{{n}}", streaks.current);
      } else {
        msgEl.textContent = "Mark sessions as done to build your streak!";
      }
    }
  }

  function renderExamRisk() {
    if (!riskList) return;
    riskList.innerHTML = "";
    if (!schedule.length || !subjects.length) return;
    var todayStr = getTodayStr();
    var todayTime = parseDate(todayStr);
    subjects.forEach(function (subject) {
      var required = 0,
        completed = 0;
      schedule.forEach(function (day) {
        day.sessions.forEach(function (s) {
          if (s.subjectId === subject.id) {
            required += s.hours;
            if (completedSessions.indexOf(s.sessionId) !== -1) completed += s.hours;
          }
        });
      });
      var examTime = parseDate(subject.examDate);
      var remainingDays = Math.max(0, Math.ceil((examTime - todayTime) / (24 * 60 * 60 * 1000)));
      var risk = "low";
      var recommend = "";
      if (remainingDays <= 0) {
        risk = "passed";
        recommend = "Exam date passed.";
      } else if (required === 0) {
        risk = "moderate";
      } else {
        var ratio = completed / required;
        if (ratio >= 0.8 && remainingDays >= 7) risk = "low";
        else if (ratio >= 0.5 && remainingDays >= 3) risk = "moderate";
        else risk = "high";
        if (risk === "high") recommend = "Consider increasing daily study hours.";
      }
      var riskLabel = risk === "passed" ? "Done" : risk === "low" ? "Low risk" : risk === "moderate" ? "Moderate risk" : "High risk";
      var div = document.createElement("div");
      div.className = "risk-item";
      div.innerHTML =
        '<div><span class="risk-name">' +
        escapeHtml(subject.name) +
        '</span><div class="risk-recommend">' +
        recommend +
        '</div></div><span class="risk-badge risk-' +
        risk +
        '">' +
        riskLabel +
        "</span>";
      riskList.appendChild(div);
    });
  }

  function renderProgress() {
    if (!progressStats) return;
    var total = schedule.reduce(function (sum, day) {
      return sum + day.sessions.length;
    }, 0);
    var completed = completedSessions.length;
    var percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    progressStats.innerHTML =
      '<p class="progress-text">' +
      completed +
      " of " +
      total +
      ' sessions completed</p><div class="progress-bar-wrap"><div class="progress-bar-fill" style="width: ' +
      percent +
      '%"></div></div>';
  }

  /** For Pomodoro: list of pending sessions for the dropdown */
  function getPendingSessions() {
    var options = [];
    schedule.forEach(function (day) {
      day.sessions.forEach(function (s) {
        if (completedSessions.indexOf(s.sessionId) === -1) {
          options.push({ id: s.sessionId, label: s.subjectName + " — " + formatDate(day.date) + " (" + s.hours + "h)" });
        }
      });
    });
    return options;
  }

  function bindElements() {
    subjectForm = document.getElementById("subject-form");
    subjectNameInput = document.getElementById("subject-name");
    examDateInput = document.getElementById("exam-date");
    difficultySelect = document.getElementById("difficulty");
    subjectsListEl = document.getElementById("subjects-ul");
    hoursPerDayInput = document.getElementById("hours-per-day");
    startDateInput = document.getElementById("start-date");
    generateBtn = document.getElementById("generate-btn");
    adaptiveBtn = document.getElementById("adaptive-btn");
    scheduleContainer = document.getElementById("schedule-container");
    scheduleHint = document.getElementById("schedule-hint");
    progressStats = document.getElementById("progress-stats");
    riskList = document.getElementById("risk-list");
  }

  function attachListeners() {
    if (subjectForm) {
      subjectForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var name = (subjectNameInput && subjectNameInput.value) ? subjectNameInput.value.trim() : "";
        var examDate = examDateInput ? examDateInput.value : "";
        var difficulty = difficultySelect ? difficultySelect.value : "medium";
        if (!name || !examDate) return;
        var subject = {
          id: "subj_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
          name: name,
          examDate: examDate,
          difficulty: difficulty,
        };
        subjects.push(subject);
        setStored(STORAGE_KEYS.SUBJECTS, subjects);
        renderSubjects();
        renderExamRisk();
        if (subjectNameInput) subjectNameInput.value = "";
        if (examDateInput) examDateInput.value = "";
        if (difficultySelect) difficultySelect.value = "medium";
        if (subjectNameInput) subjectNameInput.focus();
      });
    }
    if (hoursPerDayInput) hoursPerDayInput.addEventListener("change", saveAvailability);
    if (startDateInput) startDateInput.addEventListener("change", saveAvailability);
    if (generateBtn) generateBtn.addEventListener("click", generateSchedule);
    if (adaptiveBtn) adaptiveBtn.addEventListener("click", redistributeMissedHours);
  }

  function init() {
    if (!(window.FocusFlowAuth && window.FocusFlowAuth.getCurrentUser())) return;
    bindElements();
    subjects = getStored(STORAGE_KEYS.SUBJECTS, []);
    availability = getStored(STORAGE_KEYS.AVAILABILITY, { hoursPerDay: 3, startDate: null });
    schedule = getStored(STORAGE_KEYS.SCHEDULE, []);
    completedSessions = getStored(STORAGE_KEYS.COMPLETED, []);
    initDates();
    renderSubjects();
    attachListeners();
    if (schedule.length) {
      renderSchedule();
      updateDashboard();
      updateStreak();
      renderExamRisk();
    } else {
      renderProgress();
      updateDashboard();
      updateStreak();
    }
  }

  return {
    init: init,
    getPendingSessions: getPendingSessions,
    markSessionCompleted: markSessionCompleted,
    formatDate: formatDate,
    escapeHtml: escapeHtml,
  };
})();

/**
 * FocusFlow — Pomodoro Study Timer (25 min study, 5 min break)
 * Integrates with planner: when study block ends, user can mark a session as done.
 */

var FocusFlowTimer = (function () {
  "use strict";

  var STUDY_SECONDS = 25 * 60;
  var BREAK_SECONDS = 5 * 60;

  var timerDisplay, timerPhase, timerStartBtn, timerPauseBtn, timerResetBtn;
  var timerMarkDoneArea, timerSessionSelect, timerMarkDoneBtn;

  var timerState = {
    phase: "study",
    secondsLeft: STUDY_SECONDS,
    timerId: null,
  };

  function formatTime(seconds) {
    var m = Math.floor(seconds / 60);
    var s = seconds % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function updateDisplay() {
    if (timerDisplay) timerDisplay.textContent = formatTime(timerState.secondsLeft);
    if (timerPhase) timerPhase.textContent = timerState.phase === "study" ? "Study time" : "Break time";
  }

  function stopTimer() {
    if (timerState.timerId) {
      clearInterval(timerState.timerId);
      timerState.timerId = null;
    }
    if (timerStartBtn) {
      timerStartBtn.disabled = false;
      timerStartBtn.textContent = "Start";
    }
    if (timerPauseBtn) timerPauseBtn.disabled = true;
  }

  function showMarkDoneAfterPomodoro() {
    var options = window.FocusFlowPlanner ? window.FocusFlowPlanner.getPendingSessions() : [];
    if (!timerSessionSelect || !timerMarkDoneArea || !timerMarkDoneBtn) return;
    if (options.length) {
      timerSessionSelect.innerHTML = options
        .map(function (o) {
          var label = window.FocusFlowPlanner ? window.FocusFlowPlanner.escapeHtml(o.label) : o.label;
          return '<option value="' + o.id + '">' + label + "</option>";
        })
        .join("");
      timerMarkDoneArea.hidden = false;
      timerMarkDoneBtn.disabled = false;
    } else {
      timerSessionSelect.innerHTML = "<option value=''>No pending sessions</option>";
      timerMarkDoneArea.hidden = false;
      timerMarkDoneBtn.disabled = true;
    }
  }

  function onTick() {
    timerState.secondsLeft--;
    updateDisplay();
    if (timerState.secondsLeft <= 0) {
      stopTimer();
      if (timerState.phase === "study") {
        timerState.phase = "break";
        timerState.secondsLeft = BREAK_SECONDS;
        updateDisplay();
        showMarkDoneAfterPomodoro();
      } else {
        timerState.phase = "study";
        timerState.secondsLeft = STUDY_SECONDS;
        updateDisplay();
      }
    }
  }

  function bindElements() {
    timerDisplay = document.getElementById("timer-display");
    timerPhase = document.getElementById("timer-phase");
    timerStartBtn = document.getElementById("timer-start");
    timerPauseBtn = document.getElementById("timer-pause");
    timerResetBtn = document.getElementById("timer-reset");
    timerMarkDoneArea = document.getElementById("timer-mark-done");
    timerSessionSelect = document.getElementById("timer-session-select");
    timerMarkDoneBtn = document.getElementById("timer-mark-done-btn");
  }

  function attachListeners() {
    if (timerStartBtn) {
      timerStartBtn.addEventListener("click", function () {
        if (timerState.timerId) {
          stopTimer();
          return;
        }
        timerState.timerId = setInterval(onTick, 1000);
        timerStartBtn.textContent = "Pause";
        if (timerPauseBtn) timerPauseBtn.disabled = false;
      });
    }
    if (timerPauseBtn) {
      timerPauseBtn.addEventListener("click", function () {
        if (timerState.timerId) {
          clearInterval(timerState.timerId);
          timerState.timerId = null;
          if (timerStartBtn) timerStartBtn.textContent = "Start";
          timerPauseBtn.disabled = true;
        }
      });
    }
    if (timerResetBtn) {
      timerResetBtn.addEventListener("click", function () {
        stopTimer();
        timerState.phase = "study";
        timerState.secondsLeft = STUDY_SECONDS;
        updateDisplay();
        if (timerMarkDoneArea) timerMarkDoneArea.hidden = true;
      });
    }
    if (timerMarkDoneBtn && timerSessionSelect) {
      timerMarkDoneBtn.addEventListener("click", function () {
        var id = timerSessionSelect.value;
        if (id && window.FocusFlowPlanner) {
          window.FocusFlowPlanner.markSessionCompleted(id);
        }
        if (timerMarkDoneArea) timerMarkDoneArea.hidden = true;
        timerState.phase = "study";
        timerState.secondsLeft = STUDY_SECONDS;
        updateDisplay();
      });
    }
  }

  function init() {
    bindElements();
    updateDisplay();
    attachListeners();
  }

  return { init: init };
})();

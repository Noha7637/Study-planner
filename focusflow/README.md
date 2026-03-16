# FocusFlow — Smart Study Planner

A simple, beginner-friendly web app that helps students organize their study schedule for exams. Built with **HTML**, **CSS**, and **vanilla JavaScript**—no frameworks or databases. All data is stored in the browser using **localStorage**.

---

## Project structure

```
focusflow/
├── index.html          # Landing page
├── login.html          # Log in
├── signup.html         # Create account
├── dashboard.html      # Study planner dashboard
├── css/
│   └── style.css       # All styles (landing, auth, dashboard)
├── js/
│   ├── auth.js         # Authentication (users, login, signup, logout)
│   ├── planner.js      # Subjects, schedule, progress, streak, exam risk
│   ├── timer.js        # Pomodoro study timer
│   └── dashboard.js    # Dashboard init and wiring
└── README.md
```

---

## User flow

1. **Landing page** (`index.html`) — Hero, features, how it works, benefits. **Get Started** and **Log in** in the nav.
2. **Sign up** (`signup.html`) — Name, email, password. Creates an account and logs you in.
3. **Log in** (`login.html`) — Email and password. Link to create an account.
4. **Dashboard** (`dashboard.html`) — Full study planner (subjects, schedule, timer, progress, streak, exam risk). Shown only when logged in. **Log out** in the nav.

---

## Authentication

- **Storage**: User accounts are stored in **localStorage** (no server).
- **Sign up**: Name, email, password (min 6 characters). Duplicate email is rejected.
- **Log in**: Email and password. Invalid credentials show a clear error message.
- **Log out**: Clears the current user and redirects to the landing page.
- **Protected dashboard**: If you open `dashboard.html` without being logged in, you are redirected to `login.html`.
- **Per-user data**: Each account has its own subjects, schedule, and progress (storage keys are scoped by user email).

---

## How the study planner works (dashboard)

### Inputs

- **Study availability** — Hours per day, start date.
- **Per subject** — Subject name, exam date, difficulty (easy / medium / hard).

### Schedule generation

- **Generate Study Schedule** builds a day-by-day plan from start date until the last exam.
- **Smart priority**: More hours go to subjects with **closer exam dates** and **higher difficulty** (priority = difficulty × urgency).

### Features

- **Progress dashboard** — Total planned hours, completed hours, remaining hours, progress % and bar.
- **Study streak** — Current and longest consecutive days studied, with short motivational messages.
- **Pomodoro timer** — 25 min study, 5 min break. Start, Pause, Reset. When a study block ends, you can mark a session as done.
- **Adapt plan** — Redistribute missed hours from past days across remaining days.
- **Exam risk** — Per-subject risk (Low / Moderate / High) and a tip to increase hours when risk is high.

---

## How to run locally

1. **Get the project**  
   Ensure you have the `focusflow` folder with `index.html`, `login.html`, `signup.html`, `dashboard.html`, `css/style.css`, and the `js/` scripts.

2. **Open in a browser**  
   - **Option A** — Double-click `index.html` (or open it from your file manager).  
   - **Option B** — From the `focusflow` folder run a local server, e.g.:
     ```bash
     npx serve .
     ```
     Then open the URL shown (e.g. `http://localhost:3000`). Using a server is recommended so links between pages work reliably.

3. **Use the app**  
   - Start on the **landing page** → **Get Started** (or **Log in** if you already have an account).  
   - **Sign up** with name, email, password, then you’ll be taken to the **dashboard**.  
   - Add subjects, set hours per day and start date, click **Generate Study Schedule**.  
   - Use **Mark done**, the **Pomodoro timer**, and **Adapt plan** as needed.

---

## Design

- **Landing**: Hero with title and tagline, feature cards, “How it works” steps, benefits list, footer with links.
- **Auth pages**: Centered card with form, error message area, and link to the other auth page.
- **Dashboard**: Nav with app name and user name + Log out, then the full planner layout.
- **Colors**: Blue accent, white and soft gray, green for success. Calm, readable layout with hover effects and responsive behavior.

---

## Code style

- **Vanilla JavaScript** only; no frameworks or build step.
- **Modular scripts**: `auth.js`, `planner.js`, `timer.js`, `dashboard.js` with clear roles and comments.
- **localStorage** for users, current user, and per-user planner data.

Suitable as a **beginner portfolio project** demonstrating a full flow: landing page, auth, and a functional study planner.

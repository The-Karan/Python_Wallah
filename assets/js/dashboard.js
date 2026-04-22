const PLATFORM = window.PYTHON_WALLAH_PLATFORM || {};
const CHECKOUT_KEY = PLATFORM.CHECKOUT_KEY || "python_wallah_checkout";
const FLASH_KEY = PLATFORM.FLASH_KEY || "python_wallah_flash";
const COURSE_CATALOG = PLATFORM.COURSE_CATALOG || {};
const dashboardToast = document.getElementById("dashboard-toast");
const dashboardPage = document.body.dataset.dashboardPage || "overview";

let toastTimer;

function showToast(message) {
  if (!dashboardToast) {
    return;
  }

  dashboardToast.textContent = message;
  dashboardToast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    dashboardToast.classList.remove("is-visible");
  }, 2600);
}

function setText(id, value) {
  const node = document.getElementById(id);
  if (!node || value === undefined || value === null) {
    return;
  }

  node.textContent = String(value);
}

function setNodesText(selector, value) {
  document.querySelectorAll(selector).forEach((node) => {
    node.textContent = value;
  });
}

function setHtml(id, value) {
  const node = document.getElementById(id);
  if (!node || value === undefined || value === null) {
    return;
  }

  node.innerHTML = value;
}

function readCheckout() {
  try {
    const stored = sessionStorage.getItem(CHECKOUT_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

function getCourse(courseName) {
  return (
    COURSE_CATALOG[courseName] ||
    COURSE_CATALOG["Recorded Python Full Course"] ||
    {}
  );
}

function createSnapshot(user, course) {
  const seed = Array.from(String(user.email || user.name || "pythonwallah")).reduce(
    (total, character) => total + character.charCodeAt(0),
    0
  );

  const progressBoost = course.mode === "Live" || String(course.delivery || "").includes("Live") ? 6 : 0;
  const projectBoost = String(course.category || "").includes("AI") ? 8 : 0;

  return {
    streak: 5 + (seed % 7),
    completedLessons: 18 + (seed % 21),
    totalLessons: 60,
    liveSessions: 2 + (seed % 3),
    projectPercent: 52 + (seed % 26) + projectBoost,
    primaryPercent: 48 + (seed % 24) + progressBoost,
    secondaryPercent: 34 + (seed % 28),
  };
}

function getLearner() {
  const checkout = readCheckout();
  const courseName = checkout.courseName || "Recorded Python Full Course";
  const course = getCourse(courseName);

  return {
    checkout,
    course,
    name: checkout.fullName || "Python Learner",
    email: checkout.email || "student@pythonwallah.com",
    phone: checkout.phone || "Not shared",
    city: checkout.city || "Not shared",
    preferredSchedule: checkout.preferredSchedule || "Flexible self-paced",
    requestId: checkout.requestId || `APW-${Date.now().toString().slice(-6)}`,
  };
}

function getUpcomingMondayStart() {
  const now = new Date();
  const nextClass = new Date(now);
  const day = now.getDay();
  let daysUntilMonday = (8 - day) % 7;

  nextClass.setHours(19, 0, 0, 0);

  if (daysUntilMonday === 0 && now >= nextClass) {
    daysUntilMonday = 7;
  }

  nextClass.setDate(now.getDate() + daysUntilMonday);
  return nextClass;
}

function formatUpcomingClass() {
  const nextClass = getUpcomingMondayStart();
  const label = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(nextClass);

  return {
    shortLabel: `Next live session: ${label}`,
    fullLabel: label,
  };
}

function padTimeUnit(value) {
  return String(value).padStart(2, "0");
}

function renderCountdown() {
  const liveStart = getUpcomingMondayStart();
  const difference = Math.max(0, liveStart.getTime() - Date.now());
  const totalSeconds = Math.floor(difference / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  setText("live-start-days", padTimeUnit(days));
  setText("live-start-hours", padTimeUnit(hours));
  setText("live-start-minutes", padTimeUnit(minutes));
  setText("live-start-seconds", padTimeUnit(seconds));
  setText(
    "live-start-copy",
    `Course starting from Monday onwards: ${formatUpcomingClass().fullLabel}`
  );
}

function getSecondaryTrack(courseName) {
  if (courseName === "Recorded Python Full Course") {
    return getCourse("AI & ML Foundation Program");
  }

  if (courseName === "Live Python Full Course") {
    return getCourse("Machine Learning Engineer Track");
  }

  if (courseName === "AI & ML Foundation Program") {
    return getCourse("Machine Learning Engineer Track");
  }

  if (courseName === "Data Analytics with Python") {
    return getCourse("Generative AI Product Builder");
  }

  return getCourse("Live Python Full Course");
}

function setAvatarImage() {
  document.querySelectorAll(".avatar").forEach((avatar) => {
    avatar.innerHTML = '<img src="assets/images/python-wallah-logo.png" alt="Python Wallah logo" />';
  });
}

function setActiveDashboardNav() {
  document.querySelectorAll("[data-dashboard-link]").forEach((link) => {
    const isActive = link.dataset.dashboardLink === dashboardPage;
    link.classList.toggle("is-active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function renderSharedDetails(learner) {
  const { course, name, email, phone, city, preferredSchedule, requestId } = learner;
  const nextClass = formatUpcomingClass();

  setNodesText("#dashboard-user-name, #profile-name, #profile-summary-name", name);
  setText("profile-email", email);
  setText("profile-summary-email", email);
  setText("profile-phone", phone || "Not added yet");
  setText("profile-summary-phone", phone);
  setText("profile-summary-city", city);
  setText("profile-summary-schedule", preferredSchedule);
  setText("profile-course-name", learner.courseName || course.name || learner.checkout.courseName || "");
  setText("profile-teacher-name", course.teacher || "Atuls Patel");
  setText("profile-request-id", requestId);
  setText("profile-duration", course.duration || "16 weeks");
  setText("profile-level", course.level || "Beginner to intermediate");
  setText("profile-support-name", course.support || "Mentor support");
  setText("membership-badge", `${course.category || "Student"} Workspace`);
  setText("course-pill", `${course.category || "Program"} • ${course.mode || course.delivery || "Access live"}`);
  setText("next-class-pill", nextClass.shortLabel);
  setText("next-class-date", nextClass.fullLabel);
  setText(
    "next-class-topic",
    `${course.teacher || "Atuls Patel"} will guide the next session with structured revision and hands-on practice.`
  );
  setText("current-focus", course.dashboardFocus || "Project execution");
  setText("current-project-name", course.projectTitle || "Capstone project");
  setText("course-teacher", course.teacher || "Atuls Patel");
  setText("course-delivery", course.delivery || "Recorded Batch");
  setText("course-support", course.support || "Assignment review");
  setText("course-access", course.access || "Lifetime access");
  setText("course-duration", course.duration || "16 weeks");
  setText("course-level", course.level || "Beginner to intermediate");
  setText("course-outcome", course.outcome || "Project-ready Python");
  setText("enrolled-course-name", learner.checkout.courseName || "Recorded Python Full Course");
  setText("enrolled-course-copy", course.copy || "");
  setText("billing-course-name", learner.checkout.courseName || "Recorded Python Full Course");
  setText("billing-course-price", course.price || "Rs. 15,000");
  setText("billing-request-id", requestId);

  if (document.getElementById("course-syllabus-list")) {
    setHtml(
      "course-syllabus-list",
      (course.syllabus || [])
        .map(
          (item) => `
            <article class="curriculum-item">
              <strong>${item.split(",")[0]}</strong>
              <span>${item}</span>
            </article>
          `
        )
        .join("")
    );
  }
}

function renderOverview(learner) {
  const course = learner.course;
  const secondaryTrack = getSecondaryTrack(learner.checkout.courseName || "Recorded Python Full Course");
  const snapshot = createSnapshot(learner, course);

  setText("stat-streak", `${padTimeUnit(snapshot.streak)} days`);
  setText("stat-lessons", `${snapshot.completedLessons} / ${snapshot.totalLessons}`);
  setText("stat-live", `${padTimeUnit(snapshot.liveSessions)} sessions`);
  setText("stat-projects", `${snapshot.projectPercent}%`);
  setText("primary-track-name", learner.checkout.courseName || "Recorded Python Full Course");
  setText("primary-track-copy", course.detail || course.copy || "");
  setText("primary-progress-text", `${snapshot.primaryPercent}%`);
  setText("secondary-track-name", Object.keys(COURSE_CATALOG).find((name) => COURSE_CATALOG[name] === secondaryTrack) || "Live Python Full Course");
  setText("secondary-track-copy", secondaryTrack.copy || "");
  setText("secondary-progress-text", `${snapshot.secondaryPercent}%`);
  setText("current-module-name", course.dashboardFocus || "Functions and logic building");
  setText("next-module-name", course.nextModule || "File handling, modules, and API requests");
  setText("milestone-one", `${learner.name.split(" ")[0]}'s foundation milestone complete`);
  setText("milestone-two", `${course.dashboardFocus || "Project"} track active`);
  setText("milestone-three", `${course.projectTitle || "Capstone"} review pending`);
  setText("activity-one-time", "Today, 6:40 PM");
  setText("activity-two-time", "Yesterday, 8:15 PM");
  setText("activity-three-time", "2 days ago, 5:00 PM");

  const primaryBar = document.getElementById("primary-progress-bar");
  const secondaryBar = document.getElementById("secondary-progress-bar");

  if (primaryBar) {
    window.requestAnimationFrame(() => {
      primaryBar.style.width = `${snapshot.primaryPercent}%`;
    });
  }

  if (secondaryBar) {
    window.requestAnimationFrame(() => {
      secondaryBar.style.width = `${snapshot.secondaryPercent}%`;
    });
  }
}

function consumeFlashMessage() {
  try {
    const message = sessionStorage.getItem(FLASH_KEY);
    if (!message) {
      return;
    }

    sessionStorage.removeItem(FLASH_KEY);
    showToast(message);
  } catch {
    // Ignore storage errors on read.
  }
}

const learner = getLearner();
learner.courseName = learner.checkout.courseName || "Recorded Python Full Course";

setAvatarImage();
setActiveDashboardNav();
renderSharedDetails(learner);
renderOverview(learner);
renderCountdown();
window.setInterval(renderCountdown, 1000);
consumeFlashMessage();

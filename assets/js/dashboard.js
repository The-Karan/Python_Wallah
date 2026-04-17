const CHECKOUT_KEY = "python_wallah_checkout";
const FLASH_KEY = "python_wallah_flash";

const dashboardToast = document.getElementById("dashboard-toast");
const userNameNodes = document.querySelectorAll("#dashboard-user-name, #profile-name");
const profileEmail = document.getElementById("profile-email");
const profilePhone = document.getElementById("profile-phone");
const avatarNode = document.getElementById("dashboard-avatar");
const membershipBadge = document.getElementById("membership-badge");
const nextClassPill = document.getElementById("next-class-pill");
const nextClassDate = document.getElementById("next-class-date");
const nextClassTopic = document.getElementById("next-class-topic");
const liveStartCopy = document.getElementById("live-start-copy");
const liveStartDays = document.getElementById("live-start-days");
const liveStartHours = document.getElementById("live-start-hours");
const liveStartMinutes = document.getElementById("live-start-minutes");
const liveStartSeconds = document.getElementById("live-start-seconds");
const currentFocus = document.getElementById("current-focus");
const batchTrack = document.getElementById("batch-track");
const statStreak = document.getElementById("stat-streak");
const statLessons = document.getElementById("stat-lessons");
const statLive = document.getElementById("stat-live");
const statProjects = document.getElementById("stat-projects");
const recordedProgressText = document.getElementById("recorded-progress-text");
const liveProgressText = document.getElementById("live-progress-text");
const recordedProgressBar = document.getElementById("recorded-progress-bar");
const liveProgressBar = document.getElementById("live-progress-bar");
const activityOneTime = document.getElementById("activity-one-time");
const activityTwoTime = document.getElementById("activity-two-time");
const activityThreeTime = document.getElementById("activity-three-time");
const milestoneOne = document.getElementById("milestone-one");
const milestoneTwo = document.getElementById("milestone-two");
const milestoneThree = document.getElementById("milestone-three");
const actionButtons = document.querySelectorAll(".dashboard-action");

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

function wordsToInitials(value) {
  return String(value || "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "PW";
}

function readCheckout() {
  try {
    const stored = sessionStorage.getItem(CHECKOUT_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

function loadLearnerProfile() {
  const checkout = readCheckout();
  const courseName = checkout.courseName || "Recorded Python Full Course";

  return {
    name: checkout.fullName || "Python Learner",
    email: checkout.email || "student@atulspythonwallah.com",
    phone: checkout.phone || "",
    courseName,
    initials: wordsToInitials(checkout.fullName || "Python Learner"),
    previewLabel:
      courseName === "Live Python Full Course" ? "Live Batch Preview" : "Recorded Batch Preview",
  };
}

function getSeedValue(text) {
  return Array.from(String(text || "atulspythonwallah")).reduce(
    (total, character) => total + character.charCodeAt(0),
    0
  );
}

function createSnapshot(user) {
  const seed = getSeedValue(user.email || user.name);
  const streak = 5 + (seed % 7);
  const completedLessons = 18 + (seed % 21);
  const totalLessons = 60;
  const liveSessions = 2 + (seed % 3);
  const projectPercent = 52 + (seed % 31);
  const recordedPercent = 48 + (seed % 30);
  const livePercent = 36 + (seed % 28);
  const focusList = [
    "Functions & logic building",
    "File handling and modules",
    "APIs & JSON workflows",
    "OOP and clean project structure",
  ];

  return {
    streak,
    completedLessons,
    totalLessons,
    liveSessions,
    projectPercent,
    recordedPercent,
    livePercent,
    focus: focusList[seed % focusList.length],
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
  const dateLabel = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(nextClass);

  return {
    shortLabel: `Live batch starts: ${dateLabel}`,
    fullLabel: dateLabel,
  };
}

function padTimeUnit(value) {
  return String(value).padStart(2, "0");
}

function renderLiveStartCountdown() {
  const now = new Date();
  const liveStart = getUpcomingMondayStart();
  const difference = Math.max(0, liveStart.getTime() - now.getTime());
  const totalSeconds = Math.floor(difference / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (liveStartDays) {
    liveStartDays.textContent = padTimeUnit(days);
  }

  if (liveStartHours) {
    liveStartHours.textContent = padTimeUnit(hours);
  }

  if (liveStartMinutes) {
    liveStartMinutes.textContent = padTimeUnit(minutes);
  }

  if (liveStartSeconds) {
    liveStartSeconds.textContent = padTimeUnit(seconds);
  }

  if (liveStartCopy) {
    liveStartCopy.textContent = `Course starting from Monday onwards: ${formatUpcomingClass().fullLabel}`;
  }
}

function renderUser(user) {
  const snapshot = createSnapshot(user);
  const nextClass = formatUpcomingClass();

  userNameNodes.forEach((node) => {
    node.textContent = user.name;
  });

  if (profileEmail) {
    profileEmail.textContent = user.email;
  }

  if (profilePhone) {
    profilePhone.textContent = user.phone || "Not added yet";
  }

  if (avatarNode) {
    avatarNode.textContent = user.initials;
  }

  if (membershipBadge) {
    membershipBadge.textContent = user.previewLabel;
  }

  if (nextClassPill) {
    nextClassPill.textContent = nextClass.shortLabel;
  }

  if (nextClassDate) {
    nextClassDate.textContent = nextClass.fullLabel;
  }

  if (nextClassTopic) {
    nextClassTopic.textContent =
      "Course onboarding, Python setup, and the first live mentor-led session start here.";
  }

  if (currentFocus) {
    currentFocus.textContent = snapshot.focus;
  }

  if (batchTrack) {
    batchTrack.textContent =
      user.courseName === "Live Python Full Course" ? "Live Cohort Track" : "Recorded Track";
  }

  if (statStreak) {
    statStreak.textContent = `${padTimeUnit(snapshot.streak)} days`;
  }

  if (statLessons) {
    statLessons.textContent = `${snapshot.completedLessons} / ${snapshot.totalLessons}`;
  }

  if (statLive) {
    statLive.textContent = `${padTimeUnit(snapshot.liveSessions)} sessions`;
  }

  if (statProjects) {
    statProjects.textContent = `${snapshot.projectPercent}%`;
  }

  if (recordedProgressText) {
    recordedProgressText.textContent = `${snapshot.recordedPercent}%`;
  }

  if (liveProgressText) {
    liveProgressText.textContent = `${snapshot.livePercent}%`;
  }

  if (recordedProgressBar) {
    window.requestAnimationFrame(() => {
      recordedProgressBar.style.width = `${snapshot.recordedPercent}%`;
    });
  }

  if (liveProgressBar) {
    window.requestAnimationFrame(() => {
      liveProgressBar.style.width = `${snapshot.livePercent}%`;
    });
  }

  if (activityOneTime) {
    activityOneTime.textContent = "Today, 6:40 PM";
  }

  if (activityTwoTime) {
    activityTwoTime.textContent = "Yesterday, 8:15 PM";
  }

  if (activityThreeTime) {
    activityThreeTime.textContent = "2 days ago, 5:00 PM";
  }

  if (milestoneOne) {
    milestoneOne.textContent = `${user.name.split(" ")[0]}'s Python basics finished`;
  }

  if (milestoneTwo) {
    milestoneTwo.textContent = `${snapshot.focus} track active`;
  }

  if (milestoneThree) {
    milestoneThree.textContent = "Project review unlock close";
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

const learnerProfile = loadLearnerProfile();
renderUser(learnerProfile);
renderLiveStartCountdown();
window.setInterval(renderLiveStartCountdown, 1000);
consumeFlashMessage();

actionButtons.forEach((button) => {
  button.addEventListener("click", () => {
    showToast(`${button.dataset.actionLabel} would open in the full product flow.`);
  });
});

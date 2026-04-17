const CHECKOUT_KEY = "python_wallah_checkout";

const COURSE_CATALOG = {
  "Recorded Python Full Course": {
    copy: "A structured self-paced Python journey with guided projects and revision support.",
    oldPrice: "Rs. 35,000",
    price: "Rs. 15,000",
    amountValue: 15000,
    delivery: "Recorded Batch",
    support: "Assignment review",
    access: "Lifetime access",
    outcome: "Project-ready Python",
    points: [
      "Python basics to advanced logic and functions.",
      "Projects, assignments, and revision support.",
      "Cleaner learning flow with guided progression.",
    ],
  },
  "Live Python Full Course": {
    copy: "A mentor-led Python cohort with live classes, direct help, and stronger accountability.",
    oldPrice: "Rs. 40,000",
    price: "Rs. 17,000",
    amountValue: 17000,
    delivery: "Live Batch",
    support: "Live mentor support",
    access: "Class recordings included",
    outcome: "Live project momentum",
    points: [
      "Live classes with doubt-solving and coding reviews.",
      "Assignments, recordings, and portfolio-ready work.",
      "Faster progress with direct teaching support.",
    ],
  },
};

const enrollForm = document.getElementById("enroll-form");
const courseSelect = document.getElementById("course-name");
const coursePill = document.getElementById("course-pill");
const summaryCourseName = document.getElementById("summary-course-name");
const summaryCourseCopy = document.getElementById("summary-course-copy");
const summaryOldPrice = document.getElementById("summary-old-price");
const summaryPrice = document.getElementById("summary-price");
const summaryDelivery = document.getElementById("summary-delivery");
const summarySupport = document.getElementById("summary-support");
const summaryAccess = document.getElementById("summary-access");
const summaryOutcome = document.getElementById("summary-outcome");
const summaryPoints = document.getElementById("summary-points");

function setSubmitState(isBusy) {
  const submitButton = enrollForm?.querySelector("button[type='submit']");
  if (!submitButton) {
    return;
  }

  if (isBusy) {
    submitButton.dataset.defaultLabel = submitButton.textContent;
    submitButton.disabled = true;
    submitButton.textContent = "Opening payment...";
    return;
  }

  submitButton.disabled = false;
  submitButton.textContent = submitButton.dataset.defaultLabel || "Proceed to Secure Payment";
}

function getSelectedCourseName() {
  const requestedCourse = new URLSearchParams(window.location.search).get("course");
  if (requestedCourse && COURSE_CATALOG[requestedCourse]) {
    return requestedCourse;
  }

  const currentSelection = courseSelect?.value;
  if (currentSelection && COURSE_CATALOG[currentSelection]) {
    return currentSelection;
  }

  return "Recorded Python Full Course";
}

function renderCourseSummary(courseName) {
  const course = COURSE_CATALOG[courseName] || COURSE_CATALOG["Recorded Python Full Course"];

  if (courseSelect) {
    courseSelect.value = courseName;
  }

  if (coursePill) {
    coursePill.textContent = courseName;
  }

  if (summaryCourseName) {
    summaryCourseName.textContent = courseName;
  }

  if (summaryCourseCopy) {
    summaryCourseCopy.textContent = course.copy;
  }

  if (summaryOldPrice) {
    summaryOldPrice.textContent = course.oldPrice;
  }

  if (summaryPrice) {
    summaryPrice.textContent = course.price;
  }

  if (summaryDelivery) {
    summaryDelivery.textContent = course.delivery;
  }

  if (summarySupport) {
    summarySupport.textContent = course.support;
  }

  if (summaryAccess) {
    summaryAccess.textContent = course.access;
  }

  if (summaryOutcome) {
    summaryOutcome.textContent = course.outcome;
  }

  if (summaryPoints) {
    summaryPoints.innerHTML = course.points.map((point) => `<li>${point}</li>`).join("");
  }
}

function createRequestId() {
  return `APW-${Date.now().toString().slice(-6)}`;
}

function saveCheckout(formData) {
  const courseName = String(formData.get("course_name") || "").trim();
  const course = COURSE_CATALOG[courseName] || COURSE_CATALOG["Recorded Python Full Course"];

  sessionStorage.setItem(
    CHECKOUT_KEY,
    JSON.stringify({
      requestId: createRequestId(),
      courseName,
      copy: course.copy,
      oldPrice: course.oldPrice,
      amountLabel: course.price,
      amountValue: course.amountValue,
      delivery: course.delivery,
      support: course.support,
      access: course.access,
      outcome: course.outcome,
      fullName: String(formData.get("full_name") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      phone: String(formData.get("phone") || "").trim(),
      city: String(formData.get("city") || "").trim(),
      qualification: String(formData.get("qualification") || "").trim(),
      preferredSchedule: String(formData.get("preferred_schedule") || "").trim(),
      learningGoal: String(formData.get("learning_goal") || "").trim(),
      createdAt: new Date().toISOString(),
    })
  );
}

function redirectToPayment(courseName) {
  const paymentUrl = new URL("payment.html", window.location.href);
  paymentUrl.searchParams.set("course", courseName);
  window.location.href = paymentUrl.toString();
}

courseSelect?.addEventListener("change", () => {
  const courseName = courseSelect.value;
  renderCourseSummary(courseName);
  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set("course", courseName);
  window.history.replaceState({}, "", nextUrl);
});

enrollForm?.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(enrollForm);
  const courseName = String(formData.get("course_name") || "").trim();

  setSubmitState(true);
  saveCheckout(formData);
  redirectToPayment(courseName);
});

renderCourseSummary(getSelectedCourseName());

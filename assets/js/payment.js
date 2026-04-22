const PLATFORM = window.PYTHON_WALLAH_PLATFORM || {};
const CHECKOUT_KEY = PLATFORM.CHECKOUT_KEY || "python_wallah_checkout";
const FLASH_KEY = PLATFORM.FLASH_KEY || "python_wallah_flash";
const COURSE_CATALOG = PLATFORM.COURSE_CATALOG || {};

const PAYMENT_TIMEOUT_MS = 15 * 60 * 1000;

const elements = {
  toast: document.getElementById("payment-toast"),
  backToEnrollment: document.getElementById("back-to-enrollment"),
  heroCoursePill: document.getElementById("hero-course-pill"),
  heroRequestPill: document.getElementById("hero-request-pill"),
  heroAmountPill: document.getElementById("hero-amount-pill"),
  gatewayTitle: document.getElementById("gateway-title"),
  paymentStatusChip: document.getElementById("payment-status-chip"),
  paymentCourseCategory: document.getElementById("payment-course-category"),
  paymentAmount: document.getElementById("payment-amount"),
  paymentExpiryMinutes: document.getElementById("payment-expiry-minutes"),
  paymentExpirySeconds: document.getElementById("payment-expiry-seconds"),
  paymentTeacher: document.getElementById("payment-teacher"),
  paymentDuration: document.getElementById("payment-duration"),
  paymentLevel: document.getElementById("payment-level"),
  paymentQr: document.getElementById("payment-qr"),
  paymentReference: document.getElementById("payment-reference"),
  paymentProgramName: document.getElementById("payment-program-name"),
  statusCard: document.getElementById("status-card"),
  statusLabel: document.getElementById("status-label"),
  statusTitle: document.getElementById("status-title"),
  statusCopy: document.getElementById("status-copy"),
  checkPaymentButton: document.getElementById("check-payment-btn"),
  retryPaymentButton: document.getElementById("retry-payment-btn"),
  paymentSuccess: document.getElementById("payment-success"),
  upiMethodChip: document.getElementById("upi-method-chip"),
  successTitle: document.getElementById("success-title"),
  successText: document.getElementById("success-text"),
  successTransactionId: document.getElementById("success-transaction-id"),
  successRequestId: document.getElementById("success-request-id"),
  successCourseName: document.getElementById("success-course-name"),
  successAmount: document.getElementById("success-amount"),
  openDashboardButton: document.getElementById("open-dashboard-btn"),
  summaryCourseName: document.getElementById("summary-course-name"),
  summaryCourseCopy: document.getElementById("summary-course-copy"),
  summaryOldPrice: document.getElementById("summary-old-price"),
  summaryPrice: document.getElementById("summary-price"),
  summaryRequestId: document.getElementById("summary-request-id"),
  summaryCategory: document.getElementById("summary-category"),
  summaryTeacher: document.getElementById("summary-teacher"),
  summaryDelivery: document.getElementById("summary-delivery"),
  summaryAccess: document.getElementById("summary-access"),
  summaryDuration: document.getElementById("summary-duration"),
  summaryFullName: document.getElementById("summary-full-name"),
  summaryEmail: document.getElementById("summary-email"),
  summaryPhone: document.getElementById("summary-phone"),
  summaryCity: document.getElementById("summary-city"),
  summarySchedule: document.getElementById("summary-schedule"),
  summaryStart: document.getElementById("summary-start"),
  supportRequestId: document.getElementById("support-request-id"),
};

let toastTimer;
let verifyTimer;
let expiryTimer;
let checkout = null;

function showToast(message) {
  if (!elements.toast) {
    return;
  }

  elements.toast.textContent = message;
  elements.toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    elements.toast.classList.remove("is-visible");
  }, 2800);
}

function setText(node, value) {
  if (!node || value === undefined || value === null) {
    return;
  }

  node.textContent = String(value);
}

function padTimeUnit(value) {
  return String(value).padStart(2, "0");
}

function readSavedCheckout() {
  try {
    const stored = sessionStorage.getItem(CHECKOUT_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

function persistCheckout(nextCheckout) {
  try {
    sessionStorage.setItem(CHECKOUT_KEY, JSON.stringify(nextCheckout));
  } catch {
    // Ignore storage errors for static flow.
  }
}

function getCourse(courseName) {
  return (
    COURSE_CATALOG[courseName] ||
    COURSE_CATALOG["Recorded Python Full Course"] ||
    {}
  );
}

function createFallbackRequestId() {
  return `APW-${Date.now().toString().slice(-6)}`;
}

function createTransactionId() {
  const randomBlock = Math.floor(Math.random() * 900000 + 100000);
  return `TXN-${Date.now().toString().slice(-6)}-${randomBlock}`;
}

function getNextLiveStartLabel(date = new Date()) {
  const now = new Date(date);
  const nextMonday = new Date(now);
  const day = now.getDay();
  let daysUntilMonday = (8 - day) % 7;

  nextMonday.setHours(19, 0, 0, 0);

  if (daysUntilMonday === 0 && now >= nextMonday) {
    daysUntilMonday = 7;
  }

  nextMonday.setDate(now.getDate() + daysUntilMonday);

  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(nextMonday);
}

function getValidTimestamp(value, fallbackValue) {
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : fallbackValue;
}

function resolveLiveStart(course, storedStart) {
  if (storedStart) {
    return storedStart;
  }

  if (course.mode === "Live" || String(course.delivery || "").includes("Live")) {
    return `Batch starts ${getNextLiveStartLabel()}`;
  }

  return course.start || "Instant access after confirmation";
}

function loadCheckout() {
  const params = new URLSearchParams(window.location.search);
  const stored = readSavedCheckout();
  const requestedCourseName = params.get("course") || stored.courseName || "Recorded Python Full Course";
  const course = getCourse(requestedCourseName);
  const courseName =
    requestedCourseName in COURSE_CATALOG
      ? requestedCourseName
      : "Recorded Python Full Course";
  const createdAt =
    stored.createdAt || new Date().toISOString();
  const createdAtMs = getValidTimestamp(createdAt, Date.now());
  const expiresAt =
    stored.expiresAt || new Date(createdAtMs + PAYMENT_TIMEOUT_MS).toISOString();
  const requestId = params.get("requestId") || stored.requestId || createFallbackRequestId();

  return {
    requestId,
    courseName,
    createdAt,
    expiresAt,
    transactionId: stored.transactionId || "",
    paymentStatus: stored.paymentStatus || "pending",
    copy: stored.copy || course.copy || "",
    detail: stored.detail || course.detail || "",
    oldPrice: stored.oldPrice || course.oldPrice || "",
    price: stored.amountLabel || stored.price || course.price || "Rs. 15,000",
    amountValue: stored.amountValue || course.amountValue || 15000,
    qrImage: course.qrImage || "assets/images/payment-15000.png",
    category: course.category || "Python Core",
    teacher: stored.teacher || course.teacher || "Atuls Patel",
    delivery: stored.delivery || course.delivery || "Recorded Batch",
    access: stored.access || course.access || "Lifetime access",
    duration: stored.duration || course.duration || "16 weeks",
    level: stored.level || course.level || "Beginner to intermediate",
    start: resolveLiveStart(course, stored.start),
    fullName: stored.fullName || "Python Learner",
    email: stored.email || "student@pythonwallah.com",
    phone: stored.phone || "Not shared",
    city: stored.city || "Not shared",
    preferredSchedule: stored.preferredSchedule || "Flexible self-paced",
  };
}

function renderCheckout(data) {
  if (elements.backToEnrollment) {
    elements.backToEnrollment.href = `enroll.html?course=${encodeURIComponent(data.courseName)}`;
  }

  setText(elements.heroCoursePill, data.courseName);
  setText(elements.heroRequestPill, `Request ID: ${data.requestId}`);
  setText(elements.heroAmountPill, `Pay ${data.price}`);
  setText(elements.gatewayTitle, `${data.courseName} Payment`);
  setText(elements.paymentCourseCategory, data.category);
  setText(elements.paymentAmount, data.price);
  setText(elements.paymentTeacher, data.teacher);
  setText(elements.paymentDuration, data.duration);
  setText(elements.paymentLevel, data.level);
  setText(elements.paymentReference, data.requestId);
  setText(elements.paymentProgramName, data.courseName);
  setText(elements.summaryCourseName, data.courseName);
  setText(elements.summaryCourseCopy, data.copy);
  setText(elements.summaryOldPrice, data.oldPrice);
  setText(elements.summaryPrice, data.price);
  setText(elements.summaryRequestId, data.requestId);
  setText(elements.summaryCategory, data.category);
  setText(elements.summaryTeacher, data.teacher);
  setText(elements.summaryDelivery, data.delivery);
  setText(elements.summaryAccess, data.access);
  setText(elements.summaryDuration, data.duration);
  setText(elements.summaryFullName, data.fullName);
  setText(elements.summaryEmail, data.email);
  setText(elements.summaryPhone, data.phone);
  setText(elements.summaryCity, data.city);
  setText(elements.summarySchedule, data.preferredSchedule);
  setText(elements.summaryStart, data.start);
  setText(elements.supportRequestId, data.requestId);

  if (elements.paymentQr) {
    elements.paymentQr.src = data.qrImage;
    elements.paymentQr.alt = `${data.courseName} QR payment code`;
  }
}

function setGatewayStatus(kind, chipText, label, title, copy) {
  if (elements.paymentStatusChip) {
    elements.paymentStatusChip.classList.remove(
      "is-pending",
      "is-checking",
      "is-success",
      "is-expired"
    );
    elements.paymentStatusChip.classList.add(kind);
    elements.paymentStatusChip.textContent = chipText;
  }

  if (elements.statusCard) {
    elements.statusCard.classList.remove("is-checking", "is-success", "is-expired");

    if (kind === "is-checking") {
      elements.statusCard.classList.add("is-checking");
    }

    if (kind === "is-success") {
      elements.statusCard.classList.add("is-success");
    }

    if (kind === "is-expired") {
      elements.statusCard.classList.add("is-expired");
    }
  }

  setText(elements.statusLabel, label);
  setText(elements.statusTitle, title);
  setText(elements.statusCopy, copy);
}

function setPendingState(isChecking = false) {
  const chipText = isChecking ? "Checking payment" : "Awaiting payment";
  const label = isChecking ? "Verifying now" : "Payment pending";
  const title = isChecking ? "Checking your payment status" : "Waiting for your QR payment";
  const copy = isChecking
    ? "Hold on for a moment while the gateway verifies the request and payable amount."
    : "Complete the UPI payment using the QR code, then verify the order to unlock the dashboard.";

  setGatewayStatus(isChecking ? "is-checking" : "is-pending", chipText, label, title, copy);

  if (elements.checkPaymentButton) {
    elements.checkPaymentButton.disabled = Boolean(isChecking);
    elements.checkPaymentButton.textContent = isChecking ? "Checking..." : "Check Payment";
  }

  if (elements.retryPaymentButton) {
    elements.retryPaymentButton.hidden = Boolean(isChecking);
    elements.retryPaymentButton.disabled = false;
  }
}

function setExpiredState() {
  window.clearTimeout(verifyTimer);
  setGatewayStatus(
    "is-expired",
    "Request expired",
    "Expired",
    "This payment request timed out",
    "Refresh the request to generate a fresh 15-minute payment window before trying again."
  );

  if (elements.checkPaymentButton) {
    elements.checkPaymentButton.disabled = true;
    elements.checkPaymentButton.textContent = "Expired";
  }

  if (elements.retryPaymentButton) {
    elements.retryPaymentButton.hidden = false;
    elements.retryPaymentButton.disabled = false;
  }
}

function setSuccessState(transactionId) {
  const confirmedTransactionId = transactionId || createTransactionId();

  checkout.paymentStatus = "paid";
  checkout.transactionId = confirmedTransactionId;
  persistCheckout(checkout);

  window.clearInterval(expiryTimer);

  setGatewayStatus(
    "is-success",
    "Payment received",
    "Confirmed",
    "Payment verified successfully",
    `We have marked ${checkout.price} as received for ${checkout.courseName}.`
  );

  if (elements.checkPaymentButton) {
    elements.checkPaymentButton.disabled = true;
    elements.checkPaymentButton.textContent = "Payment Received";
  }

  if (elements.retryPaymentButton) {
    elements.retryPaymentButton.hidden = true;
  }

  if (elements.paymentSuccess) {
    elements.paymentSuccess.hidden = false;
  }

  setText(elements.successTitle, "Your payment has been confirmed successfully.");
  setText(
    elements.successText,
    "Your seat is secured. Continue to the student dashboard to access program details, schedule, resources, notes, quizzes, and AI tools."
  );
  setText(elements.successTransactionId, confirmedTransactionId);
  setText(elements.successRequestId, checkout.requestId);
  setText(elements.successCourseName, checkout.courseName);
  setText(elements.successAmount, checkout.price);
  showToast("Payment successful.");
}

function updateExpiryClock() {
  const expiresAt = getValidTimestamp(checkout.expiresAt, Date.now());
  const difference = Math.max(0, expiresAt - Date.now());
  const totalSeconds = Math.floor(difference / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  setText(elements.paymentExpiryMinutes, padTimeUnit(minutes));
  setText(elements.paymentExpirySeconds, padTimeUnit(seconds));

  if (difference === 0 && checkout.paymentStatus !== "paid") {
    setExpiredState();
  }
}

function startExpiryTimer() {
  window.clearInterval(expiryTimer);
  updateExpiryClock();

  if (checkout.paymentStatus === "paid") {
    return;
  }

  expiryTimer = window.setInterval(updateExpiryClock, 1000);
}

function handleCheckPayment() {
  if (!elements.checkPaymentButton || checkout.paymentStatus === "paid") {
    return;
  }

  const expiresAt = getValidTimestamp(checkout.expiresAt, Date.now());
  if (expiresAt <= Date.now()) {
    setExpiredState();
    showToast("This request expired. Please refresh the payment.");
    return;
  }

  setPendingState(true);
  window.clearTimeout(verifyTimer);
  verifyTimer = window.setTimeout(() => {
    setSuccessState();
  }, 1400);
}

function retryPayment() {
  const now = Date.now();
  checkout.createdAt = new Date(now).toISOString();
  checkout.expiresAt = new Date(now + PAYMENT_TIMEOUT_MS).toISOString();
  checkout.paymentStatus = "pending";
  checkout.transactionId = "";
  persistCheckout(checkout);

  if (elements.paymentSuccess) {
    elements.paymentSuccess.hidden = true;
  }

  setPendingState(false);
  startExpiryTimer();
  showToast("A fresh payment window has been created.");
}

function openDashboard() {
  try {
    sessionStorage.setItem(
      FLASH_KEY,
      `Payment successful for ${checkout.courseName}. Your seat is now reserved.`
    );
  } catch {
    // Ignore storage errors and continue to dashboard.
  }

  window.location.href = "dashboard.html";
}

checkout = loadCheckout();
renderCheckout(checkout);

if (checkout.paymentStatus === "paid") {
  setSuccessState(checkout.transactionId);
} else {
  setPendingState(false);
  startExpiryTimer();
}

if (!readSavedCheckout().courseName && !new URLSearchParams(window.location.search).get("requestId")) {
  showToast("Showing the default payment view because no saved checkout details were found.");
}

elements.checkPaymentButton?.addEventListener("click", handleCheckPayment);
elements.retryPaymentButton?.addEventListener("click", retryPayment);
elements.openDashboardButton?.addEventListener("click", openDashboard);
elements.upiMethodChip?.addEventListener("click", () => {
  showToast("UPI QR is already selected as the active payment method.");
});

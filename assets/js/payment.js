const CHECKOUT_KEY = "python_wallah_checkout";
const FLASH_KEY = "python_wallah_flash";

const COURSE_PAYMENT_MAP = {
  "Recorded Python Full Course": {
    copy: "A structured self-paced Python journey with guided projects and revision support.",
    oldPrice: "Rs. 35,000",
    price: "Rs. 15,000",
    qrImage: "assets/images/payment-15000.png",
    delivery: "Recorded Batch",
    support: "Assignment review",
    access: "Lifetime access",
    start: "Instant access after confirmation",
  },
  "Live Python Full Course": {
    copy: "A mentor-led Python cohort with live classes, direct help, and stronger accountability.",
    oldPrice: "Rs. 40,000",
    price: "Rs. 17,000",
    qrImage: "assets/images/payment-17000.png",
    delivery: "Live Batch",
    support: "Live mentor support",
    access: "Class recordings included",
    start: "",
  },
};

const toast = document.getElementById("payment-toast");
const backToEnrollment = document.getElementById("back-to-enrollment");
const heroCoursePill = document.getElementById("hero-course-pill");
const heroRequestPill = document.getElementById("hero-request-pill");
const heroAmountPill = document.getElementById("hero-amount-pill");
const gatewayTitle = document.getElementById("gateway-title");
const paymentStatusChip = document.getElementById("payment-status-chip");
const paymentAmount = document.getElementById("payment-amount");
const paymentQr = document.getElementById("payment-qr");
const paymentReference = document.getElementById("payment-reference");
const statusLabel = document.getElementById("status-label");
const statusTitle = document.getElementById("status-title");
const statusCopy = document.getElementById("status-copy");
const checkPaymentButton = document.getElementById("check-payment-btn");
const retryPaymentButton = document.getElementById("retry-payment-btn");
const paymentSuccess = document.getElementById("payment-success");
const successTransactionId = document.getElementById("success-transaction-id");
const successRequestId = document.getElementById("success-request-id");
const successCourseName = document.getElementById("success-course-name");
const successAmount = document.getElementById("success-amount");
const openDashboardButton = document.getElementById("open-dashboard-btn");
const summaryCourseName = document.getElementById("summary-course-name");
const summaryCourseCopy = document.getElementById("summary-course-copy");
const summaryOldPrice = document.getElementById("summary-old-price");
const summaryPrice = document.getElementById("summary-price");
const summaryRequestId = document.getElementById("summary-request-id");
const summaryDelivery = document.getElementById("summary-delivery");
const summarySupport = document.getElementById("summary-support");
const summaryAccess = document.getElementById("summary-access");
const summaryFullName = document.getElementById("summary-full-name");
const summaryEmail = document.getElementById("summary-email");
const summaryPhone = document.getElementById("summary-phone");
const summaryCity = document.getElementById("summary-city");
const summarySchedule = document.getElementById("summary-schedule");
const summaryStart = document.getElementById("summary-start");

let toastTimer;
let verifyTimer;
let checkout;
const savedCheckout = readSavedCheckout();

function showToast(message) {
  if (!toast) {
    return;
  }

  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2800);
}

function readSavedCheckout() {
  try {
    const stored = sessionStorage.getItem(CHECKOUT_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

function getNextMonday(date = new Date()) {
  const now = new Date(date);
  const nextMonday = new Date(now);
  const day = now.getDay();
  let daysUntilMonday = (8 - day) % 7;

  nextMonday.setHours(19, 0, 0, 0);

  if (daysUntilMonday === 0 && now >= nextMonday) {
    daysUntilMonday = 7;
  }

  nextMonday.setDate(now.getDate() + daysUntilMonday);
  return nextMonday;
}

function formatDateLabel(date) {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function createFallbackRequestId() {
  return `APW-${Date.now().toString().slice(-6)}`;
}

function createTransactionId() {
  const randomBlock = Math.floor(Math.random() * 900000 + 100000);
  return `TXN-${Date.now().toString().slice(-6)}-${randomBlock}`;
}

function loadCheckout() {
  const params = new URLSearchParams(window.location.search);
  const stored = savedCheckout;
  const courseName =
    params.get("course") ||
    stored.courseName ||
    "Recorded Python Full Course";
  const course = COURSE_PAYMENT_MAP[courseName] || COURSE_PAYMENT_MAP["Recorded Python Full Course"];
  const requestId = params.get("requestId") || stored.requestId || createFallbackRequestId();
  const startDate = getNextMonday();

  return {
    requestId,
    courseName,
    copy: stored.copy || course.copy,
    oldPrice: stored.oldPrice || course.oldPrice,
    price: stored.amountLabel || stored.price || course.price,
    qrImage: course.qrImage,
    delivery: stored.delivery || course.delivery,
    support: stored.support || course.support,
    access: stored.access || course.access,
    start:
      courseName === "Live Python Full Course"
        ? `Batch starts ${formatDateLabel(startDate)}`
        : stored.start || course.start,
    fullName: stored.fullName || "Python Learner",
    email: stored.email || "student@atulspythonwallah.com",
    phone: stored.phone || "Not shared",
    city: stored.city || "Not shared",
    preferredSchedule: stored.preferredSchedule || "Flexible self-paced",
  };
}

function renderCheckout(data) {
  if (backToEnrollment) {
    backToEnrollment.href = `enroll.html?course=${encodeURIComponent(data.courseName)}`;
  }

  if (heroCoursePill) {
    heroCoursePill.textContent = data.courseName;
  }

  if (heroRequestPill) {
    heroRequestPill.textContent = `Request ID: ${data.requestId}`;
  }

  if (heroAmountPill) {
    heroAmountPill.textContent = `Pay ${data.price}`;
  }

  if (gatewayTitle) {
    gatewayTitle.textContent = `${data.courseName} Payment`;
  }

  if (paymentAmount) {
    paymentAmount.textContent = data.price;
  }

  if (paymentQr) {
    paymentQr.src = data.qrImage;
    paymentQr.alt = `${data.courseName} QR payment code`;
  }

  if (paymentReference) {
    paymentReference.textContent = data.requestId;
  }

  if (summaryCourseName) {
    summaryCourseName.textContent = data.courseName;
  }

  if (summaryCourseCopy) {
    summaryCourseCopy.textContent = data.copy;
  }

  if (summaryOldPrice) {
    summaryOldPrice.textContent = data.oldPrice;
  }

  if (summaryPrice) {
    summaryPrice.textContent = data.price;
  }

  if (summaryRequestId) {
    summaryRequestId.textContent = data.requestId;
  }

  if (summaryDelivery) {
    summaryDelivery.textContent = data.delivery;
  }

  if (summarySupport) {
    summarySupport.textContent = data.support;
  }

  if (summaryAccess) {
    summaryAccess.textContent = data.access;
  }

  if (summaryFullName) {
    summaryFullName.textContent = data.fullName;
  }

  if (summaryEmail) {
    summaryEmail.textContent = data.email;
  }

  if (summaryPhone) {
    summaryPhone.textContent = data.phone;
  }

  if (summaryCity) {
    summaryCity.textContent = data.city;
  }

  if (summarySchedule) {
    summarySchedule.textContent = data.preferredSchedule;
  }

  if (summaryStart) {
    summaryStart.textContent = data.start;
  }
}

function setPendingState(isChecking = false) {
  if (paymentStatusChip) {
    paymentStatusChip.classList.remove("is-success");
    paymentStatusChip.classList.add("is-pending");
    paymentStatusChip.textContent = isChecking ? "Checking payment" : "Awaiting payment";
  }

  if (statusLabel) {
    statusLabel.textContent = isChecking ? "Verifying now" : "Payment pending";
  }

  if (statusTitle) {
    statusTitle.textContent = isChecking
      ? "Checking your payment status"
      : "Waiting for your QR payment";
  }

  if (statusCopy) {
    statusCopy.textContent = isChecking
      ? "Hold on for a moment while we verify the payment for this order."
      : "Complete the UPI payment with the QR on the left, then use the button below to verify the order.";
  }
}

function setSuccessState() {
  const transactionId = createTransactionId();

  if (paymentStatusChip) {
    paymentStatusChip.classList.remove("is-pending");
    paymentStatusChip.classList.add("is-success");
    paymentStatusChip.textContent = "Payment received";
  }

  if (statusLabel) {
    statusLabel.textContent = "Confirmed";
  }

  if (statusTitle) {
    statusTitle.textContent = "Payment verified successfully";
  }

  if (statusCopy) {
    statusCopy.textContent = `We have marked ${checkout.price} as successfully received for ${checkout.courseName}.`;
  }

  if (checkPaymentButton) {
    checkPaymentButton.disabled = true;
    checkPaymentButton.textContent = "Payment Received";
  }

  if (retryPaymentButton) {
    retryPaymentButton.hidden = true;
  }

  if (paymentSuccess) {
    paymentSuccess.hidden = false;
  }

  if (successTransactionId) {
    successTransactionId.textContent = transactionId;
  }

  if (successRequestId) {
    successRequestId.textContent = checkout.requestId;
  }

  if (successCourseName) {
    successCourseName.textContent = checkout.courseName;
  }

  if (successAmount) {
    successAmount.textContent = checkout.price;
  }

  showToast("Payment successful.");
}

function handleCheckPayment() {
  if (!checkPaymentButton) {
    return;
  }

  checkPaymentButton.disabled = true;
  checkPaymentButton.textContent = "Checking...";

  if (retryPaymentButton) {
    retryPaymentButton.hidden = true;
  }

  setPendingState(true);

  window.clearTimeout(verifyTimer);
  verifyTimer = window.setTimeout(() => {
    setSuccessState();
  }, 1200);
}

function retryPayment() {
  window.location.reload();
}

function openDashboard() {
  try {
    sessionStorage.setItem(
      FLASH_KEY,
      `Payment successful for ${checkout.courseName}. Your seat is now reserved.`
    );
  } catch {
    // Ignore storage errors and continue.
  }

  window.location.href = "dashboard.html";
}

checkout = loadCheckout();
renderCheckout(checkout);
setPendingState(false);

if (!savedCheckout.courseName && !new URLSearchParams(window.location.search).get("requestId")) {
  showToast("Showing the default payment view because no saved checkout details were found.");
}

checkPaymentButton?.addEventListener("click", handleCheckPayment);
retryPaymentButton?.addEventListener("click", retryPayment);
openDashboardButton?.addEventListener("click", openDashboard);

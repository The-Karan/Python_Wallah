const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".site-nav");
const siteNavLinks = document.querySelectorAll(".site-nav a");
const revealTargets = document.querySelectorAll(".reveal-on-scroll");
const enrollButtons = document.querySelectorAll(".enroll-btn");
const currentYearNodes = document.querySelectorAll("[data-current-year]");
const tiltTargets = document.querySelectorAll("[data-tilt-card]");
const pageKey = document.body.dataset.page || "";

function toggleNav(forceOpen) {
  if (!menuToggle || !siteNav) {
    return;
  }

  const shouldOpen =
    typeof forceOpen === "boolean" ? forceOpen : !siteNav.classList.contains("is-open");

  siteNav.classList.toggle("is-open", shouldOpen);
  menuToggle.setAttribute("aria-expanded", String(shouldOpen));
  document.body.classList.toggle("nav-open", shouldOpen);
}

function setActiveNavigation() {
  if (!pageKey) {
    return;
  }

  siteNavLinks.forEach((link) => {
    const isActive = link.dataset.pageLink === pageKey;
    link.classList.toggle("is-active", isActive);

    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function setupRevealAnimations() {
  if (!revealTargets.length) {
    return;
  }

  const observer = new IntersectionObserver(
    (entries, intersectionObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        entry.target.classList.add("is-visible");
        intersectionObserver.unobserve(entry.target);
      });
    },
    {
      threshold: 0.16,
      rootMargin: "0px 0px -48px 0px",
    }
  );

  revealTargets.forEach((target) => observer.observe(target));
}

function setupEnrollmentButtons() {
  if (!enrollButtons.length) {
    return;
  }

  enrollButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const courseName = button.dataset.course || "Recorded Python Full Course";
      const url = new URL("enroll.html", window.location.href);
      url.searchParams.set("course", courseName);
      window.location.href = url.toString();
    });
  });
}

function setupTiltCards() {
  if (!tiltTargets.length || !window.VanillaTilt) {
    return;
  }

  window.VanillaTilt.init(tiltTargets, {
    max: 7,
    speed: 320,
    scale: 1.01,
    glare: true,
    maxGlare: 0.14,
    gyroscope: true,
  });
}

function syncCurrentYear() {
  const year = new Date().getFullYear();
  currentYearNodes.forEach((node) => {
    node.textContent = String(year);
  });
}

menuToggle?.addEventListener("click", () => toggleNav());

siteNavLinks.forEach((link) => {
  link.addEventListener("click", () => toggleNav(false));
});

document.addEventListener("click", (event) => {
  if (!menuToggle || !siteNav || !siteNav.classList.contains("is-open")) {
    return;
  }

  if (siteNav.contains(event.target) || menuToggle.contains(event.target)) {
    return;
  }

  toggleNav(false);
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 920) {
    toggleNav(false);
  }
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    toggleNav(false);
  }
});

setActiveNavigation();
setupRevealAnimations();
setupEnrollmentButtons();
setupTiltCards();
syncCurrentYear();

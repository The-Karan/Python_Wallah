const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".site-nav");
const siteNavLinks = document.querySelectorAll(".site-nav a");
const yearNode = document.getElementById("year");
const enrollButtons = document.querySelectorAll(".enroll-btn");
const testimonialCards = document.querySelectorAll(".testimonial-card");
const dots = document.querySelectorAll(".dot");
const prevButton = document.getElementById("testimonial-prev");
const nextButton = document.getElementById("testimonial-next");
const revealTargets = document.querySelectorAll(".reveal-on-scroll");

let testimonialIndex = 0;

if (yearNode) {
  yearNode.textContent = new Date().getFullYear();
}

function toggleNav(forceOpen) {
  if (!menuToggle || !siteNav) {
    return;
  }

  const isOpen = typeof forceOpen === "boolean" ? forceOpen : !siteNav.classList.contains("is-open");
  siteNav.classList.toggle("is-open", isOpen);
  menuToggle.setAttribute("aria-expanded", String(isOpen));
}

function renderTestimonial(index) {
  testimonialCards.forEach((card, cardIndex) => {
    card.classList.toggle("is-active", cardIndex === index);
  });

  dots.forEach((dot, dotIndex) => {
    dot.classList.toggle("is-active", dotIndex === index);
  });
}

function stepTestimonial(direction) {
  if (!testimonialCards.length) {
    return;
  }

  testimonialIndex =
    (testimonialIndex + direction + testimonialCards.length) % testimonialCards.length;
  renderTestimonial(testimonialIndex);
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
      threshold: 0.15,
      rootMargin: "0px 0px -40px 0px",
    }
  );

  revealTargets.forEach((target) => observer.observe(target));
}

menuToggle?.addEventListener("click", () => toggleNav());

siteNavLinks.forEach((link) => {
  link.addEventListener("click", () => toggleNav(false));
});

enrollButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const courseName = button.dataset.course || "Recorded Python Full Course";
    const query = new URLSearchParams({
      course: courseName,
    });
    window.location.href = `enroll.html?${query.toString()}`;
  });
});

prevButton?.addEventListener("click", () => stepTestimonial(-1));
nextButton?.addEventListener("click", () => stepTestimonial(1));

if (testimonialCards.length > 1) {
  window.setInterval(() => stepTestimonial(1), 6000);
}

setupRevealAnimations();

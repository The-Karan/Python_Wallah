(function createPythonWallahFloatingUi() {
  if (!document.body) {
    return;
  }

  const assistantDisabled = document.body.dataset.disableAssistant === "true";
  const CHECKOUT_KEY =
    window.PYTHON_WALLAH_PLATFORM?.CHECKOUT_KEY || "python_wallah_checkout";
  const THEME_KEY = "python_wallah_theme";

  const fallbackCatalog = {
    "Recorded Python Full Course": { price: "Rs. 15,000", teacher: "Atuls Patel" },
    "Live Python Full Course": { price: "Rs. 17,000", teacher: "Atuls Patel" },
    "AI & ML Foundation Program": { price: "Rs. 15,000", teacher: "Atuls Patel" },
    "Data Analytics with Python": { price: "Rs. 15,000", teacher: "Atuls Patel" },
    "Machine Learning Engineer Track": { price: "Rs. 17,000", teacher: "Atuls Patel" },
    "Generative AI Product Builder": { price: "Rs. 17,000", teacher: "Atuls Patel" },
  };

  function getLearnerCourseName() {
    try {
      const stored = sessionStorage.getItem(CHECKOUT_KEY);
      const parsed = stored ? JSON.parse(stored) : {};
      return parsed.courseName || "Recorded Python Full Course";
    } catch {
      return "Recorded Python Full Course";
    }
  }

  function getCatalog() {
    return window.PYTHON_WALLAH_PLATFORM?.COURSE_CATALOG || fallbackCatalog;
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getSavedTheme() {
    try {
      const savedTheme = localStorage.getItem(THEME_KEY);
      if (savedTheme === "light" || savedTheme === "dark") {
        return savedTheme;
      }
    } catch {}

    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function applyTheme(theme) {
    const normalizedTheme = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = normalizedTheme;
    document.documentElement.style.colorScheme = normalizedTheme;

    try {
      localStorage.setItem(THEME_KEY, normalizedTheme);
    } catch {}
  }

  function injectStyles() {
    if (document.getElementById("pw-floating-ui-style")) {
      return;
    }

    const style = document.createElement("style");
    style.id = "pw-floating-ui-style";
    style.textContent = `
      :root {
        --pw-float-surface: rgba(255, 255, 255, 0.98);
        --pw-float-surface-soft: rgba(242, 247, 255, 0.96);
        --pw-float-surface-strong: rgba(8, 21, 38, 0.94);
        --pw-float-line: rgba(13, 27, 47, 0.12);
        --pw-float-line-dark: rgba(235, 243, 255, 0.14);
        --pw-float-text: #0f1e34;
        --pw-float-text-soft: #5a6d85;
        --pw-float-text-dark: #f5f9ff;
        --pw-float-accent: #2261dd;
        --pw-float-accent-soft: rgba(34, 97, 221, 0.12);
        --pw-float-gold: #dda240;
        --pw-float-shadow: 0 20px 54px rgba(7, 16, 32, 0.2);
      }

      html[data-theme="dark"] {
        --pw-float-surface: rgba(13, 24, 42, 0.98);
        --pw-float-surface-soft: rgba(18, 31, 54, 0.96);
        --pw-float-surface-strong: rgba(6, 13, 25, 0.96);
        --pw-float-line: rgba(189, 210, 244, 0.14);
        --pw-float-line-dark: rgba(189, 210, 244, 0.14);
        --pw-float-text: #eef4ff;
        --pw-float-text-soft: #b3c1d6;
        --pw-float-text-dark: #f5f9ff;
        --pw-float-accent: #78a6ff;
        --pw-float-accent-soft: rgba(120, 166, 255, 0.18);
        --pw-float-gold: #f0bf6e;
        --pw-float-shadow: 0 22px 58px rgba(0, 0, 0, 0.38);
      }

      .pw-theme-toggle,
      .pw-ai-assistant {
        font-family: "Source Sans 3", "Segoe UI", sans-serif;
      }

      .pw-theme-toggle,
      .pw-ai-toggle {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 58px;
        height: 58px;
        border: 1px solid var(--pw-float-line);
        border-radius: 999px;
        cursor: pointer;
        color: var(--pw-float-text);
        background:
          linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(241, 246, 255, 0.88)),
          var(--pw-float-surface);
        box-shadow: var(--pw-float-shadow);
        transition:
          transform 0.2s ease,
          box-shadow 0.2s ease,
          border-color 0.2s ease,
          background 0.2s ease;
      }

      html[data-theme="dark"] .pw-theme-toggle,
      html[data-theme="dark"] .pw-ai-toggle {
        color: var(--pw-float-text-dark);
        background:
          linear-gradient(180deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.02)),
          var(--pw-float-surface);
      }

      .pw-theme-toggle:hover,
      .pw-ai-toggle:hover,
      .pw-ai-suggestion:hover,
      .pw-ai-send:hover {
        transform: translateY(-2px);
      }

      .pw-theme-toggle:hover,
      .pw-ai-toggle:hover {
        border-color: rgba(34, 97, 221, 0.24);
      }

      .pw-theme-toggle:focus-visible,
      .pw-ai-toggle:focus-visible,
      .pw-ai-suggestion:focus-visible,
      .pw-ai-input:focus-visible,
      .pw-ai-send:focus-visible {
        outline: 3px solid rgba(34, 97, 221, 0.28);
        outline-offset: 3px;
      }

      .pw-theme-toggle {
        position: fixed;
        left: 18px;
        bottom: 18px;
        z-index: 94;
      }

      .pw-theme-toggle svg,
      .pw-ai-toggle svg {
        width: 24px;
        height: 24px;
      }

      .pw-theme-toggle-label {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        padding: 0;
        overflow: hidden;
        clip: rect(0 0 0 0);
        white-space: nowrap;
        border: 0;
      }

      .pw-ai-assistant {
        position: fixed;
        right: 18px;
        bottom: 18px;
        z-index: 95;
      }

      .pw-ai-assistant button,
      .pw-ai-assistant input {
        font: inherit;
      }

      .pw-ai-toggle {
        color: #ffffff;
        border-color: transparent;
        background: linear-gradient(135deg, #2261dd, #5b8ef5 52%, #89b2ff 100%);
      }

      .pw-ai-toggle-icon {
        display: inline-grid;
        place-items: center;
      }

      .pw-ai-panel {
        position: absolute;
        right: 0;
        bottom: 72px;
        width: min(360px, calc(100vw - 28px));
        border-radius: 24px;
        border: 1px solid var(--pw-float-line);
        background: var(--pw-float-surface);
        color: var(--pw-float-text);
        box-shadow: var(--pw-float-shadow);
        overflow: hidden;
        transform: translateY(10px) scale(0.98);
        transform-origin: bottom right;
        opacity: 0;
        pointer-events: none;
        transition: transform 0.22s ease, opacity 0.22s ease;
      }

      .pw-ai-assistant.is-open .pw-ai-panel {
        transform: translateY(0) scale(1);
        opacity: 1;
        pointer-events: auto;
      }

      .pw-ai-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        padding: 18px 18px 14px;
        color: var(--pw-float-text-dark);
        background:
          radial-gradient(circle at top right, rgba(221, 162, 64, 0.26), transparent 28%),
          linear-gradient(145deg, rgba(8, 21, 38, 0.98), rgba(18, 39, 72, 0.96));
      }

      .pw-ai-head strong,
      .pw-ai-head span {
        display: block;
      }

      .pw-ai-head span {
        margin-top: 4px;
        font-size: 0.88rem;
        color: rgba(243, 247, 255, 0.8);
      }

      .pw-ai-status {
        display: inline-flex;
        align-items: center;
        min-height: 34px;
        padding: 0 12px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.12);
        border: 1px solid rgba(255, 255, 255, 0.16);
        font-size: 0.76rem;
        font-weight: 700;
        white-space: nowrap;
      }

      .pw-ai-body {
        display: grid;
        gap: 14px;
        padding: 16px 16px 18px;
      }

      .pw-ai-suggestions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .pw-ai-suggestion {
        border: 1px solid var(--pw-float-line);
        border-radius: 999px;
        background: var(--pw-float-accent-soft);
        color: var(--pw-float-accent);
        padding: 8px 12px;
        cursor: pointer;
        font-weight: 700;
      }

      .pw-ai-messages {
        display: grid;
        gap: 10px;
        max-height: 320px;
        padding-right: 4px;
        overflow: auto;
      }

      .pw-ai-message {
        max-width: 88%;
        padding: 12px 14px;
        border-radius: 18px;
        line-height: 1.6;
        font-size: 0.95rem;
        white-space: pre-wrap;
      }

      .pw-ai-message.is-assistant {
        justify-self: start;
        background: var(--pw-float-surface-soft);
        color: var(--pw-float-text);
        border-top-left-radius: 8px;
      }

      .pw-ai-message.is-user {
        justify-self: end;
        background: linear-gradient(135deg, #2261dd, #5b8ef5);
        color: #ffffff;
        border-top-right-radius: 8px;
      }

      .pw-ai-form {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 10px;
      }

      .pw-ai-input {
        min-height: 48px;
        padding: 0 14px;
        border: 1px solid var(--pw-float-line);
        border-radius: 16px;
        color: var(--pw-float-text);
        background: var(--pw-float-surface-soft);
      }

      .pw-ai-send {
        min-width: 84px;
        min-height: 48px;
        border: 0;
        border-radius: 16px;
        cursor: pointer;
        font-weight: 700;
        color: #ffffff;
        background: linear-gradient(135deg, #2261dd, #5b8ef5);
      }

      .pw-ai-send:disabled {
        opacity: 0.72;
        cursor: not-allowed;
      }

      @media (max-width: 680px) {
        .pw-theme-toggle {
          left: 12px;
          bottom: 12px;
        }

        .pw-ai-assistant {
          right: 12px;
          bottom: 12px;
        }

        .pw-ai-panel {
          width: min(340px, calc(100vw - 24px));
        }
      }
    `;

    document.head.appendChild(style);
  }

  function createThemeToggle() {
    if (document.querySelector(".pw-theme-toggle")) {
      return document.querySelector(".pw-theme-toggle");
    }

    const button = document.createElement("button");
    button.className = "pw-theme-toggle";
    button.type = "button";
    button.innerHTML = `
      <span class="pw-theme-toggle-label">Toggle color theme</span>
      <span class="pw-theme-toggle-icon" aria-hidden="true"></span>
    `;

    document.body.appendChild(button);
    return button;
  }

  function updateThemeToggle(button) {
    const isDark = document.documentElement.dataset.theme === "dark";
    const nextThemeLabel = isDark ? "Switch to light theme" : "Switch to dark theme";
    const iconNode = button.querySelector(".pw-theme-toggle-icon");

    button.setAttribute("aria-label", nextThemeLabel);
    button.setAttribute("title", nextThemeLabel);
    iconNode.innerHTML = isDark
      ? `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4.2"></circle>
          <path d="M12 2.5v2.2M12 19.3v2.2M4.7 4.7l1.6 1.6M17.7 17.7l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.7 19.3l1.6-1.6M17.7 6.3l1.6-1.6"></path>
        </svg>
      `
      : `
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M20.2 14.5A8.8 8.8 0 0 1 9.5 3.8a.6.6 0 0 0-.8-.7A9.8 9.8 0 1 0 20.9 15a.6.6 0 0 0-.7-.5Z"></path>
        </svg>
      `;
  }

  function createAssistantMarkup() {
    const container = document.createElement("div");
    container.className = "pw-ai-assistant";
    container.innerHTML = `
      <button class="pw-ai-toggle" type="button" aria-expanded="false" aria-controls="pw-ai-panel" aria-label="Open AI assistant" title="Open AI assistant">
        <span class="pw-ai-toggle-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M7.5 9.5h9M7.5 13h6M8.7 18.2l-3.4 2.4.7-4A7.8 7.8 0 1 1 20 12.1a7.7 7.7 0 0 1-7.7 7.7H8.7Z"></path>
          </svg>
        </span>
      </button>
      <section class="pw-ai-panel" id="pw-ai-panel" aria-label="Python Wallah AI assistant" aria-hidden="true">
        <div class="pw-ai-head">
          <div>
            <strong>Python Wallah Assistant</strong>
            <span>Ask about programs, payment, dashboard tools, notes, quizzes, or AI interview prep.</span>
          </div>
          <span class="pw-ai-status" id="pw-ai-status">Ready</span>
        </div>
        <div class="pw-ai-body">
          <div class="pw-ai-suggestions">
            <button class="pw-ai-suggestion" type="button" data-message="Compare the main courses for me">Compare courses</button>
            <button class="pw-ai-suggestion" type="button" data-message="How does the payment flow work?">Payment help</button>
            <button class="pw-ai-suggestion" type="button" data-message="What can I do in the AI Lab?">AI Lab tools</button>
          </div>
          <div class="pw-ai-messages" id="pw-ai-messages"></div>
          <form class="pw-ai-form" id="pw-ai-form">
            <input class="pw-ai-input" id="pw-ai-input" type="text" placeholder="Ask about courses, dashboard, notes, or quizzes" autocomplete="off" />
            <button class="pw-ai-send" id="pw-ai-send" type="submit">Send</button>
          </form>
        </div>
      </section>
    `;

    document.body.appendChild(container);
    return container;
  }

  function getFallbackReply(message) {
    const text = message.toLowerCase();
    const catalog = getCatalog();
    const learnerCourse = getLearnerCourseName();
    const courseNames = Object.keys(catalog);

    if (text.includes("compare") || text.includes("course")) {
      const comparison = courseNames
        .slice(0, 4)
        .map((courseName) => {
          const course = catalog[courseName];
          return `${courseName} starts at ${course.price || "Rs. 15,000"} and is taught by ${course.teacher || "Atuls Patel"}.`;
        })
        .join(" ");
      return `${comparison} Open the Catalog page for the full six-program comparison.`;
    }

    if (text.includes("payment")) {
      return "The payment gateway keeps the course name, amount, request ID, teacher, and QR visible together so the learner can verify everything before confirming payment.";
    }

    if (
      text.includes("ai lab") ||
      text.includes("notes") ||
      text.includes("quiz") ||
      text.includes("interview")
    ) {
      return "The AI Lab can generate revision notes, create topic quizzes, and run a mock interview flow. The Resources page also links straight into those tools.";
    }

    if (text.includes("dashboard")) {
      return "The dashboard is multi-page now with overview, courses, schedule, resources, and profile sections so learners can move around the platform more comfortably.";
    }

    if (text.includes("teacher")) {
      return "The core programs show Atuls Patel as the teacher, and the site carries that identity across the course and dashboard experience.";
    }

    return `You are currently closest to the ${learnerCourse} path. I can help with course selection, payment clarity, dashboard navigation, notes, quizzes, or AI interview practice.`;
  }

  async function requestReply(message, history) {
    const payload = {
      mode: "chat",
      message,
      history,
      pageTitle: document.title,
      pagePath: window.location.pathname || window.location.href,
      courseName: getLearnerCourseName(),
    };

    try {
      const response = await fetch("/api/gemini", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Assistant backend unavailable");
      }

      const data = await response.json();
      const text = typeof data.text === "string" ? data.text.trim() : "";

      if (!text) {
        throw new Error("Empty assistant response");
      }

      return {
        source: data.source || "assistant",
        text,
      };
    } catch {
      return {
        source: "fallback",
        text: getFallbackReply(message),
      };
    }
  }

  injectStyles();
  applyTheme(getSavedTheme());

  const themeButton = createThemeToggle();
  updateThemeToggle(themeButton);
  themeButton.addEventListener("click", () => {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    updateThemeToggle(themeButton);
  });

  if (assistantDisabled) {
    return;
  }

  const container = createAssistantMarkup();
  const toggleButton = container.querySelector(".pw-ai-toggle");
  const panel = container.querySelector(".pw-ai-panel");
  const form = container.querySelector("#pw-ai-form");
  const input = container.querySelector("#pw-ai-input");
  const sendButton = container.querySelector("#pw-ai-send");
  const statusNode = container.querySelector("#pw-ai-status");
  const messagesNode = container.querySelector("#pw-ai-messages");
  const suggestionButtons = container.querySelectorAll(".pw-ai-suggestion");

  const history = [];

  function addMessage(role, text) {
    const node = document.createElement("div");
    node.className = `pw-ai-message is-${role}`;
    node.innerHTML = escapeHtml(text);
    messagesNode.appendChild(node);
    messagesNode.scrollTop = messagesNode.scrollHeight;
  }

  function setStatus(text) {
    statusNode.textContent = text;
  }

  function togglePanel(forceOpen) {
    const shouldOpen =
      typeof forceOpen === "boolean"
        ? forceOpen
        : !container.classList.contains("is-open");

    container.classList.toggle("is-open", shouldOpen);
    toggleButton.setAttribute("aria-expanded", String(shouldOpen));
    panel.setAttribute("aria-hidden", String(!shouldOpen));

    if (shouldOpen) {
      window.setTimeout(() => input.focus(), 80);
    }
  }

  async function sendMessage(message) {
    const cleanMessage = String(message || "").trim();
    if (!cleanMessage) {
      return;
    }

    togglePanel(true);
    addMessage("user", cleanMessage);
    history.push({ role: "user", text: cleanMessage });
    input.value = "";
    sendButton.disabled = true;
    setStatus("Thinking...");

    const reply = await requestReply(cleanMessage, history);
    addMessage("assistant", reply.text);
    history.push({ role: "assistant", text: reply.text });
    sendButton.disabled = false;
    setStatus(reply.source === "gemini" ? "Gemini live" : "Smart fallback");
  }

  toggleButton.addEventListener("click", () => togglePanel());
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    sendMessage(input.value);
  });

  suggestionButtons.forEach((button) => {
    button.addEventListener("click", () => {
      sendMessage(button.dataset.message || "");
    });
  });

  document.addEventListener("click", (event) => {
    if (!container.classList.contains("is-open")) {
      return;
    }

    if (container.contains(event.target)) {
      return;
    }

    togglePanel(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      togglePanel(false);
    }
  });

  addMessage(
    "assistant",
    "I can help with programs, fees, payment, dashboard pages, notes, quizzes, and interview prep. Ask anything."
  );
})();

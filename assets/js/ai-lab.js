const PLATFORM = window.PYTHON_WALLAH_PLATFORM || {};
const CHECKOUT_KEY = PLATFORM.CHECKOUT_KEY || "python_wallah_checkout";
const COURSE_CATALOG = PLATFORM.COURSE_CATALOG || {};

const notesForm = document.getElementById("notes-form");
const notesCourse = document.getElementById("notes-course");
const notesTopic = document.getElementById("notes-topic");
const notesStatus = document.getElementById("notes-status");
const notesOutput = document.getElementById("notes-output");

const quizForm = document.getElementById("quiz-form");
const quizCourse = document.getElementById("quiz-course");
const quizTopic = document.getElementById("quiz-topic");
const quizDifficulty = document.getElementById("quiz-difficulty");
const quizQuestionCount = document.getElementById("quiz-question-count");
const quizStatus = document.getElementById("quiz-status");
const quizOutput = document.getElementById("quiz-output");

const interviewSetupForm = document.getElementById("interview-setup-form");
const interviewCourse = document.getElementById("interview-course");
const interviewRole = document.getElementById("interview-role");
const interviewTopic = document.getElementById("interview-topic");
const interviewStatus = document.getElementById("interview-status");
const interviewThread = document.getElementById("interview-thread");
const interviewAnswerForm = document.getElementById("interview-answer-form");
const interviewAnswer = document.getElementById("interview-answer");
const resetInterviewButton = document.getElementById("reset-interview-btn");

const defaultCourseName = "Recorded Python Full Course";

let interviewState = {
  active: false,
  courseName: defaultCourseName,
  role: "Python developer",
  topic: "Python fundamentals",
  history: [],
};

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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
  return COURSE_CATALOG[courseName] || COURSE_CATALOG[defaultCourseName] || {};
}

function getSelectedOrDefaultCourse() {
  const checkout = readCheckout();
  return checkout.courseName && COURSE_CATALOG[checkout.courseName]
    ? checkout.courseName
    : defaultCourseName;
}

function getCourseTopicSeed(courseName) {
  const course = getCourse(courseName);
  return {
    notes: course.nextModule || course.dashboardFocus || course.syllabus?.[0] || "Python fundamentals",
    quiz: course.dashboardFocus || course.syllabus?.[0] || "Problem solving",
    interview: course.projectTitle || course.dashboardFocus || "Project execution",
  };
}

function setStatus(node, text, state) {
  if (!node) {
    return;
  }

  node.textContent = text;
  node.classList.remove("is-live", "is-fallback", "is-busy");

  if (state) {
    node.classList.add(state);
  }
}

function populateCourseSelect(selectElement, selectedCourseName) {
  if (!selectElement) {
    return;
  }

  selectElement.innerHTML = Object.keys(COURSE_CATALOG)
    .map(
      (courseName) =>
        `<option value="${escapeHtml(courseName)}"${courseName === selectedCourseName ? " selected" : ""}>${escapeHtml(courseName)}</option>`
    )
    .join("");
}

function syncTopicPlaceholders(courseName) {
  const seed = getCourseTopicSeed(courseName);

  if (notesTopic && !notesTopic.value.trim()) {
    notesTopic.value = seed.notes;
  }

  if (quizTopic && !quizTopic.value.trim()) {
    quizTopic.value = seed.quiz;
  }

  if (interviewTopic && !interviewTopic.value.trim()) {
    interviewTopic.value = seed.interview;
  }
}

function requestAi(payload) {
  return fetch("/api/gemini", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  }).then(async (response) => {
    if (!response.ok) {
      throw new Error("AI route unavailable");
    }

    const data = await response.json();
    if (!data || data.ok === false) {
      throw new Error("AI response unavailable");
    }

    return data;
  });
}

function buildLocalNotes(courseName, topic) {
  return {
    source: "fallback",
    text: [
      `## ${topic}`,
      "",
      "### Big Picture",
      `${topic} matters because it connects theory to practical delivery inside ${courseName}.`,
      "",
      "### Core Ideas",
      `- Define ${topic} in simple, working language.`,
      `- Understand where ${topic} appears in assignments, projects, and debugging.`,
      `- Link ${topic} to clean structure, correctness, and revision.`,
      "",
      "### Example",
      `Use ${topic} in one mini workflow, then explain why that implementation is reliable and easier to maintain.`,
      "",
      "### Common Mistakes",
      "- Memorizing without writing code",
      "- Ignoring edge cases and failure paths",
      "- Moving on without revision or self-testing",
      "",
      "### Revision Checklist",
      `- Can you explain ${topic} clearly?`,
      `- Can you code it without looking it up?`,
      `- Can you mention it confidently in an interview?`,
    ].join("\n"),
  };
}

function buildLocalQuiz(courseName, topic, difficulty, questionCount) {
  return {
    source: "fallback",
    quiz: {
      title: `${topic} Practice Quiz`,
      instructions: `A ${difficulty} quiz for the ${courseName} path. Choose the best answer for each question.`,
      questions: Array.from({ length: questionCount }, (_, index) => ({
        question: `Q${index + 1}. Which approach shows a strong understanding of ${topic}?`,
        options: [
          `Apply ${topic} to a realistic coding or project scenario`,
          `Memorize the name of ${topic} without examples`,
          `Skip basics and only depend on copied code`,
          `Avoid debugging or revision after using ${topic}`,
        ],
        answerIndex: 0,
        explanation: `${topic} becomes valuable when the learner can apply it in real coding flow and explain the reasoning.`,
      })),
    },
  };
}

function buildLocalInterviewReply(role, topic, action, history) {
  const assistantTurns = history.filter((item) => item.role === "assistant").length;
  const lastUserAnswer = [...history].reverse().find((item) => item.role === "user")?.text || "";
  const questions = [
    `How would you explain ${topic} to a beginner applying for a ${role} role?`,
    `What is one project example where ${topic} improves the quality of your solution?`,
    `What mistake do candidates make with ${topic}, and how would you avoid it?`,
    `How would you debug a failure related to ${topic} in a real codebase?`,
  ];
  const nextQuestion = questions[assistantTurns % questions.length];

  if (action === "start") {
    return {
      source: "fallback",
      text: `Welcome to your mock interview for a ${role} path. First question: ${nextQuestion}`,
    };
  }

  const feedback =
    lastUserAnswer.length > 180
      ? "Good depth. Tighten the structure slightly and make the main point land faster."
      : "Promising answer. Add one concrete example and a clearer why behind your approach.";

  return {
    source: "fallback",
    text: `${feedback}\n\nNext question: ${nextQuestion}`,
  };
}

function formatRichText(text) {
  const lines = String(text || "").split("\n");
  let html = "";
  let listItems = [];

  function flushList() {
    if (!listItems.length) {
      return;
    }

    html += `<ul>${listItems.join("")}</ul>`;
    listItems = [];
  }

  lines.forEach((line) => {
    const trimmed = line.trim();

    if (!trimmed) {
      flushList();
      return;
    }

    if (trimmed.startsWith("### ")) {
      flushList();
      html += `<h4>${escapeHtml(trimmed.slice(4))}</h4>`;
      return;
    }

    if (trimmed.startsWith("## ")) {
      flushList();
      html += `<h3>${escapeHtml(trimmed.slice(3))}</h3>`;
      return;
    }

    if (trimmed.startsWith("- ")) {
      listItems.push(`<li>${escapeHtml(trimmed.slice(2))}</li>`);
      return;
    }

    flushList();
    html += `<p>${escapeHtml(trimmed)}</p>`;
  });

  flushList();
  return `<div class="notes-stack">${html}</div>`;
}

function renderNotes(text) {
  if (!notesOutput) {
    return;
  }

  notesOutput.innerHTML = formatRichText(text);
}

function renderQuiz(quiz) {
  if (!quizOutput || !quiz?.questions?.length) {
    return;
  }

  quizOutput.innerHTML = `
    <div class="quiz-shell">
      <h3>${escapeHtml(quiz.title || "Generated Quiz")}</h3>
      <p>${escapeHtml(quiz.instructions || "Choose the best answer for each question.")}</p>
      <form class="quiz-form" id="generated-quiz-form">
        ${quiz.questions
          .map(
            (item, index) => `
              <article class="quiz-card">
                <strong>${escapeHtml(item.question || `Question ${index + 1}`)}</strong>
                <div class="quiz-options">
                  ${(item.options || [])
                    .map(
                      (option, optionIndex) => `
                        <label class="quiz-option">
                          <input type="radio" name="question-${index}" value="${optionIndex}" />
                          <span>${escapeHtml(option)}</span>
                        </label>
                      `
                    )
                    .join("")}
                </div>
              </article>
            `
          )
          .join("")}
        <div class="quiz-footer">
          <button class="solid-btn" type="submit">Submit Quiz</button>
          <span class="assistant-badge">Interactive scoring</span>
        </div>
      </form>
      <div class="quiz-review" id="quiz-review"></div>
    </div>
  `;

  const generatedQuizForm = document.getElementById("generated-quiz-form");
  const reviewNode = document.getElementById("quiz-review");

  generatedQuizForm?.addEventListener("submit", (event) => {
    event.preventDefault();

    let correctCount = 0;
    const reviewHtml = quiz.questions
      .map((item, index) => {
        const selected = generatedQuizForm.querySelector(`input[name="question-${index}"]:checked`);
        const selectedIndex = selected ? Number(selected.value) : -1;
        const expectedIndex = Number(item.answerIndex);
        const isCorrect = selectedIndex === expectedIndex;

        if (isCorrect) {
          correctCount += 1;
        }

        return `
          <article class="quiz-review-card">
            <strong>${escapeHtml(item.question || `Question ${index + 1}`)}</strong>
            <span>${isCorrect ? "Correct answer." : `Correct option: ${escapeHtml(item.options?.[expectedIndex] || "Not available")}`}</span>
            <span>${escapeHtml(item.explanation || "Review this concept once more to strengthen understanding.")}</span>
          </article>
        `;
      })
      .join("");

    reviewNode.innerHTML = `
      <article class="score-banner">
        <strong>Your score: ${correctCount} / ${quiz.questions.length}</strong>
        <span>${correctCount === quiz.questions.length ? "Excellent work. You’re ready for the next topic." : "Good progress. Review the explanations below and retry if needed."}</span>
      </article>
      ${reviewHtml}
    `;
    reviewNode.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function appendInterviewMessage(role, text) {
  if (!interviewThread) {
    return;
  }

  const node = document.createElement("div");
  node.className = `thread-message is-${role}`;
  node.textContent = text;
  interviewThread.appendChild(node);
  interviewThread.scrollTop = interviewThread.scrollHeight;
}

function resetInterviewThread() {
  if (!interviewThread) {
    return;
  }

  interviewThread.innerHTML = `
    <div class="thread-message is-assistant">
      Start a mock interview and the AI will begin with a realistic question for your selected role.
    </div>
  `;
}

async function handleNotesSubmit(event) {
  event.preventDefault();

  const courseName = notesCourse?.value || defaultCourseName;
  const topic = notesTopic?.value.trim() || getCourseTopicSeed(courseName).notes;

  setStatus(notesStatus, "Generating notes...", "is-busy");
  notesOutput.innerHTML = `<div class="result-placeholder">Building a cleaner revision sheet for ${escapeHtml(topic)}...</div>`;

  try {
    const response = await requestAi({
      mode: "notes",
      courseName,
      topic,
    });

    renderNotes(response.text || buildLocalNotes(courseName, topic).text);
    setStatus(
      notesStatus,
      response.source === "gemini" ? "Gemini live" : "Demo fallback",
      response.source === "gemini" ? "is-live" : "is-fallback"
    );
  } catch {
    const fallback = buildLocalNotes(courseName, topic);
    renderNotes(fallback.text);
    setStatus(notesStatus, "Demo fallback", "is-fallback");
  }
}

async function handleQuizSubmit(event) {
  event.preventDefault();

  const courseName = quizCourse?.value || defaultCourseName;
  const topic = quizTopic?.value.trim() || getCourseTopicSeed(courseName).quiz;
  const difficulty = quizDifficulty?.value || "medium";
  const questionCount = Math.min(Math.max(Number(quizQuestionCount?.value) || 5, 3), 8);

  setStatus(quizStatus, "Generating quiz...", "is-busy");
  quizOutput.innerHTML = `<div class="result-placeholder">Creating an interactive ${escapeHtml(difficulty)} quiz for ${escapeHtml(topic)}...</div>`;

  try {
    const response = await requestAi({
      mode: "quiz",
      courseName,
      topic,
      difficulty,
      questionCount,
    });

    renderQuiz(response.quiz || buildLocalQuiz(courseName, topic, difficulty, questionCount).quiz);
    setStatus(
      quizStatus,
      response.source === "gemini" ? "Gemini live" : "Demo fallback",
      response.source === "gemini" ? "is-live" : "is-fallback"
    );
  } catch {
    const fallback = buildLocalQuiz(courseName, topic, difficulty, questionCount);
    renderQuiz(fallback.quiz);
    setStatus(quizStatus, "Demo fallback", "is-fallback");
  }
}

async function requestInterviewReply(action) {
  try {
    const response = await requestAi({
      mode: "interview",
      action,
      courseName: interviewState.courseName,
      role: interviewState.role,
      topic: interviewState.topic,
      history: interviewState.history,
    });

    setStatus(
      interviewStatus,
      response.source === "gemini" ? "Gemini live" : "Demo fallback",
      response.source === "gemini" ? "is-live" : "is-fallback"
    );
    return response.text;
  } catch {
    const fallback = buildLocalInterviewReply(
      interviewState.role,
      interviewState.topic,
      action,
      interviewState.history
    );
    setStatus(interviewStatus, "Demo fallback", "is-fallback");
    return fallback.text;
  }
}

async function handleInterviewStart(event) {
  event.preventDefault();

  interviewState = {
    active: true,
    courseName: interviewCourse?.value || defaultCourseName,
    role: interviewRole?.value.trim() || "Python developer",
    topic: interviewTopic?.value.trim() || getCourseTopicSeed(interviewCourse?.value || defaultCourseName).interview,
    history: [],
  };

  resetInterviewThread();
  setStatus(interviewStatus, "Interviewer is preparing...", "is-busy");

  const openingReply = await requestInterviewReply("start");
  interviewState.history.push({ role: "assistant", text: openingReply });
  appendInterviewMessage("assistant", openingReply);

  if (interviewAnswerForm) {
    interviewAnswerForm.hidden = false;
  }
}

async function handleInterviewAnswer(event) {
  event.preventDefault();

  if (!interviewState.active) {
    return;
  }

  const answerText = interviewAnswer?.value.trim();
  if (!answerText) {
    return;
  }

  appendInterviewMessage("user", answerText);
  interviewState.history.push({ role: "user", text: answerText });
  interviewAnswer.value = "";
  setStatus(interviewStatus, "Reviewing answer...", "is-busy");

  const reply = await requestInterviewReply("continue");
  interviewState.history.push({ role: "assistant", text: reply });
  appendInterviewMessage("assistant", reply);
}

function resetInterview() {
  interviewState = {
    active: false,
    courseName: interviewCourse?.value || defaultCourseName,
    role: interviewRole?.value.trim() || "Python developer",
    topic: interviewTopic?.value.trim() || getCourseTopicSeed(interviewCourse?.value || defaultCourseName).interview,
    history: [],
  };

  if (interviewAnswerForm) {
    interviewAnswerForm.hidden = true;
  }

  if (interviewAnswer) {
    interviewAnswer.value = "";
  }

  resetInterviewThread();
  setStatus(interviewStatus, "Interview ready", "");
}

function initializeLab() {
  const preferredCourse = getSelectedOrDefaultCourse();

  populateCourseSelect(notesCourse, preferredCourse);
  populateCourseSelect(quizCourse, preferredCourse);
  populateCourseSelect(interviewCourse, preferredCourse);
  syncTopicPlaceholders(preferredCourse);

  setStatus(notesStatus, "Notes ready", "");
  setStatus(quizStatus, "Quiz ready", "");
  setStatus(interviewStatus, "Interview ready", "");

  notesOutput.innerHTML =
    '<div class="result-placeholder">Generate structured notes for your current module, revision block, or interview prep topic.</div>';
  quizOutput.innerHTML =
    '<div class="result-placeholder">Create an interactive topic quiz, submit it, and review instant explanations.</div>';
  resetInterviewThread();
}

notesForm?.addEventListener("submit", handleNotesSubmit);
quizForm?.addEventListener("submit", handleQuizSubmit);
interviewSetupForm?.addEventListener("submit", handleInterviewStart);
interviewAnswerForm?.addEventListener("submit", handleInterviewAnswer);
resetInterviewButton?.addEventListener("click", resetInterview);

[notesCourse, quizCourse, interviewCourse].forEach((selectElement) => {
  selectElement?.addEventListener("change", () => {
    syncTopicPlaceholders(selectElement.value);
  });
});

initializeLab();

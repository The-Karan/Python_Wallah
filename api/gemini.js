const MODEL_NAME = "gemini-2.5-flash";

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  if (!req.body) {
    return {};
  }

  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }

  return req.body;
}

function extractText(responseJson) {
  const parts = responseJson?.candidates?.[0]?.content?.parts || [];
  return parts
    .map((part) => part?.text || "")
    .join("")
    .trim();
}

function safeParseJson(text) {
  if (!text) {
    return null;
  }

  const trimmed = String(text).trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

function normalizeHistory(history) {
  if (!Array.isArray(history)) {
    return [];
  }

  return history
    .filter((item) => item && typeof item.text === "string")
    .slice(-12)
    .map((item) => ({
      role: item.role === "assistant" ? "model" : "user",
      parts: [{ text: item.text.trim() }],
    }))
    .filter((item) => item.parts[0].text);
}

function getField(value, fallback = "") {
  const normalized = typeof value === "string" ? value.trim() : "";
  return normalized || fallback;
}

function getLastUserMessage(history) {
  const normalized = Array.isArray(history) ? history : [];
  const lastUser = [...normalized].reverse().find((item) => item?.role === "user");
  return getField(lastUser?.text);
}

function buildSystemInstruction(mode) {
  if (mode === "notes") {
    return [
      "You are the Python Wallah AI study assistant.",
      "Write clean, accurate, high-signal study notes.",
      "Use short headings, crisp bullets, and one practical example.",
      "Keep the tone supportive and professional.",
    ].join(" ");
  }

  if (mode === "quiz") {
    return [
      "You are the Python Wallah quiz generator.",
      "Return strict JSON only.",
      'Format: {"title":"string","instructions":"string","questions":[{"question":"string","options":["a","b","c","d"],"answerIndex":0,"explanation":"string"}]}',
      "Each question must have exactly 4 options and one correct answer index between 0 and 3.",
      "Keep the quiz useful for real learners.",
    ].join(" ");
  }

  if (mode === "interview") {
    return [
      "You are a mock technical interviewer for Python Wallah learners.",
      "Ask one question at a time.",
      "After each learner answer, give short feedback and then ask the next question.",
      "Do not produce long essays.",
      "Keep the experience realistic, encouraging, and interview-like.",
    ].join(" ");
  }

  return [
    "You are the Python Wallah site assistant.",
    "Help visitors understand courses, pricing, payment flow, dashboard tools, notes, quizzes, and interview prep.",
    "Stay concise, professional, and specific to the website experience.",
  ].join(" ");
}

function buildUserPrompt(body) {
  const mode = getField(body.mode, "chat");
  const courseName = getField(body.courseName, "Recorded Python Full Course");
  const topic = getField(body.topic, "Python fundamentals");
  const difficulty = getField(body.difficulty, "medium");
  const role = getField(body.role, "Python developer");
  const questionCount = Math.min(Math.max(Number(body.questionCount) || 5, 3), 8);
  const message = getField(body.message, "Tell me about Python Wallah.");
  const pageTitle = getField(body.pageTitle, "Python Wallah");
  const pagePath = getField(body.pagePath, "/");
  const action = getField(body.action, "start");

  if (mode === "notes") {
    return [
      `Course: ${courseName}`,
      `Topic: ${topic}`,
      "Create highly useful revision notes with these sections:",
      "1. Big picture",
      "2. Core ideas",
      "3. Example or mini workflow",
      "4. Common mistakes",
      "5. Quick revision checklist",
      "Keep it practical and polished.",
    ].join("\n");
  }

  if (mode === "quiz") {
    return [
      `Course: ${courseName}`,
      `Topic: ${topic}`,
      `Difficulty: ${difficulty}`,
      `Question count: ${questionCount}`,
      "Generate a multiple-choice quiz for this topic.",
      "Return strict JSON only.",
    ].join("\n");
  }

  if (mode === "interview") {
    return [
      `Course: ${courseName}`,
      `Target role: ${role}`,
      `Interview focus: ${topic}`,
      `Action: ${action}`,
      action === "start"
        ? "Open the interview, introduce the role briefly, and ask the first question only."
        : "Use the history, give concise feedback on the learner's latest answer, then ask the next question.",
    ].join("\n");
  }

  return [
    `Current page: ${pageTitle} (${pagePath})`,
    `Learner context course: ${courseName}`,
    `Visitor message: ${message}`,
    "Answer with website-specific help and mention relevant pages or tools when useful.",
  ].join("\n");
}

function createQuizQuestion(topic, index) {
  const questionIndex = index + 1;
  const safeTopic = topic || "this topic";

  return {
    question: `Question ${questionIndex}: Which statement best reflects a strong understanding of ${safeTopic}?`,
    options: [
      `Explain ${safeTopic} clearly and connect it to practical usage`,
      `Memorize only definitions without examples`,
      `Skip fundamentals and jump straight to advanced projects`,
      `Ignore debugging and revision checkpoints`,
    ],
    answerIndex: 0,
    explanation: `Strong learners connect ${safeTopic} to real workflows, examples, and revision practice.`,
  };
}

function buildFallbackNotes(body) {
  const courseName = getField(body.courseName, "Recorded Python Full Course");
  const topic = getField(body.topic, "Python fundamentals");

  return {
    ok: true,
    source: "route-fallback",
    outputType: "text",
    text: [
      `## ${topic}`,
      "",
      `### Big Picture`,
      `${topic} is part of the ${courseName} learning flow and should be understood as both a concept and a practical tool for projects.`,
      "",
      `### Core Ideas`,
      `- Understand what ${topic} solves in real coding work.`,
      `- Learn the most common pattern, syntax, or workflow around ${topic}.`,
      `- Connect ${topic} to debugging, clean structure, and project delivery.`,
      "",
      `### Practical Example`,
      `Use ${topic} inside a mini task, then explain why that solution is better than a random copy-paste approach.`,
      "",
      `### Common Mistakes`,
      `- Memorizing without practice`,
      `- Ignoring edge cases`,
      `- Skipping revision after the first implementation`,
      "",
      `### Revision Checklist`,
      `- Can you explain ${topic} in simple words?`,
      `- Can you apply it in code without help?`,
      `- Can you connect it to a project or interview answer?`,
    ].join("\n"),
  };
}

function buildFallbackQuiz(body) {
  const topic = getField(body.topic, "Python fundamentals");
  const count = Math.min(Math.max(Number(body.questionCount) || 5, 3), 8);

  return {
    ok: true,
    source: "route-fallback",
    outputType: "quiz",
    quiz: {
      title: `${topic} Quick Quiz`,
      instructions: "Choose the best answer for each question, then submit to see your score.",
      questions: Array.from({ length: count }, (_, index) => createQuizQuestion(topic, index)),
    },
  };
}

function buildFallbackInterview(body) {
  const topic = getField(body.topic, "Python problem solving");
  const role = getField(body.role, "Python developer");
  const action = getField(body.action, "start");
  const answer = getLastUserMessage(body.history);
  const turnCount = Array.isArray(body.history)
    ? body.history.filter((item) => item?.role === "assistant").length
    : 0;

  const questions = [
    `Tell me how you would explain ${topic} to a beginner joining a ${role} team.`,
    `What is a common mistake candidates make when using ${topic} in projects, and how would you avoid it?`,
    `Give a practical project example where ${topic} improves code quality or problem solving.`,
    `If your first approach around ${topic} failed in production, how would you debug and recover?`,
  ];

  const nextQuestion = questions[turnCount % questions.length];

  if (action === "start") {
    return {
      ok: true,
      source: "route-fallback",
      outputType: "text",
      text: `Welcome to your mock interview for a ${role} path. First question: ${nextQuestion}`,
    };
  }

  const feedback =
    answer.length > 180
      ? "Strong depth. Your answer has useful detail, but tighten the structure slightly so it lands faster in an interview."
      : "Good start. Add one concrete example and a clearer explanation of tradeoffs to make the answer stronger.";

  return {
    ok: true,
    source: "route-fallback",
    outputType: "text",
    text: `${feedback}\n\nNext question: ${nextQuestion}`,
  };
}

function buildFallbackChat(body) {
  const message = getField(body.message, "").toLowerCase();

  if (message.includes("price") || message.includes("fee")) {
    return {
      ok: true,
      source: "route-fallback",
      outputType: "text",
      text: "Python core and foundation programs start at Rs. 15,000, while live and advanced tracks go up to Rs. 17,000. You can compare them in the Catalog and Programs pages.",
    };
  }

  if (message.includes("payment")) {
    return {
      ok: true,
      source: "route-fallback",
      outputType: "text",
      text: "The payment page shows the selected course, fee, request ID, teacher, and QR amount together so the buyer can verify everything before confirming payment.",
    };
  }

  if (message.includes("quiz") || message.includes("notes") || message.includes("interview")) {
    return {
      ok: true,
      source: "route-fallback",
      outputType: "text",
      text: "Open the AI Lab to generate revision notes, build quizzes from topics, and practice mock interviews. The dashboard resources page also points directly to these tools.",
    };
  }

  if (message.includes("dashboard")) {
    return {
      ok: true,
      source: "route-fallback",
      outputType: "text",
      text: "The dashboard is now multi-page with overview, courses, schedule, resources, and profile sections so learners can move through the platform more comfortably.",
    };
  }

  return {
    ok: true,
    source: "route-fallback",
    outputType: "text",
    text: "Python Wallah now includes a fuller catalog, a cleaner payment gateway flow, a multi-page dashboard, and AI tools for notes, quizzes, interviews, and chatbot support.",
  };
}

function buildFallbackResponse(body) {
  const mode = getField(body.mode, "chat");

  if (mode === "notes") {
    return buildFallbackNotes(body);
  }

  if (mode === "quiz") {
    return buildFallbackQuiz(body);
  }

  if (mode === "interview") {
    return buildFallbackInterview(body);
  }

  return buildFallbackChat(body);
}

async function callGeminiApi(body) {
  const mode = getField(body.mode, "chat");
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return buildFallbackResponse(body);
  }

  const contents = [
    ...normalizeHistory(body.history),
    {
      role: "user",
      parts: [{ text: buildUserPrompt(body) }],
    },
  ];

  const requestBody = {
    systemInstruction: {
      parts: [{ text: buildSystemInstruction(mode) }],
    },
    contents,
    generationConfig: mode === "quiz" ? { responseMimeType: "application/json" } : undefined,
  };

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(requestBody),
    }
  );

  if (!response.ok) {
    return buildFallbackResponse(body);
  }

  const responseJson = await response.json();
  const text = extractText(responseJson);

  if (mode === "quiz") {
    const parsedQuiz = safeParseJson(text);

    if (!parsedQuiz || !Array.isArray(parsedQuiz.questions) || !parsedQuiz.questions.length) {
      return buildFallbackQuiz(body);
    }

    return {
      ok: true,
      source: "gemini",
      outputType: "quiz",
      quiz: parsedQuiz,
    };
  }

  if (!text) {
    return buildFallbackResponse(body);
  }

  return {
    ok: true,
    source: "gemini",
    outputType: "text",
    text,
  };
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return sendJson(res, 405, { ok: false, error: "Method not allowed" });
  }

  try {
    const body = readBody(req);
    const result = await callGeminiApi(body);
    return sendJson(res, 200, result);
  } catch {
    return sendJson(res, 200, buildFallbackResponse(readBody(req)));
  }
};

const economicsKeywords = [
  "scarcity", "choice", "opportunity cost", "market", "demand", "supply", "price",
  "consumer", "producer", "business", "government", "resource allocation", "inflation",
  "unemployment", "economic growth", "living standards", "specialisation", "productivity",
  "interdependence", "trade", "incentives", "efficiency", "equity", "competition"
];

const sampleSyllabus = `Year 11 Economics

- Explain the basic economic problem of scarcity and the need for choice
- Investigate opportunity cost in personal, business and government decisions
- Describe the roles of consumers, businesses and governments in the economy
- Examine how demand and supply interact in markets to determine prices
- Analyse factors that influence consumer choice and business behaviour
- Explore the importance of productivity, specialisation and trade
- Investigate inflation, unemployment and economic growth as key economic indicators
- Evaluate how government policies can influence economic performance and living standards`;

const state = {
  generated: null
};

const syllabusInput = document.getElementById("syllabusInput");
const fileInput = document.getElementById("fileInput");
const questionType = document.getElementById("questionType");
const difficulty = document.getElementById("difficulty");
const questionCount = document.getElementById("questionCount");
const focusArea = document.getElementById("focusArea");
const targetAudience = document.getElementById("targetAudience");
const includeAnswers = document.getElementById("includeAnswers");
const includeFlashcards = document.getElementById("includeFlashcards");
const includePlan = document.getElementById("includePlan");
const loadExampleBtn = document.getElementById("loadExampleBtn");
const overviewCard = document.getElementById("overviewCard");
const questionPicker = document.getElementById("questionPicker");
const studentAnswer = document.getElementById("studentAnswer");
const markingTone = document.getElementById("markingTone");
const markingOutput = document.getElementById("markingOutput");

const testOutput = document.getElementById("testOutput");
const flashcardsOutput = document.getElementById("flashcardsOutput");
const planOutput = document.getElementById("planOutput");
const promptOutput = document.getElementById("promptOutput");

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((button) => button.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((panel) => panel.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(tab.dataset.tab).classList.add("active");
  });
});

loadExampleBtn.addEventListener("click", () => {
  syllabusInput.value = sampleSyllabus;
  focusArea.value = "scarcity, markets, economic indicators";
});

fileInput.addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) {
    return;
  }

  const isTextFile = file.type.startsWith("text/") || /\.(txt|md|csv)$/i.test(file.name);
  if (!isTextFile) {
    syllabusInput.value = `${syllabusInput.value}\n\n[Uploaded file: ${file.name}]\nPaste the syllabus text below if the browser cannot extract it directly.`;
    return;
  }

  syllabusInput.value = await file.text();
});

document.getElementById("generateBtn").addEventListener("click", () => {
  const syllabusText = syllabusInput.value.trim();
  if (!syllabusText) {
    overviewCard.textContent = "Please add syllabus content first.";
    return;
  }

  const topics = extractTopics(syllabusText);
  if (!topics.length) {
    overviewCard.textContent = "I could not detect enough syllabus dot points. Try pasting each point on a new line.";
    return;
  }

  const selectedCount = clamp(Number(questionCount.value) || 8, 3, 20);
  const generatedQuestions = buildQuestions(topics, selectedCount, questionType.value, difficulty.value);
  const flashcards = buildFlashcards(topics);
  const revisionPlan = buildRevisionPlan(topics);
  const prompt = buildImprovementPrompt(syllabusText, generatedQuestions);

  state.generated = {
    topics,
    generatedQuestions,
    flashcards,
    revisionPlan,
    prompt
  };

  renderOverview(topics, generatedQuestions);
  renderQuestions(generatedQuestions);
  renderFlashcards(flashcards);
  renderPlan(revisionPlan);
  renderPrompt(prompt);
  renderQuestionPicker(generatedQuestions);
  markingOutput.className = "marking-output empty-state";
  markingOutput.textContent = "Choose a question, write your answer, and click Mark My Answer.";
});

document.getElementById("markBtn").addEventListener("click", () => {
  if (!state.generated || !state.generated.generatedQuestions.length) {
    markingOutput.textContent = "Generate a study pack first so there is a question to mark.";
    return;
  }

  const question = state.generated.generatedQuestions[Number(questionPicker.value) || 0];
  const feedback = markAnswer(question, studentAnswer.value.trim(), markingTone.value);
  renderFeedback(feedback, question);
});

function extractTopics(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*•\d.)\s]+/, "").trim())
    .filter((line) => line.length > 12)
    .slice(0, 12)
    .map((line, index) => ({
      id: index + 1,
      title: toTitle(line),
      source: line,
      keywords: findKeywords(line),
      summary: summarizeLine(line)
    }));
}

function buildQuestions(topics, count, type, difficultyLevel) {
  const pool = [];
  const types = type === "mixed" ? ["multiple-choice", "short-answer", "essay"] : [type];

  topics.forEach((topic) => {
    types.forEach((currentType) => {
      pool.push(createQuestion(topic, currentType, difficultyLevel));
    });
  });

  return pool.slice(0, count).map((question, index) => ({
    ...question,
    id: index + 1
  }));
}

function createQuestion(topic, type, difficultyLevel) {
  const difficultyMap = {
    foundation: { verb: "describe", markHint: 3 },
    standard: { verb: "explain", markHint: 5 },
    advanced: { verb: "evaluate", markHint: 8 }
  };

  const settings = difficultyMap[difficultyLevel];
  const mainKeyword = topic.keywords[0] || "economic concepts";
  const secondaryKeyword = topic.keywords[1] || "decision making";

  if (type === "multiple-choice") {
    return {
      type,
      marks: 1,
      topic: topic.title,
      prompt: `Which option best explains ${mainKeyword} in the context of ${topic.title.toLowerCase()}?`,
      options: buildOptions(mainKeyword, secondaryKeyword),
      answer: "A",
      sampleAnswer: `A is correct because it links ${mainKeyword} to the main idea in the syllabus point.`,
      rubric: [
        `Identify the correct concept related to ${mainKeyword}`,
        "Avoid confusing definitions that only partly fit the syllabus idea"
      ]
    };
  }

  if (type === "essay") {
    return {
      type,
      marks: settings.markHint + 2,
      topic: topic.title,
      prompt: `${capitalize(settings.verb)} how ${topic.source} affects individuals, businesses, and the wider economy. Use Year 11 Economics terminology and at least one realistic example.`,
      answer: null,
      sampleAnswer: `${capitalize(settings.verb)}ing ${topic.source} requires clear economic terminology, a link to behaviour in the economy, and an applied example. A strong response would define ${mainKeyword}, show how it shapes choices, connect it to outcomes such as efficiency or living standards, and support the discussion with a relevant example.`,
      rubric: [
        `Defines ${mainKeyword} accurately`,
        `Explains the effect of ${secondaryKeyword} on economic decision making`,
        "Uses a relevant example or case",
        "Builds a logical paragraph structure with judgement"
      ]
    };
  }

  return {
    type,
    marks: settings.markHint,
    topic: topic.title,
    prompt: `${capitalize(settings.verb)} ${topic.source}.`,
    answer: null,
    sampleAnswer: `${capitalize(settings.verb)}ing ${topic.source} means outlining the key idea, using terms such as ${topic.keywords.join(", ") || "scarcity and markets"}, and showing how the concept works in a Year 11 Economics context.`,
    rubric: [
      `Mentions ${mainKeyword}`,
      `Explains ${secondaryKeyword}`,
      "Uses correct economics vocabulary",
      "Makes the relationship clear, not just descriptive"
    ]
  };
}

function buildOptions(mainKeyword, secondaryKeyword) {
  return {
    A: `${capitalize(mainKeyword)} explains how limited resources force choices to be made.`,
    B: `${capitalize(secondaryKeyword)} means the government always controls market outcomes.`,
    C: "Economic activity only matters when businesses make a profit.",
    D: "Consumers do not influence prices in market systems."
  };
}

function buildFlashcards(topics) {
  return topics.map((topic) => ({
    front: topic.title,
    back: `${topic.summary} Key terms: ${topic.keywords.join(", ") || "economics, choice, markets"}.`
  }));
}

function buildRevisionPlan(topics) {
  return topics.slice(0, 5).map((topic, index) => ({
    day: `Day ${index + 1}`,
    focus: topic.title,
    tasks: [
      `Read and annotate the syllabus point: ${topic.source}`,
      `Complete 2 ${index % 2 === 0 ? "short answer" : "multiple choice"} questions on ${topic.keywords[0] || "the topic"}`,
      "Write 3 flashcards from memory",
      "Finish with a 5 minute retrieval summary"
    ]
  }));
}

function buildImprovementPrompt(syllabusText, questions) {
  const topQuestions = questions.slice(0, 3).map((question) => `- ${question.prompt}`).join("\n");
  return `Use this prompt in an AI tool to improve the test further:

You are an expert Year 11 Economics teacher. Improve this student practice pack.

Syllabus content:
${syllabusText}

Current questions:
${topQuestions}

Tasks:
1. Make the questions more precise and aligned to Year 11 Economics outcomes.
2. Improve the model answers using correct economics terms.
3. Suggest harder and easier versions.
4. Add one misconception students may have for each question.
5. Keep the language student friendly but academically strong.`;
}

function renderOverview(topics, questions) {
  overviewCard.className = "overview-card";
  overviewCard.innerHTML = `
    <strong>${targetAudience.value || "Student"} study pack ready.</strong>
    <div class="pill-row">
      <span class="pill">${questions.length} questions</span>
      <span class="pill">${topics.length} syllabus points</span>
      <span class="pill">${difficulty.options[difficulty.selectedIndex].text}</span>
      <span class="pill">${focusArea.value || "General economics focus"}</span>
    </div>
    <p class="muted">Designed around Year 11 Economics ideas like scarcity, markets, government, productivity, and economic indicators.</p>
  `;
}

function renderQuestions(questions) {
  testOutput.innerHTML = questions.map((question) => `
    <article class="question-card">
      <h3>Question ${question.id}</h3>
      <div class="question-meta">
        <span class="pill">${formatQuestionType(question.type)}</span>
        <span class="pill">${question.marks} marks</span>
        <span class="pill">${question.topic}</span>
      </div>
      <p>${question.prompt}</p>
      ${question.options ? renderOptions(question.options) : ""}
      ${includeAnswers.checked ? `
        <div class="feedback-block">
          <strong>Example answer</strong>
          <p>${question.sampleAnswer}</p>
          <strong>Marking guide</strong>
          <ul class="rubric-list">${question.rubric.map((item) => `<li>${item}</li>`).join("")}</ul>
        </div>` : ""}
    </article>
  `).join("");
}

function renderOptions(options) {
  return `
    <ul class="check-list">
      ${Object.entries(options).map(([label, text]) => `<li><strong>${label}.</strong> ${text}</li>`).join("")}
    </ul>
  `;
}

function renderFlashcards(flashcards) {
  if (!includeFlashcards.checked) {
    flashcardsOutput.innerHTML = `<p class="muted">Flashcards were switched off for this study pack.</p>`;
    return;
  }

  flashcardsOutput.innerHTML = flashcards.map((card) => `
    <article class="flashcard">
      <strong>Front</strong>
      <p>${card.front}</p>
      <strong>Back</strong>
      <p>${card.back}</p>
    </article>
  `).join("");
}

function renderPlan(plan) {
  if (!includePlan.checked) {
    planOutput.innerHTML = `<p class="muted">Revision plan was switched off for this study pack.</p>`;
    return;
  }

  planOutput.innerHTML = plan.map((day) => `
    <article class="plan-day">
      <h3>${day.day}: ${day.focus}</h3>
      <ul class="check-list">${day.tasks.map((task) => `<li>${task}</li>`).join("")}</ul>
    </article>
  `).join("");
}

function renderPrompt(prompt) {
  promptOutput.innerHTML = `<div class="prompt-box">${escapeHtml(prompt)}</div>`;
}

function renderQuestionPicker(questions) {
  questionPicker.innerHTML = questions.map((question, index) => `
    <option value="${index}">Q${question.id}: ${truncate(question.prompt, 72)}</option>
  `).join("");
}

function markAnswer(question, answerText, tone) {
  if (!answerText) {
    return {
      scoreLabel: "No answer yet",
      score: 0,
      strengths: [],
      improvements: ["Write an answer first so the app can compare it with the question rubric."],
      matchedKeywords: []
    };
  }

  const normalized = answerText.toLowerCase();
  const rubricMatches = question.rubric.filter((point) => normalized.includes(extractAnchor(point)));
  const keywordMatches = findKeywords(`${question.prompt} ${question.sampleAnswer}`)
    .filter((word) => normalized.includes(word.toLowerCase()));

  const wordCount = answerText.split(/\s+/).filter(Boolean).length;
  const lengthScore = Math.min(wordCount / (question.type === "essay" ? 120 : 45), 1);
  const coverageScore = Math.min((rubricMatches.length + keywordMatches.length) / Math.max(question.rubric.length + 3, 1), 1);
  const finalScore = Math.round(((lengthScore * 0.35) + (coverageScore * 0.65)) * 100);

  const toneNote = {
    strict: "To reach top-band quality, the answer needs sharper economic terminology and clearer judgement.",
    supportive: "You are building the right ideas. A few targeted additions would lift this nicely.",
    balanced: "The response shows some understanding, with a few clear areas to strengthen."
  }[tone];

  return {
    scoreLabel: finalScore >= 80 ? "Strong response" : finalScore >= 55 ? "Developing response" : "Needs more detail",
    score: finalScore,
    strengths: [
      keywordMatches.length ? `Used relevant economics language: ${keywordMatches.slice(0, 5).join(", ")}.` : "The answer attempts the question directly.",
      rubricMatches.length ? `Covered ${rubricMatches.length} part(s) of the marking guide.` : "There is room to align more closely with the marking guide."
    ],
    improvements: [
      toneNote,
      ...question.rubric.filter((point) => !rubricMatches.includes(point)).slice(0, 3).map((point) => `Add this idea more clearly: ${point}.`),
      wordCount < 120 ? "Develop each idea with one extra sentence of explanation or an example." : "Make sure each paragraph links back to the question wording."
    ],
    matchedKeywords: keywordMatches
  };
}

function renderFeedback(feedback, question) {
  markingOutput.className = "marking-output";
  markingOutput.innerHTML = `
    <div class="feedback-block">
      <h3>${feedback.scoreLabel}</h3>
      <div class="pill-row">
        <span class="pill">Estimated score: ${feedback.score}%</span>
        <span class="pill">${formatQuestionType(question.type)}</span>
        <span class="pill">${question.topic}</span>
      </div>
      <p class="muted">This is a browser-based rubric estimate, not formal teacher marking.</p>
    </div>
    <div class="feedback-block">
      <strong>What went well</strong>
      <ul class="feedback-list">${feedback.strengths.map((item) => `<li>${item}</li>`).join("")}</ul>
    </div>
    <div class="feedback-block">
      <strong>How to improve</strong>
      <ul class="feedback-list">${feedback.improvements.map((item) => `<li>${item}</li>`).join("")}</ul>
    </div>
  `;
}

function findKeywords(text) {
  const normalized = text.toLowerCase();
  return economicsKeywords.filter((keyword) => normalized.includes(keyword)).slice(0, 6);
}

function summarizeLine(line) {
  const clean = line.trim().replace(/\.$/, "");
  return `${capitalize(clean)} and connect it to real economic decision making.`;
}

function toTitle(text) {
  return text.length > 58 ? `${capitalize(text.slice(0, 55))}...` : capitalize(text);
}

function formatQuestionType(type) {
  return type.replace("-", " ");
}

function extractAnchor(text) {
  const match = text.toLowerCase().match(/[a-z]+(?:\s[a-z]+)?/);
  return match ? match[0] : text.toLowerCase();
}

function truncate(text, length) {
  return text.length > length ? `${text.slice(0, length - 3)}...` : text;
}

function clamp(number, min, max) {
  return Math.min(Math.max(number, min), max);
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

loadExampleBtn.click();

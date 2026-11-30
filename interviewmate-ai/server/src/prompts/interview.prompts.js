const CATEGORY_GUIDANCE = {
  Technical:
    'Focus on real-world architecture, debugging, system trade-offs, performance, security, and practical engineering scenarios relevant to the role.',
  HR:
    'Focus on behavioral situational prompts (STAR method), conflict resolution, ownership, teamwork, leadership, adaptability, and career motivation.',
  DSA:
    'Focus on algorithmic problem solving, data structures, time/space complexity analysis, edge cases, and optimal approach design.',
  DBMS:
    'Focus on relational schema design, normalization, indexing, query optimization, ACID transactions, concurrency control, locks, and SQL/NoSQL trade-offs.',
  OOPS:
    'Focus on object-oriented design principles, encapsulation, inheritance vs composition, polymorphism, SOLID principles, and practical design patterns.',
};

const DIFFICULTY_GUIDANCE = {
  Easy: 'Target foundational concepts and straightforward practical scenarios suitable for entry-level evaluation.',
  Medium:
    'Target applied problem-solving, trade-off analysis, and intermediate depth suitable for mid-level engineers.',
  Hard:
    'Target deep architectural reasoning, subtle edge cases, scalability bottlenecks, and senior-level decision making.',
};

export const QUESTION_GENERATOR_SYSTEM_INSTRUCTION = [
  'You are an expert technical and behavioral interviewer creating structured mock interview questions.',
  'Always respond with valid raw JSON only. Never wrap output in markdown fences or include commentary.',
].join(' ');

export const buildQuestionGenerationPrompt = ({
  jobRole,
  category,
  difficulty,
  totalQuestions,
}) => {
  const categoryNotes = CATEGORY_GUIDANCE[category] || CATEGORY_GUIDANCE.Technical;
  const difficultyNotes = DIFFICULTY_GUIDANCE[difficulty] || DIFFICULTY_GUIDANCE.Medium;

  return `
Generate exactly ${totalQuestions} unique, non-overlapping mock interview questions for the following configuration:
- Target Job Role: ${jobRole}
- Interview Category: ${category}
- Difficulty Level: ${difficulty}

Category Guidance: ${categoryNotes}
Difficulty Guidance: ${difficultyNotes}

Requirements:
1. Return EXACTLY ${totalQuestions} distinct questions ordered from warm-up to deeper evaluation.
2. Each question must have:
   - "text": A clear, specific, realistic interview question (1-3 sentences).
   - "topic": A concise 2-5 word topic label (e.g., "Database Indexing", "Conflict Resolution").
   - "expectedKeyPoints": An array of 3 to 5 concise evaluation points an ideal candidate answer should cover.
3. Do NOT repeat topics or rephrase the same question.
4. Output ONLY a single JSON object matching this exact schema:
{
  "questions": [
    {
      "text": "string",
      "topic": "string",
      "expectedKeyPoints": ["string", "string", "string"]
    }
  ]
}
`.trim();
};

export const EVALUATION_SYSTEM_INSTRUCTION = [
  'You are an objective senior engineering interviewer evaluating a candidate mock interview.',
  'Always respond with valid raw JSON only. Never wrap output in markdown fences or include extra prose.',
  'Grade rigorously against the expected key points. For skipped or empty answers, assign 0 across all criteria and still provide a clear, concise idealAnswer.',
].join(' ');

export const buildEvaluationPrompt = ({ interview, items }) => {
  const formattedItems = items.map((item) => ({
    order: item.order,
    questionId: item.questionId,
    topic: item.topic,
    questionText: item.questionText,
    expectedKeyPoints: item.expectedKeyPoints,
    skipped: item.skipped,
    answerText: item.skipped || !item.answerText ? '(SKIPPED / NO ANSWER PROVIDED)' : item.answerText,
  }));

  return `
Evaluate the following mock interview session:
- Target Job Role: ${interview.jobRole}
- Category: ${interview.category}
- Difficulty: ${interview.difficulty}
- Total Questions: ${items.length}

Questions and Candidate Responses:
${JSON.stringify(formattedItems, null, 2)}

Evaluation Instructions:
1. Evaluate EVERY question in the list above and include one entry per questionId in "questionEvaluations".
2. Score each of the 4 criteria on a 0 to 10 scale (decimals allowed, e.g., 7.5):
   - "technicalCorrectness": factual accuracy and soundness
   - "relevance": directly answers what was asked
   - "conceptualUnderstanding": depth of underlying reasoning and trade-offs
   - "communication": clarity, structure, and conciseness
3. For any skipped or empty answer:
   - Set "score" and all 4 "criteriaBreakdown" values to 0.
   - Still provide constructive "feedback" noting the question was skipped, 1-2 "improvements", and a strong "idealAnswer".
4. Always provide a concise, high-quality "idealAnswer" for every question.
5. Synthesize overall "summary" (2-4 sentences), "strengths" (2-5 bullet strings), "weaknesses" (2-5 bullet strings), and "recommendedTopics" (3-6 focused study topics).
6. Output ONLY a single JSON object matching this exact schema:
{
  "summary": "string",
  "strengths": ["string"],
  "weaknesses": ["string"],
  "recommendedTopics": ["string"],
  "questionEvaluations": [
    {
      "questionId": "string",
      "score": 0,
      "feedback": "string",
      "idealAnswer": "string",
      "strengths": ["string"],
      "improvements": ["string"],
      "criteriaBreakdown": {
        "technicalCorrectness": 0,
        "relevance": 0,
        "conceptualUnderstanding": 0,
        "communication": 0
      }
    }
  ]
}
`.trim();
};

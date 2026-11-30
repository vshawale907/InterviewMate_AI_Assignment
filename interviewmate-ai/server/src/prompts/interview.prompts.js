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

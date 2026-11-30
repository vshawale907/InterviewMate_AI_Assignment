import { jest } from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';

const mockGenerateJsonFromGemini = jest.fn(async ({ prompt, validator }) => {
  const countMatch = prompt.match(/Generate exactly (\d+) unique/i);
  if (countMatch) {
    const count = Number(countMatch[1]) || 3;
    const topics = ['System Design', 'Database Indexing', 'Caching', 'API Security', 'Testing'];
    const questions = Array.from({ length: count }, (_, idx) => ({
      text: `Mock technical question #${idx + 1} about ${topics[idx % topics.length]}.`,
      topic: topics[idx % topics.length],
      expectedKeyPoints: ['Scalability', 'Trade-offs', 'Reliability'],
    }));
    const rawPayload = { questions };
    return typeof validator === 'function' ? validator(rawPayload) : rawPayload;
  }

  const questionIds = [...prompt.matchAll(/"questionId":\s*"([a-f0-9]{24})"/g)].map((m) => m[1]);
  const evalPayload = {
    overallScore: 50,
    summary: 'Mocked evaluation report summary for automated integration testing.',
    strengths: ['Clear structure', 'Accurate core concepts'],
    weaknesses: ['Could elaborate further on edge cases'],
    recommendedTopics: ['System Design', 'Database Indexing'],
    questionEvaluations: questionIds.map((qid, idx) => ({
      questionId: qid,
      score: idx === 0 ? 8 : 7,
      feedback: 'Good technical coverage of the core concepts.',
      idealAnswer: 'An ideal answer covers trade-offs, scalability, and edge cases.',
      strengths: ['Direct explanation'],
      improvements: ['Include concrete latency or throughput metrics'],
      criteriaBreakdown: {
        technicalCorrectness: idx === 0 ? 8 : 7,
        relevance: 8,
        conceptualUnderstanding: 7,
        communication: 8,
      },
    })),
  };

  return typeof validator === 'function' ? validator(evalPayload) : evalPayload;
});

jest.unstable_mockModule('../src/services/gemini.service.js', () => ({
  generateJsonFromGemini: mockGenerateJsonFromGemini,
  stripCodeFences: (text = '') => String(text).trim(),
}));

const { default: app } = await import('../src/app.js');
const { User } = await import('../src/models/User.js');
const { Interview } = await import('../src/models/Interview.js');
const { Question } = await import('../src/models/Question.js');
const { Answer } = await import('../src/models/Answer.js');
const { EvaluationReport } = await import('../src/models/EvaluationReport.js');

describe('InterviewMate AI Backend Integration Tests', () => {
  let tokenA = '';
  let tokenB = '';
  let userAId = '';
  let interviewId = '';
  let questionIds = [];

  beforeAll(async () => {
    await mongoose.connect(process.env.MONGO_URI);
    await Promise.all([
      User.deleteMany({}),
      Interview.deleteMany({}),
      Question.deleteMany({}),
      Answer.deleteMany({}),
      EvaluationReport.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  describe('Health, CORS & Security Middleware', () => {
    test('GET /api/health returns 200 with connected database status', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('ok');
      expect(res.body.data.database).toBe('connected');
    });

    test('CORS blocks unauthorized origins with 403 and allows configured CLIENT_URL', async () => {
      const blocked = await request(app)
        .get('/api/health')
        .set('Origin', 'https://evil-origin.example.com');
      expect(blocked.status).toBe(403);

      const allowed = await request(app)
        .get('/api/health')
        .set('Origin', 'http://localhost:5173');
      expect(allowed.status).toBe(200);
      expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    });

    test('Sanitizer prevents NoSQL operator injection on login', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: { $ne: null }, password: { $ne: '' } });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Auth Endpoints (register, login, protect)', () => {
    test('POST /api/auth/register rejects invalid inputs and non-integer passwords', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: 'short',
      });
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);

      const nonDigits = await request(app).post('/api/auth/register').send({
        name: 'Alice Candidate',
        email: 'alice.letters@example.com',
        password: 'Password123',
      });
      expect(nonDigits.status).toBe(400);
    });

    test('POST /api/auth/register creates User A with integer password and hides password', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Candidate',
        email: 'alice@example.com',
        password: '12345678',
        targetRole: 'Backend Developer',
      });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user.email).toBe('alice@example.com');
      expect(res.body.data.user.password).toBeUndefined();
      tokenA = res.body.data.token;
      userAId = res.body.data.user.id;
    });

    test('POST /api/auth/register rejects duplicate email with 409', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Duplicate',
        email: 'alice@example.com',
        password: '12345678',
      });
      expect(res.status).toBe(409);
    });

    test('POST /api/auth/login enforces integer passwords and authenticates valid credentials', async () => {
      const nonDigits = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'Password123',
      });
      expect(nonDigits.status).toBe(400);

      const tooShort = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: '1234567',
      });
      expect(tooShort.status).toBe(400);

      const bad = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: '87654321',
      });
      expect(bad.status).toBe(401);

      const ok = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: '12345678',
      });
      expect(ok.status).toBe(200);
      expect(ok.body.data.token).toBeTruthy();
    });

    test('GET /api/auth/me requires valid Bearer JWT (protect middleware)', async () => {
      const noToken = await request(app).get('/api/auth/me');
      expect(noToken.status).toBe(401);

      const badToken = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(badToken.status).toBe(401);

      const valid = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(valid.status).toBe(200);
      expect(valid.body.data.user.id).toBe(userAId);
    });
  });

  describe('Interview Workflow & Ownership Isolation', () => {
    beforeAll(async () => {
      const resB = await request(app).post('/api/auth/register').send({
        name: 'Bob Intruder',
        email: 'bob@example.com',
        password: '12345678',
      });
      tokenB = resB.body.data.token;
    });

    test('User A creates an interview with mocked Gemini and never receives expectedKeyPoints', async () => {
      const res = await request(app)
        .post('/api/interviews')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          jobRole: 'Backend Developer',
          category: 'Technical',
          difficulty: 'Medium',
          totalQuestions: 3,
          timePerQuestion: 120,
        });

      expect(res.status).toBe(201);
      expect(mockGenerateJsonFromGemini).toHaveBeenCalled();
      expect(res.body.data.questions).toHaveLength(3);
      expect(JSON.stringify(res.body)).not.toContain('expectedKeyPoints');

      interviewId = res.body.data.interview.id;
      questionIds = res.body.data.questions.map((q) => q.id);
    });

    test('User B is forbidden (403) from accessing or mutating User A interview routes', async () => {
      const authB = { Authorization: `Bearer ${tokenB}` };

      const getRes = await request(app).get(`/api/interviews/${interviewId}`).set(authB);
      expect(getRes.status).toBe(403);

      const startRes = await request(app).post(`/api/interviews/${interviewId}/start`).set(authB);
      expect(startRes.status).toBe(403);

      const ansRes = await request(app)
        .put(`/api/interviews/${interviewId}/answers`)
        .set(authB)
        .send({ questionId: questionIds[0], answerText: 'Hijack', timeTaken: 10 });
      expect(ansRes.status).toBe(403);

      const sessionRes = await request(app)
        .get(`/api/interviews/${interviewId}/session`)
        .set(authB);
      expect(sessionRes.status).toBe(403);

      const finishRes = await request(app)
        .post(`/api/interviews/${interviewId}/finish`)
        .set(authB);
      expect(finishRes.status).toBe(403);

      const evalRes = await request(app)
        .post(`/api/interviews/${interviewId}/evaluate`)
        .set(authB);
      expect(evalRes.status).toBe(403);

      const reportRes = await request(app)
        .get(`/api/interviews/${interviewId}/report`)
        .set(authB);
      expect(reportRes.status).toBe(403);
    });

    test('User A completes and evaluates interview via mocked Gemini (idempotent report)', async () => {
      const authA = { Authorization: `Bearer ${tokenA}` };

      await request(app).post(`/api/interviews/${interviewId}/start`).set(authA).expect(200);

      for (const qId of questionIds) {
        await request(app)
          .put(`/api/interviews/${interviewId}/answers`)
          .set(authA)
          .send({
            questionId: qId,
            answerText: 'Comprehensive technical explanation with clear trade-offs.',
            timeTaken: 40,
            skipped: false,
          })
          .expect(200);
      }

      await request(app).post(`/api/interviews/${interviewId}/finish`).set(authA).expect(200);

      const callsBeforeEval = mockGenerateJsonFromGemini.mock.calls.length;
      const evalRes = await request(app)
        .post(`/api/interviews/${interviewId}/evaluate`)
        .set(authA);
      expect(evalRes.status).toBe(200);
      // Computed deterministically from criteriaBreakdown: Q1=7.8, Q2=7.5, Q3=7.5 => 22.8/30 => 76
      expect(evalRes.body.data.report.overallScore).toBe(76);

      // Second evaluate call returns cached report without calling Gemini again
      const cachedRes = await request(app)
        .post(`/api/interviews/${interviewId}/evaluate`)
        .set(authA);
      expect(cachedRes.status).toBe(200);
      expect(mockGenerateJsonFromGemini.mock.calls.length).toBe(callsBeforeEval + 1);
    });
  });

  describe('Dashboard, History & Analytics Aggregations', () => {
    test('User A gets accurate dashboard stats, filtered history, and analytics overview', async () => {
      const authA = { Authorization: `Bearer ${tokenA}` };

      const dashRes = await request(app).get('/api/dashboard/stats').set(authA);
      expect(dashRes.status).toBe(200);
      expect(dashRes.body.data.totalInterviews).toBe(1);
      expect(dashRes.body.data.completedInterviews).toBe(1);
      expect(dashRes.body.data.evaluatedInterviews).toBe(1);
      expect(dashRes.body.data.averageScore).toBe(76);
      expect(dashRes.body.data.bestScore).toBe(76);

      const histRes = await request(app)
        .get('/api/interviews?category=Technical&sortBy=score&sortOrder=desc')
        .set(authA);
      expect(histRes.status).toBe(200);
      expect(histRes.body.data.interviews).toHaveLength(1);
      expect(histRes.body.data.interviews[0].overallScore).toBe(76);

      const invalidQuery = await request(app)
        .get('/api/interviews?category=InvalidCategory')
        .set(authA);
      expect(invalidQuery.status).toBe(400);

      const analyticsRes = await request(app).get('/api/analytics/overview').set(authA);
      expect(analyticsRes.status).toBe(200);
      expect(analyticsRes.body.data.scoreOverTime).toHaveLength(1);
      expect(analyticsRes.body.data.categoryPerformance).toHaveLength(1);
      expect(analyticsRes.body.data.topicPerformance.length).toBeGreaterThan(0);
      expect(analyticsRes.body.data.completionStats.evaluated).toBe(1);
      expect(analyticsRes.body.data.weakAreas.length).toBeGreaterThan(0);
    });

    test('User B analytics and dashboard remain empty (strict owner scoping)', async () => {
      const authB = { Authorization: `Bearer ${tokenB}` };

      const dashB = await request(app).get('/api/dashboard/stats').set(authB);
      expect(dashB.status).toBe(200);
      expect(dashB.body.data.totalInterviews).toBe(0);

      const analyticsB = await request(app).get('/api/analytics/overview').set(authB);
      expect(analyticsB.status).toBe(200);
      expect(analyticsB.body.data.scoreOverTime).toHaveLength(0);
    });
  });
});

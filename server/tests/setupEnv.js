process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'jest_test_jwt_secret_key_2026';
process.env.JWT_EXPIRES_IN = '1d';
process.env.MONGO_URI =
  process.env.TEST_MONGO_URI ||
  process.env.MONGO_URI ||
  'mongodb://127.0.0.1:27017/interviewmate_jest_test';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.GEMINI_API_KEY = 'mock_gemini_api_key';
process.env.GEMINI_MODEL = 'gemini-2.5-flash';

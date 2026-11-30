import api from './axios';

export const interviewApi = {
  createInterview: async (payload) => {
    const { data } = await api.post('/interviews', payload, {
      timeout: 65000,
    });
    return data;
  },
  getInterviewById: async (interviewId) => {
    const { data } = await api.get(`/interviews/${interviewId}`);
    return data;
  },
  startInterview: async (interviewId) => {
    const { data } = await api.post(`/interviews/${interviewId}/start`);
    return data;
  },
  getSession: async (interviewId) => {
    const { data } = await api.get(`/interviews/${interviewId}/session`);
    return data;
  },
  saveAnswer: async (interviewId, payload) => {
    const { data } = await api.put(`/interviews/${interviewId}/answers`, payload);
    return data;
  },
  finishInterview: async (interviewId) => {
    const { data } = await api.post(`/interviews/${interviewId}/finish`);
    return data;
  },
};

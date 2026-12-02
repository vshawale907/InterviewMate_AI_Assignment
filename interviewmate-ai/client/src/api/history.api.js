import api from './axios';

export const historyApi = {
  getInterviews: async (params = {}) => {
    const { data } = await api.get('/interviews', { params });
    return data;
  },
};

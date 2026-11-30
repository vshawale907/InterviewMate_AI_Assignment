import api from './axios';

export const analyticsApi = {
  getOverview: async () => {
    const { data } = await api.get('/analytics/overview');
    return data;
  },
};

export const getAnalyticsOverview = analyticsApi.getOverview;

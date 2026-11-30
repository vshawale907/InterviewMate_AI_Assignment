import api from './axios';

export const userApi = {
  updateProfile: async (payload) => {
    const { data } = await api.put('/users/profile', payload);
    return data;
  },
  changePassword: async (payload) => {
    const { data } = await api.put('/users/change-password', payload);
    return data;
  },
};

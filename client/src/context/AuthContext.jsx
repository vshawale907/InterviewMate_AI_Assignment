import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { authApi } from '../api/auth.api';
import { setUnauthorizedHandler, TOKEN_STORAGE_KEY } from '../api/axios';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const logout = useCallback(
    (showToast = true) => {
      clearSession();
      if (showToast) {
        toast.success('Signed out successfully');
      }
    },
    [clearSession]
  );

  const loadUser = useCallback(async () => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!storedToken) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return null;
    }

    setLoading(true);
    try {
      const res = await authApi.getMe();
      const loadedUser = res?.data?.user || null;
      setUser(loadedUser);
      setToken(storedToken);
      return loadedUser;
    } catch {
      clearSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
      toast.error('Session expired. Please sign in again.');
    });

    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = useCallback(async (credentials) => {
    const res = await authApi.login(credentials);
    const { user: loggedInUser, token: newToken } = res.data;
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    setToken(newToken);
    setUser(loggedInUser);
    toast.success(`Welcome back, ${loggedInUser.name}!`);
    return loggedInUser;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await authApi.register(payload);
    const { user: newUser, token: newToken } = res.data;
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    setToken(newToken);
    setUser(newUser);
    toast.success('Account created successfully!');
    return newUser;
  }, []);

  const updateUser = useCallback((updatedUser) => {
    setUser(updatedUser);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user && token),
      login,
      register,
      logout,
      loadUser,
      updateUser,
    }),
    [user, token, loading, login, register, logout, loadUser, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

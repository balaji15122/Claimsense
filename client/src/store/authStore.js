// [ClaimSense] Deps: zustand | Purpose: Global state for logged-in user, login/register/logout actions, and dark mode toggle.
import { create } from 'zustand';
import { apiRequest } from '../api/client';

const getInitialTheme = () => {
  if (typeof window === 'undefined') return false;
  const saved = localStorage.getItem('claimsense_dark');
  if (saved !== null) return saved === 'true';
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches || false;
};

export const useAuthStore = create((set) => ({
  user: null,
  loading: true,
  darkMode: getInitialTheme(),

  toggleDarkMode: () =>
    set((state) => {
      const next = !state.darkMode;
      localStorage.setItem('claimsense_dark', String(next));
      document.documentElement.classList.toggle('dark', next);
      return { darkMode: next };
    }),

  initTheme: () =>
    set((state) => {
      document.documentElement.classList.toggle('dark', state.darkMode);
      return state;
    }),

  fetchMe: async () => {
    try {
      const data = await apiRequest('/auth/me');
      set({ user: data.user, loading: false });
    } catch {
      set({ user: null, loading: false });
    }
  },

  login: async (email, password) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password }
    });
    set({ user: data.user });
    return data.user;
  },

  register: async (name, email, password) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: { name, email, password }
    });
    set({ user: data.user });
    return data.user;
  },

  logout: async () => {
    await apiRequest('/auth/logout', { method: 'POST' });
    set({ user: null });
  }
}));

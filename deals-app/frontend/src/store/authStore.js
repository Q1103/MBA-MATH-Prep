import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../lib/api';

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      isLoading: false,

      login: async (email, password) => {
        set({ isLoading: true });
        const { data } = await api.post('/auth/login', { email, password });
        localStorage.setItem('accessToken', data.accessToken);
        set({ user: data.user, accessToken: data.accessToken, isLoading: false });
        return data;
      },

      register: async (userData) => {
        set({ isLoading: true });
        const { data } = await api.post('/auth/register', userData);
        localStorage.setItem('accessToken', data.accessToken);
        set({ user: data.user, accessToken: data.accessToken, isLoading: false });
        return data;
      },

      logout: async () => {
        await api.post('/auth/logout').catch(() => null);
        localStorage.removeItem('accessToken');
        set({ user: null, accessToken: null });
      },

      refreshUser: async () => {
        const { data } = await api.get('/user/me');
        set({ user: data });
      },

      updateUser: (updates) => set((state) => ({ user: { ...state.user, ...updates } })),

      isSubscribed: () => {
        const status = get().user?.subscriptionStatus;
        return ['ACTIVE', 'TRIALING', 'GRACE'].includes(status);
      },

      canAccessQR: () => {
        const status = get().user?.subscriptionStatus;
        return ['ACTIVE', 'TRIALING'].includes(status);
      }
    }),
    { name: 'deals-auth', partialize: (state) => ({ user: state.user }) }
  )
);

export default useAuthStore;

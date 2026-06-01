import { create } from 'zustand';
import api from '../services/api';

interface UserPayload {
  id: string;
  email: string;
  role: string;
  companyName: string;
  companyCode?: string;
}

interface AuthState {
  user: UserPayload | null;
  ready: boolean; // true cuando ya hemos comprobado la sesión al arrancar
  setUser: (user: UserPayload | null) => void;
  logout: () => void;
  checkSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: JSON.parse(localStorage.getItem('pro_user') || 'null'),
  ready: false,
  setUser: (user) => {
    if (user) localStorage.setItem('pro_user', JSON.stringify(user));
    else localStorage.removeItem('pro_user');
    set({ user });
  },
  logout: () => {
    localStorage.removeItem('pro_user');
    set({ user: null });
  },

  checkSession: async () => {
    try {
      const res = await api.get('/auth/me');
      if (res.data.success) {
        localStorage.setItem('pro_user', JSON.stringify(res.data.user));
        set({ user: res.data.user });
      }
    } catch {
      localStorage.removeItem('pro_user');
      set({ user: null });
    } finally {
      set({ ready: true });
    }
  },
}));
import { create } from 'zustand';

interface UserPayload {
  id: string;
  email: string;
  role: string;
  companyName: string;
  companyCode?: string;
}

interface AuthState {
  user: UserPayload | null;
  setUser: (user: UserPayload | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: JSON.parse(localStorage.getItem('pro_user') || 'null'),
  setUser: (user) => {
    if (user) localStorage.setItem('pro_user', JSON.stringify(user));
    else localStorage.removeItem('pro_user');
    set({ user });
  },
  logout: () => {
    localStorage.removeItem('pro_user');
    set({ user: null });
  }
}));
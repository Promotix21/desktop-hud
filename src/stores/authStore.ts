import { create } from "zustand";

export interface AuthStatus {
  is_authenticated: boolean;
  user_email: string | null;
  user_name: string | null;
  user_avatar: string | null;
  scopes: string[];
}

interface AuthStore {
  isAuthenticated: boolean;
  userEmail: string | null;
  userName: string | null;
  userAvatar: string | null;
  scopes: string[];
  isLoading: boolean;
  setAuthStatus: (status: AuthStatus) => void;
  setLoading: (loading: boolean) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  isAuthenticated: false,
  userEmail: null,
  userName: null,
  userAvatar: null,
  scopes: [],
  isLoading: false,

  setAuthStatus: (status) =>
    set({
      isAuthenticated: status.is_authenticated,
      userEmail: status.user_email,
      userName: status.user_name,
      userAvatar: status.user_avatar,
      scopes: status.scopes,
    }),

  setLoading: (loading) => set({ isLoading: loading }),

  clearAuth: () =>
    set({
      isAuthenticated: false,
      userEmail: null,
      userName: null,
      userAvatar: null,
      scopes: [],
    }),
}));

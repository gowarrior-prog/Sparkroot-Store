"use client";

import { create } from "zustand";
import type { User } from "@/types/store";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  authChecked: boolean;
  login: (user: User) => void;
  signup: (user: User) => void;
  logout: () => void;
  setAuthChecked: (checked: boolean) => void;
  updateProfile: (patch: Partial<User>) => void;
}

/**
 * Auth state is kept strictly in memory (no localStorage token persistence).
 */
export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  isAuthenticated: false,
  authChecked: false,
  login: (user) => set({ user, isAuthenticated: true, authChecked: true }),
  signup: (user) => set({ user, isAuthenticated: true, authChecked: true }),
  logout: () => set({ user: null, isAuthenticated: false, authChecked: true }),
  setAuthChecked: (checked) => set({ authChecked: checked }),
  updateProfile: (patch) => {
    const current = get().user;
    if (!current) return;
    set({ user: { ...current, ...patch } });
  },
}));

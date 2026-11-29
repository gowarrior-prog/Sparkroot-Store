"use client";

import { create } from "zustand";

export interface ToastItem {
  id: string;
  message: string;
  variant?: "default" | "success" | "danger";
}

interface ToastState {
  toasts: ToastItem[];
  showToast: (message: string, variant?: ToastItem["variant"]) => void;
  dismissToast: (id: string) => void;
}

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  showToast: (message, variant = "default") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set({ toasts: [...get().toasts, { id, message, variant }] });
    setTimeout(() => {
      set({ toasts: get().toasts.filter((t) => t.id !== id) });
    }, 3000);
  },
  dismissToast: (id) =>
    set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

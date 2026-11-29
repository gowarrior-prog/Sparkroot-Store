"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type SparkRootTheme = "sparkroot-light" | "sparkroot-dark";

interface ThemeState {
  theme: SparkRootTheme;
  setTheme: (theme: SparkRootTheme) => void;
  toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: "sparkroot-light",
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set({
          theme:
            get().theme === "sparkroot-light"
              ? "sparkroot-dark"
              : "sparkroot-light",
        }),
    }),
    {
      name: "sparkroot-theme",
      partialize: (state) => ({ theme: state.theme }),
    }
  )
);

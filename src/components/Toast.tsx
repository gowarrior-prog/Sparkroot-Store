"use client";

import React from "react";
import { X, CheckCircle2, AlertCircle } from "lucide-react";
import { useToastStore } from "@/store/toastStore";
import { cn } from "@/lib/utils";

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const dismissToast = useToastStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-20 md:bottom-5 right-5 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={cn(
            "pointer-events-auto flex items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-3 text-sm text-fg shadow-lg animate-fade-up",
            toast.variant === "danger" && "border-danger/50 text-danger"
          )}
          role="status"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {toast.variant === "danger" ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-danger" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-fg" />
            )}
            <span className="truncate font-medium">{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="rounded-full p-1 text-muted hover:text-fg hover:bg-tile transition-colors cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

"use client";

import React, { useEffect } from "react";
import { AlertTriangle, LogOut, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "neutral";
  icon?: "trash" | "logout" | "alert";
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  icon = "alert",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [loading, onCancel, open]);

  if (!open) return null;

  const IconComp =
    icon === "trash" ? Trash2 : icon === "logout" ? LogOut : AlertTriangle;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      {/* Backdrop */}
      <div
        onClick={() => !loading && onCancel()}
        className="fixed inset-0 bg-black/45 backdrop-blur-xs animate-fade-in"
      />

      {/* Modal Card */}
      <div className="relative z-10 w-full max-w-sm rounded-[28px] border border-line bg-card p-6 shadow-2xl animate-fade-up">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          aria-label="Close modal"
          className="absolute right-4 top-4 h-8 w-8 rounded-full grid place-items-center text-muted hover:bg-tile hover:text-fg transition-colors cursor-pointer disabled:opacity-40"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col items-center text-center space-y-3 pt-1">
          <div
            className={cn(
              "h-12 w-12 rounded-2xl grid place-items-center",
              variant === "danger"
                ? "bg-danger/10 text-danger"
                : "bg-tile text-fg"
            )}
          >
            <IconComp className="h-5 w-5" />
          </div>

          <h2
            id="confirm-modal-title"
            className="font-heading text-lg font-bold text-fg"
          >
            {title}
          </h2>

          <p className="text-sm text-muted leading-relaxed">{description}</p>
        </div>

        <div className="mt-6 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="flex-1 h-11 rounded-full border border-line text-sm font-semibold text-fg hover:bg-tile transition-colors cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={cn(
              "flex-1 h-11 rounded-full text-sm font-semibold transition-all cursor-pointer disabled:opacity-50 active:scale-[0.98]",
              variant === "danger"
                ? "bg-danger text-white hover:opacity-90"
                : "bg-accent text-accent-fg hover:opacity-90"
            )}
          >
            {loading ? "Please wait..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

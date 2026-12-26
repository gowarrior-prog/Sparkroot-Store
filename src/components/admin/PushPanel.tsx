"use client";

import React from "react";
import { Send } from "lucide-react";
import { useZodForm } from "@/hooks/useZodForm";
import { isPushConfigured } from "@/lib/pushConfig";
import {
  pushNotificationSchema,
  type PushNotificationInput,
} from "@/lib/schemas";
import { useToastStore } from "@/store/toastStore";
import { cn } from "@/lib/utils";

const fieldClass = (hasError: boolean) =>
  cn(
    "w-full rounded-[14px] border-[1.5px] bg-bg px-4 py-3 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-fg",
    hasError ? "border-danger" : "border-line"
  );

export function PushPanel() {
  const showToast = useToastStore((s) => s.showToast);
  const form = useZodForm<PushNotificationInput>({
    schema: pushNotificationSchema,
    initialValues: { title: "", body: "", url: "/shop" },
  });

  const handleSubmit = form.handleSubmit(async (data) => {
    try {
      const res = await fetch("/api/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        showToast(json.error ?? "Failed to send notification", "danger");
        return;
      }
      showToast("Notification sent");
      form.reset();
    } catch {
      showToast("Network error while sending notification", "danger");
    }
  });

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="p-6 rounded-[24px] bg-card border border-line space-y-5 max-w-lg animate-fade-up"
    >
      <div>
        <h2 className="font-heading text-lg font-bold">Send a notification</h2>
        <p className="text-xs text-muted mt-1">
          Goes to everyone who turned notifications on, even when the website is
          closed.
        </p>
      </div>

      {!isPushConfigured && (
        <p className="rounded-[14px] bg-tile p-4 text-sm text-danger">
          Firebase is not set up yet. Follow “Push notifications” in README.md.
        </p>
      )}

      <div className="space-y-1.5">
        <label htmlFor="push-title" className="text-[13px] font-semibold">
          Title
        </label>
        <input
          id="push-title"
          name="title"
          value={form.values.title}
          onChange={form.onChange}
          onBlur={form.onBlur}
          maxLength={80}
          placeholder="Weekend sale is live"
          className={fieldClass(Boolean(form.errors.title))}
        />
        {form.errors.title && (
          <p className="text-xs text-danger">{form.errors.title}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="push-body" className="text-[13px] font-semibold">
          Message
        </label>
        <textarea
          id="push-body"
          name="body"
          rows={3}
          value={form.values.body}
          onChange={form.onChange}
          onBlur={form.onBlur}
          maxLength={240}
          placeholder="Up to 30% off watches until Sunday."
          className={fieldClass(Boolean(form.errors.body))}
        />
        {form.errors.body && (
          <p className="text-xs text-danger">{form.errors.body}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="push-url" className="text-[13px] font-semibold">
          Page to open
        </label>
        <input
          id="push-url"
          name="url"
          value={form.values.url}
          onChange={form.onChange}
          onBlur={form.onBlur}
          placeholder="/shop"
          className={fieldClass(Boolean(form.errors.url))}
        />
        {form.errors.url && (
          <p className="text-xs text-danger">{form.errors.url}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={form.isSubmitting || !isPushConfigured}
        className="inline-flex items-center gap-2 h-12 px-7 rounded-full bg-accent text-accent-fg text-sm font-semibold hover:opacity-90 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <Send className="h-4 w-4" />
        <span>{form.isSubmitting ? "Sending..." : "Send to everyone"}</span>
      </button>
    </form>
  );
}

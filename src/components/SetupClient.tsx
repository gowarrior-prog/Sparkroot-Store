"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useZodForm } from "@/hooks/useZodForm";
import { signupSchema, type SignupInput } from "@/lib/schemas";
import { useAuthStore } from "@/store/authStore";
import type { User } from "@/types/store";
import { cn } from "@/lib/utils";

export function SetupClient() {
  const router = useRouter();
  const login = useAuthStore((s) => s.login);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const form = useZodForm<SignupInput>({
    schema: signupSchema,
    initialValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

  const handleSubmit = form.handleSubmit(async (data) => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !json.user) {
        setError(json.error ?? "Unable to complete setup");
        return;
      }
      login(json.user);
      router.replace("/admin");
    } catch {
      setError("Network error while completing setup");
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <main className="min-h-screen bg-bg text-fg flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-3xl border border-line bg-card p-8 space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            One-time setup
          </p>
          <h1 className="text-2xl font-bold tracking-tight">
            Create Administrator Account
          </h1>
          <p className="text-sm text-muted">
            This setup page locks permanently once the first admin account is created.
          </p>
        </div>

        {error && (
          <div className="rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="setup-name" className="text-sm font-semibold">
              Full name
            </label>
            <input
              id="setup-name"
              name="name"
              type="text"
              value={form.values.name}
              onChange={form.onChange}
              onBlur={form.onBlur}
              placeholder="Admin Name"
              className={cn(
                "w-full h-12 rounded-[14px] border-[1.5px] bg-bg px-4 text-sm focus:outline-none focus:border-fg",
                form.errors.name ? "border-danger" : "border-line"
              )}
            />
            {form.errors.name && (
              <p className="text-xs text-danger">{form.errors.name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="setup-email" className="text-sm font-semibold">
              Admin email
            </label>
            <input
              id="setup-email"
              name="email"
              type="email"
              value={form.values.email}
              onChange={form.onChange}
              onBlur={form.onBlur}
              placeholder="admin@example.com"
              className={cn(
                "w-full h-12 rounded-[14px] border-[1.5px] bg-bg px-4 text-sm focus:outline-none focus:border-fg",
                form.errors.email ? "border-danger" : "border-line"
              )}
            />
            {form.errors.email && (
              <p className="text-xs text-danger">{form.errors.email}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="setup-phone" className="text-sm font-semibold">
              Phone
            </label>
            <input
              id="setup-phone"
              name="phone"
              type="tel"
              value={form.values.phone}
              onChange={form.onChange}
              onBlur={form.onBlur}
              placeholder="Enter phone number"
              className={cn(
                "w-full h-12 rounded-[14px] border-[1.5px] border-line bg-bg px-4 text-sm focus:outline-none focus:border-fg",
                form.errors.phone ? "border-danger" : "border-line"
              )}
            />
            {form.errors.phone && (
              <p className="text-xs text-danger">{form.errors.phone}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="setup-password" className="text-sm font-semibold">
              Password
            </label>
            <input
              id="setup-password"
              name="password"
              type="password"
              value={form.values.password}
              onChange={form.onChange}
              onBlur={form.onBlur}
              placeholder="Minimum 6 characters"
              className={cn(
                "w-full h-12 rounded-[14px] border-[1.5px] bg-bg px-4 text-sm focus:outline-none focus:border-fg",
                form.errors.password ? "border-danger" : "border-line"
              )}
            />
            {form.errors.password && (
              <p className="text-xs text-danger">{form.errors.password}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="setup-confirm" className="text-sm font-semibold">
              Confirm password
            </label>
            <input
              id="setup-confirm"
              name="confirmPassword"
              type="password"
              value={form.values.confirmPassword}
              onChange={form.onChange}
              onBlur={form.onBlur}
              placeholder="Re-enter password"
              className={cn(
                "w-full h-12 rounded-[14px] border-[1.5px] bg-bg px-4 text-sm focus:outline-none focus:border-fg",
                form.errors.confirmPassword ? "border-danger" : "border-line"
              )}
            />
            {form.errors.confirmPassword && (
              <p className="text-xs text-danger">
                {form.errors.confirmPassword}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-full bg-accent text-accent-fg text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "Creating Admin..." : "Create Admin Account"}
          </button>
        </form>
      </div>
    </main>
  );
}

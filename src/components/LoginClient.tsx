"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Heart, Moon, Sun } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useMounted } from "@/hooks/useMounted";
import { useZodForm } from "@/hooks/useZodForm";
import {
  loginSchema,
  signupSchema,
  type LoginInput,
  type SignupInput,
} from "@/lib/schemas";
import { useAuthStore } from "@/store/authStore";
import { useThemeStore } from "@/store/themeStore";
import { useToastStore } from "@/store/toastStore";
import { createSupabaseOAuthClient } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import type { User } from "@/types/store";

export function LoginClient() {
  const router = useRouter();
  const mounted = useMounted();
  const [mode, setMode] = useState<"in" | "up">("in");
  // undefined = nothing set yet, so show the OAuth error from the URL if any
  const [authErrorState, setAuthError] = useState<string | null | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [showSignupPass, setShowSignupPass] = useState(false);
  const [showSignupConfirm, setShowSignupConfirm] = useState(false);

  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const login = useAuthStore((s) => s.login);
  const signup = useAuthStore((s) => s.signup);
  const showToast = useToastStore((s) => s.showToast);

  const urlError = useMemo(
    () =>
      mounted
        ? new URLSearchParams(window.location.search).get("error")
        : null,
    [mounted]
  );
  const authError = authErrorState === undefined ? urlError : authErrorState;

  const loginForm = useZodForm<LoginInput>({
    schema: loginSchema,
    initialValues: { email: "", password: "" },
  });

  const signupForm = useZodForm<SignupInput>({
    schema: signupSchema,
    initialValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

  const handleBack = async () => {
    try {
      await fetch("/api/auth/unlock", { method: "POST" });
    } catch {
      // Ignore network errors
    }
    router.push("/shop");
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    const supabase = createSupabaseOAuthClient();
    if (!supabase) {
      setAuthError("Google sign-in is not configured.");
      return;
    }

    setGoogleLoading(true);
    try {
      const redirectTo = `${window.location.origin}/auth/callback`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) {
        setAuthError(error.message || "Unable to start Google sign-in");
        setGoogleLoading(false);
      }
    } catch {
      setAuthError("Unable to reach Google authentication");
      setGoogleLoading(false);
    }
  };

  const handleLoginSubmit = loginForm.handleSubmit(async (data) => {
    setAuthError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !json.user) {
        setAuthError(json.error || "Invalid email or password");
        return;
      }
      login(json.user);
      showToast("Signed in successfully");
      router.push(json.user.role === "admin" ? "/admin" : "/account");
    } catch {
      setAuthError("Unable to reach authentication server");
    } finally {
      setSubmitting(false);
    }
  });

  const handleSignupSubmit = signupForm.handleSubmit(async (data) => {
    setAuthError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !json.user) {
        setAuthError(json.error || "Could not create account");
        return;
      }
      signup(json.user);
      showToast("Account created");
      router.push(json.user.role === "admin" ? "/admin" : "/account");
    } catch {
      setAuthError("Unable to reach authentication server");
    } finally {
      setSubmitting(false);
    }
  });

  const inputClass = (hasError?: boolean) =>
    cn(
      "w-full h-[52px] rounded-[14px] border-[1.5px] bg-card px-4 text-[15px] text-fg placeholder:text-muted transition-colors focus:outline-none focus:border-fg",
      hasError ? "border-danger" : "border-line hover:border-muted"
    );

  const isIn = mode === "in";

  return (
    <div className="min-h-screen flex flex-col bg-bg text-fg">
      <header className="border-b border-line bg-bg">
        <div className="mx-auto max-w-[1200px] px-6 h-[72px] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleBack}
            aria-label="Back to SparkRoot home"
            className="text-left cursor-pointer"
          >
            <Logo size="sm" subtitle="EVERYTHING STORE" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-2 px-4 h-10 rounded-full border border-line text-sm font-semibold text-fg hover:bg-tile transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to shop</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Switch light or dark theme"
              className="w-11 h-11 rounded-full grid place-items-center text-fg hover:bg-tile transition-colors cursor-pointer"
            >
              {mounted && theme === "sparkroot-dark" ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-[1200px] px-6 py-14 sm:py-20 flex flex-wrap gap-14 items-center justify-center">
          {/* Left Form Column */}
          <div className="flex-1 basis-[380px] max-w-[480px] min-w-0 flex flex-col gap-7 animate-fade-up">
            <div className="space-y-2.5">
              <h1 className="font-heading text-4xl sm:text-5xl font-bold tracking-tight leading-[1.04] text-fg">
                {isIn ? "Welcome back" : "Create your account"}
              </h1>
              <p className="text-base leading-relaxed text-muted">
                {isIn
                  ? "Sign in to track orders and manage your account."
                  : "It takes a minute. Create your SparkRoot account securely."}
              </p>
            </div>

            {/* Mode Switcher */}
            <div className="flex p-1.5 rounded-full bg-tile">
              <button
                type="button"
                aria-pressed={isIn}
                onClick={() => {
                  setMode("in");
                  setAuthError(null);
                }}
                className={cn(
                  "flex-1 h-11 rounded-full text-[15px] font-semibold transition-all cursor-pointer",
                  isIn ? "bg-card text-fg shadow-2xs" : "text-muted hover:text-fg"
                )}
              >
                Sign in
              </button>
              <button
                type="button"
                aria-pressed={!isIn}
                onClick={() => {
                  setMode("up");
                  setAuthError(null);
                }}
                className={cn(
                  "flex-1 h-11 rounded-full text-[15px] font-semibold transition-all cursor-pointer",
                  !isIn ? "bg-card text-fg shadow-2xs" : "text-muted hover:text-fg"
                )}
              >
                Create account
              </button>
            </div>

            {authError && (
              <div
                role="alert"
                className="rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm font-medium text-danger"
              >
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={googleLoading || submitting}
              className="flex items-center justify-center gap-3 h-[52px] rounded-full border-[1.5px] border-line bg-card text-[15px] font-semibold text-fg hover:bg-tile active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.08.72-2.46 1.15-4.22 1.15-3.24 0-5.99-2.19-6.97-5.13H1.02v3.14C3.05 21.2 7.21 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.03 14.01c-.25-.72-.39-1.49-.39-2.29s.14-1.57.39-2.29V6.29H1.02A11.98 11.98 0 0 0 0 11.72c0 1.93.46 3.76 1.02 5.43l4.01-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.8 1.02 6.86l4.01 3.14c.98-2.94 3.73-5.25 6.97-5.25Z"
                />
              </svg>
              <span>
                {googleLoading ? "Connecting to Google..." : "Continue with Google"}
              </span>
            </button>

            <div className="flex items-center gap-3">
              <span className="h-px flex-1 bg-line" />
              <span className="text-xs font-medium uppercase tracking-wider text-muted">
                or
              </span>
              <span className="h-px flex-1 bg-line" />
            </div>

            {isIn ? (
              <form
                onSubmit={handleLoginSubmit}
                noValidate
                className="flex flex-col gap-4"
              >
                <div className="flex flex-col gap-2">
                  <label htmlFor="login-email" className="text-sm font-semibold">
                    Email or username
                  </label>
                  <input
                    id="login-email"
                    name="email"
                    type="text"
                    value={loginForm.values.email}
                    onChange={loginForm.onChange}
                    onBlur={loginForm.onBlur}
                    placeholder="name@example.com or username"
                    className={inputClass(Boolean(loginForm.errors.email))}
                  />
                  {loginForm.errors.email && (
                    <span className="text-xs text-danger">
                      {loginForm.errors.email}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="login-pass" className="text-sm font-semibold">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="login-pass"
                      name="password"
                      type={showLoginPass ? "text" : "password"}
                      value={loginForm.values.password}
                      onChange={loginForm.onChange}
                      onBlur={loginForm.onBlur}
                      placeholder="At least 8 characters"
                      className={cn(
                        inputClass(Boolean(loginForm.errors.password)),
                        "pr-12"
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPass((v) => !v)}
                      aria-label={showLoginPass ? "Hide password" : "Show password"}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-fg transition-colors cursor-pointer"
                    >
                      {showLoginPass ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {loginForm.errors.password && (
                    <span className="text-xs text-danger">
                      {loginForm.errors.password}
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center justify-center gap-2.5 h-14 mt-1 rounded-full bg-accent text-accent-fg text-base font-semibold hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
                >
                  <span>{submitting ? "Signing in..." : "Sign in"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <form
                onSubmit={handleSignupSubmit}
                noValidate
                className="flex flex-col gap-4"
              >
                <div className="flex flex-col gap-2">
                  <label htmlFor="signup-name" className="text-sm font-semibold">
                    Full name
                  </label>
                  <input
                    id="signup-name"
                    name="name"
                    type="text"
                    value={signupForm.values.name}
                    onChange={signupForm.onChange}
                    onBlur={signupForm.onBlur}
                    placeholder="Your name"
                    className={inputClass(Boolean(signupForm.errors.name))}
                  />
                  {signupForm.errors.name && (
                    <span className="text-xs text-danger">
                      {signupForm.errors.name}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor="signup-email"
                      className="text-sm font-semibold"
                    >
                      Email
                    </label>
                    <input
                      id="signup-email"
                      name="email"
                      type="email"
                      value={signupForm.values.email}
                      onChange={signupForm.onChange}
                      onBlur={signupForm.onBlur}
                      placeholder="name@example.com"
                      className={inputClass(Boolean(signupForm.errors.email))}
                    />
                    {signupForm.errors.email && (
                      <span className="text-xs text-danger">
                        {signupForm.errors.email}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor="signup-phone"
                      className="text-sm font-semibold"
                    >
                      Phone
                    </label>
                    <input
                      id="signup-phone"
                      name="phone"
                      type="tel"
                      value={signupForm.values.phone}
                      onChange={signupForm.onChange}
                      onBlur={signupForm.onBlur}
                      placeholder="Enter phone number"
                      className={inputClass(Boolean(signupForm.errors.phone))}
                    />
                    {signupForm.errors.phone && (
                      <span className="text-xs text-danger">
                        {signupForm.errors.phone}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor="signup-pass"
                      className="text-sm font-semibold"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="signup-pass"
                        name="password"
                        type={showSignupPass ? "text" : "password"}
                        value={signupForm.values.password}
                        onChange={signupForm.onChange}
                        onBlur={signupForm.onBlur}
                        placeholder="Min 6 characters"
                        className={cn(
                          inputClass(Boolean(signupForm.errors.password)),
                          "pr-12"
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPass((v) => !v)}
                        aria-label={showSignupPass ? "Hide password" : "Show password"}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-fg transition-colors cursor-pointer"
                      >
                        {showSignupPass ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {signupForm.errors.password && (
                      <span className="text-xs text-danger">
                        {signupForm.errors.password}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor="signup-confirm"
                      className="text-sm font-semibold"
                    >
                      Confirm password
                    </label>
                    <div className="relative">
                      <input
                        id="signup-confirm"
                        name="confirmPassword"
                        type={showSignupConfirm ? "text" : "password"}
                        value={signupForm.values.confirmPassword}
                        onChange={signupForm.onChange}
                        onBlur={signupForm.onBlur}
                        placeholder="Repeat password"
                        className={cn(
                          inputClass(
                            Boolean(signupForm.errors.confirmPassword)
                          ),
                          "pr-12"
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupConfirm((v) => !v)}
                        aria-label={
                          showSignupConfirm ? "Hide password" : "Show password"
                        }
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-fg transition-colors cursor-pointer"
                      >
                        {showSignupConfirm ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {signupForm.errors.confirmPassword && (
                      <span className="text-xs text-danger">
                        {signupForm.errors.confirmPassword}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center justify-center gap-2.5 h-14 mt-1 rounded-full bg-accent text-accent-fg text-base font-semibold hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60"
                >
                  <span>{submitting ? "Creating..." : "Create account"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={handleBack}
              className="flex items-center justify-center gap-2 h-[54px] rounded-full border-[1.5px] border-fg text-[15px] font-semibold text-fg hover:bg-tile active:scale-[0.98] transition-all cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to store</span>
            </button>
          </div>

          {/* Right Visual Side Card */}
          <div className="hidden lg:flex flex-1 basis-[380px] max-w-[500px] min-w-0 animate-fade-up">
            <div className="relative w-full aspect-[4/5] rounded-[36px] bg-tile flex items-center justify-center overflow-hidden border border-line/50">
              <div
                className="pointer-events-none absolute w-[70%] aspect-square rounded-full bg-card/70"
                aria-hidden="true"
              />
              <div className="relative flex items-center justify-center p-8 animate-float-subtle">
                <Logo size="lg" stacked animate />
              </div>

              <div className="absolute left-[8%] top-[9%] flex items-center gap-2.5 px-4 py-3 rounded-full bg-card text-sm font-medium shadow-md border border-line/40">
                <span className="w-2 h-2 rounded-full bg-accent" />
                <span>Track your orders</span>
              </div>

              <div className="absolute right-[8%] bottom-[9%] flex items-center gap-2.5 px-4 py-3 rounded-full bg-card text-sm font-medium shadow-md border border-line/40">
                <Heart className="h-4 w-4 text-fg" />
                <span>Save your favourites</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-[1200px] px-6 py-7 flex flex-wrap justify-between gap-3 text-[13px] text-muted">
          <span>© 2026 SparkRoot, Everything Store. All rights reserved.</span>
          <span>Cash on delivery available</span>
        </div>
      </footer>
    </div>
  );
}

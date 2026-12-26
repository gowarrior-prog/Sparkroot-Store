import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Mail, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Privacy Policy | SparkRoot",
  description:
    "Learn how SparkRoot collects, uses, and protects your account, Google OAuth, order, and customer support information.",
};

const SECTIONS = [
  {
    num: "01",
    title: "Overview",
    body: [
      "SparkRoot (https://sparkroot-red.vercel.app/) respects your privacy and is committed to protecting the personal information you share when browsing our store, creating an account, or placing an order.",
      "This Privacy Policy explains what data we collect, why we collect it, how it is safeguarded, and how you can request updates or deletion.",
    ],
  },
  {
    num: "02",
    title: "Google OAuth & Account Data",
    body: [
      "When you sign in with Google, SparkRoot accesses only your basic Google profile information—your name, email address, and profile picture—strictly for authentication, account creation, and a personalized store experience.",
      "We never sell, rent, or trade your Google user data to third parties, and we never use your Google account data for unconsented advertising or third-party marketing.",
    ],
  },
  {
    num: "03",
    title: "Order & Customer Information",
    body: [
      "When you place an order, submit a contact inquiry, or request a return, we collect necessary details such as your name, phone number, email address, shipping city, street address, and order notes.",
      "This information is used solely to verify and fulfill your orders, coordinate Cash on Delivery (COD) shipments, process returns, and respond to customer support requests.",
    ],
  },
  {
    num: "04",
    title: "Cookies, Storage & Security",
    body: [
      "SparkRoot uses essential, signed HttpOnly session cookies (with SameSite=Lax and Secure flags in production) to keep you signed in and enforce role-based access control.",
      "When you install the SparkRoot app, we record a random device number, whether it is an Android phone, an iPhone or a computer, when the app was installed and last opened, and the account or guest order used on it. This shows us how many people use the app.",
      "Browser local storage is used only for non-sensitive storefront preferences such as theme selection, shopping cart items, wishlist IDs, and the random device number—never for storing passwords, auth tokens, or sensitive credentials. Passwords are hashed using bcrypt, and all traffic is transmitted over HTTPS.",
    ],
  },
  {
    num: "05",
    title: "Data Retention & User Requests",
    body: [
      "We retain account and order records only as long as needed to provide our services, resolve disputes, and meet legal or accounting obligations.",
      "You may request to review, update, or delete your account and personal data at any time using the contact details below.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-fg">
      <Navbar />

      <main className="flex-1">
        <article className="mx-auto max-w-[780px] px-6 pt-12 pb-16 space-y-10">
          {/* Top navigation & switcher */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-fg transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to home</span>
            </Link>

            <nav
              aria-label="Legal pages"
              className="inline-flex items-center rounded-full border border-line bg-card p-1 text-xs font-semibold"
            >
              <span className="rounded-full bg-accent px-3.5 py-1.5 text-accent-fg">
                Privacy Policy
              </span>
              <Link
                href="/terms"
                className="rounded-full px-3.5 py-1.5 text-muted hover:text-fg transition-colors"
              >
                Terms of Service
              </Link>
            </nav>
          </div>

          {/* Header */}
          <header className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3.5 py-1.5 text-xs font-semibold text-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-fg" />
              <span>Last updated December 7, 2026</span>
            </div>

            <h1 className="font-heading text-4xl sm:text-5xl font-bold tracking-tight text-fg">
              Privacy Policy
            </h1>
            <p className="text-base sm:text-[17px] leading-relaxed text-muted">
              How SparkRoot (
              <span className="text-fg font-medium">
                https://sparkroot-red.vercel.app/
              </span>
              ) collects, uses, and protects your account, Google sign-in, and
              order information.
            </p>
          </header>

          {/* Sections */}
          <div className="space-y-4">
            {SECTIONS.map((section) => (
              <section
                key={section.num}
                className="rounded-3xl border border-line bg-card p-6 sm:p-7 space-y-3"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-tile text-[11px] font-bold tracking-wider text-fg">
                    {section.num}
                  </span>
                  <h2 className="font-heading text-lg sm:text-xl font-bold text-fg">
                    {section.title}
                  </h2>
                </div>
                <div className="space-y-2.5 pl-0 sm:pl-10 text-[15px] leading-relaxed text-muted">
                  {section.body.map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ))}
          </div>

          {/* Contact Box */}
          <section className="rounded-3xl border border-line bg-tile/60 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1">
              <h2 className="font-heading text-base font-bold text-fg">
                Privacy & Data Requests
              </h2>
              <p className="text-sm text-muted">
                Reach out anytime for data access, updates, or account deletion.
              </p>
            </div>
            <div className="flex flex-col gap-1.5 text-sm font-medium text-fg shrink-0">
              <a
                href="mailto:sparkrootofficial@gmail.com"
                className="inline-flex items-center gap-2 hover:text-muted transition-colors"
              >
                <Mail className="h-4 w-4 text-muted" />
                <span>sparkrootofficial@gmail.com</span>
              </a>
            </div>
          </section>

          {/* Bottom Cross-links */}
          <div className="pt-2 border-t border-line flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-fg hover:text-muted transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to SparkRoot</span>
            </Link>
            <Link
              href="/terms"
              className="inline-flex items-center gap-2 text-sm font-semibold text-fg hover:text-muted transition-colors"
            >
              <span>Read Terms of Service</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}

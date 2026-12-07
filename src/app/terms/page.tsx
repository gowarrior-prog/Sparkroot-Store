import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, FileText, Mail, Phone } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "Terms of Service | SparkRoot",
  description:
    "Read the Terms of Service governing accounts, orders, pricing, returns, intellectual property, and liability on SparkRoot.",
};

const SECTIONS = [
  {
    num: "01",
    title: "Acceptance of Terms",
    body: [
      "By accessing, browsing, creating an account, or placing an order on SparkRoot (https://sparkroot-red.vercel.app/), you agree to be bound by these Terms of Service and our Privacy Policy.",
      "If you do not agree with any part of these terms, please refrain from using the website or placing orders.",
    ],
  },
  {
    num: "02",
    title: "User Accounts & Acceptable Use",
    body: [
      "You are responsible for providing accurate, current contact and delivery details when registering or checking out, and for maintaining the confidentiality of your account credentials.",
      "You agree not to misuse the platform, attempt unauthorized access to administrative systems or other users' data, submit fraudulent orders, or interfere with normal store operations.",
    ],
  },
  {
    num: "03",
    title: "Products, Pricing, Delivery & Returns",
    body: [
      "All product descriptions, stock counts, and prices (listed in PKR) are subject to availability and may be updated without prior notice. We reserve the right to cancel or limit orders affected by stock shortages or pricing errors.",
      "Orders placed with Cash on Delivery (COD) are confirmed subject to valid phone and address verification. Eligible unused items in original packaging may be requested for return within 7 days of delivery through our Returns page.",
    ],
  },
  {
    num: "04",
    title: "Intellectual Property",
    body: [
      "All trademarks, logos, brand names, product photography, custom artwork, and website copy displayed on SparkRoot are the property of SparkRoot or its licensors.",
      "You may not reproduce, distribute, modify, or commercially exploit any site content without prior written permission.",
    ],
  },
  {
    num: "05",
    title: "Limitation of Liability",
    body: [
      "SparkRoot provides its storefront and services on an \"as-is\" and \"as-available\" basis. To the fullest extent permitted by applicable law, SparkRoot shall not be liable for any indirect, incidental, or consequential damages arising from your use of the store or third-party courier delays.",
    ],
  },
];

export default function TermsPage() {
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
              <Link
                href="/privacy-policy"
                className="rounded-full px-3.5 py-1.5 text-muted hover:text-fg transition-colors"
              >
                Privacy Policy
              </Link>
              <span className="rounded-full bg-accent px-3.5 py-1.5 text-accent-fg">
                Terms of Service
              </span>
            </nav>
          </div>

          {/* Header */}
          <header className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3.5 py-1.5 text-xs font-semibold text-muted">
              <FileText className="h-3.5 w-3.5 text-fg" />
              <span>Last updated December 7, 2026</span>
            </div>

            <h1 className="font-heading text-4xl sm:text-5xl font-bold tracking-tight text-fg">
              Terms of Service
            </h1>
            <p className="text-base sm:text-[17px] leading-relaxed text-muted">
              The rules and conditions for using SparkRoot (
              <span className="text-fg font-medium">
                https://sparkroot-red.vercel.app/
              </span>
              ) and placing orders.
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
                Questions about these Terms?
              </h2>
              <p className="text-sm text-muted">
                Contact our team for any clarification regarding store terms.
              </p>
            </div>
            <div className="flex flex-col gap-1.5 text-sm font-medium text-fg shrink-0">
              <a
                href="mailto:subhandeveloperofficial@gmail.com"
                className="inline-flex items-center gap-2 hover:text-muted transition-colors"
              >
                <Mail className="h-4 w-4 text-muted" />
                <span>subhandeveloperofficial@gmail.com</span>
              </a>
              <a
                href="tel:03456228250"
                className="inline-flex items-center gap-2 hover:text-muted transition-colors"
              >
                <Phone className="h-4 w-4 text-muted" />
                <span>03456228250</span>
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
              href="/privacy-policy"
              className="inline-flex items-center gap-2 text-sm font-semibold text-fg hover:text-muted transition-colors"
            >
              <span>Read Privacy Policy</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}

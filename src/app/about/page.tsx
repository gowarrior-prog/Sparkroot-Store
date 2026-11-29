import React from "react";
import Link from "next/link";
import { ArrowRight, LayoutGrid, RotateCcw, Tag } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Logo } from "@/components/Logo";

const PILLARS = [
  {
    title: "Wide choice",
    body: "From watches to toys, every category is picked for quality and value.",
    icon: LayoutGrid,
  },
  {
    title: "Clear prices",
    body: "Honest prices on every product, with deals through the season.",
    icon: Tag,
  },
  {
    title: "Easy returns",
    body: "Not right? Return it within 7 days and we will make it right.",
    icon: RotateCcw,
  },
];

const FACTS = [
  { label: "Founded", value: "2026" },
  { label: "Based in", value: "Lahore, Pakistan" },
  { label: "We deliver to", value: "Nationwide (COD)" },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-fg">
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-[1200px] px-6 pt-14 pb-10 flex flex-wrap items-center gap-12 lg:gap-14">
          <div className="flex-1 basis-[420px] min-w-0 flex flex-col gap-6 animate-fade-up">
            <span className="text-[13px] font-semibold tracking-[0.28em] uppercase text-muted">
              About us
            </span>
            <h1 className="font-heading text-4xl sm:text-5xl lg:text-[68px] font-bold tracking-tight leading-[1.04] text-fg">
              Everything you need, in one place.
            </h1>
            <p className="max-w-[480px] text-[17px] sm:text-lg leading-relaxed text-muted">
              SparkRoot is an online store for everyday things: watches, women
              and men wear, mobile accessories, kitchen, jewellery, toys and
              more. We send them straight to your door.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2.5 h-[54px] px-7 rounded-full bg-accent text-accent-fg text-base font-semibold hover:opacity-90 active:scale-[0.98] transition-all"
              >
                <span>Shop now</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center h-[54px] px-7 rounded-full border-[1.5px] border-fg text-base font-semibold text-fg hover:bg-tile active:scale-[0.98] transition-all"
              >
                Contact us
              </Link>
            </div>
          </div>

          <div className="flex-1 basis-[380px] min-w-0 animate-fade-up">
            <div className="max-w-[520px] mx-auto aspect-[5/4] rounded-[36px] bg-card border border-line shadow-[0_30px_80px_rgba(0,0,0,0.12)] dark:shadow-[0_30px_80px_rgba(0,0,0,0.45)] flex items-center justify-center p-8">
              <Logo size="lg" stacked animate />
            </div>
          </div>
        </section>

        {/* What we stand for */}
        <section className="mx-auto max-w-[1200px] px-6 py-10 space-y-7">
          <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-fg">
            What we stand for
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="flex flex-col gap-3.5 p-7 rounded-[28px] bg-card border border-line transition-transform duration-200 hover:-translate-y-1"
                >
                  <span className="w-13 h-13 rounded-full bg-tile grid place-items-center text-fg">
                    <Icon className="h-6 w-6" />
                  </span>
                  <h3 className="font-heading text-[22px] font-bold text-fg">
                    {pillar.title}
                  </h3>
                  <p className="text-[15px] leading-relaxed text-muted">
                    {pillar.body}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Our story */}
        <section className="mx-auto max-w-[1200px] px-6 py-12 flex flex-wrap gap-10 lg:gap-16 items-start">
          <div className="flex-1 basis-[320px] min-w-0 space-y-4">
            <span className="block text-[13px] font-semibold tracking-[0.28em] uppercase text-muted">
              Our story
            </span>
            <h2 className="font-heading text-3xl sm:text-[42px] font-bold tracking-tight leading-[1.1] text-fg">
              Built around what you need
            </h2>
          </div>

          <div className="flex-[2_1_420px] min-w-0 space-y-6">
            <p className="text-[17px] leading-[1.75] text-muted">
              SparkRoot started with a simple idea: shopping for daily
              essentials shouldn&apos;t mean jumping across ten different
              stores. From dependable wristwatches and mobile gear to kitchen
              tools, fashion, jewellery, and toys, we curate practical items
              with transparent PKR pricing and nationwide Cash on Delivery.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {FACTS.map((fact) => (
                <div
                  key={fact.label}
                  className="flex flex-col gap-1.5 p-5 rounded-[22px] bg-tile"
                >
                  <span className="text-xs font-semibold tracking-[0.14em] uppercase text-muted">
                    {fact.label}
                  </span>
                  <span className="font-heading text-[20px] font-bold text-fg">
                    {fact.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Get in touch CTA */}
        <section className="mx-auto max-w-[1200px] px-6 pt-6 pb-20">
          <div className="rounded-[36px] bg-fg text-bg p-9 sm:p-14 flex flex-wrap items-center justify-between gap-8">
            <div className="space-y-3 max-w-[520px]">
              <span className="block text-[13px] font-semibold tracking-[0.28em] uppercase opacity-75">
                Get in touch
              </span>
              <h2 className="font-heading text-3xl sm:text-[42px] font-bold tracking-tight leading-[1.1]">
                Questions? We are here to help
              </h2>
              <p className="text-base opacity-85">
                +92 300 0000000 · Mon–Sat, 10am to 8pm
              </p>
            </div>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2.5 h-14 px-8 rounded-full bg-bg text-fg text-base font-semibold hover:opacity-90 active:scale-[0.98] transition-all"
            >
              <span>Contact us</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

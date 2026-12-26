"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Mail,
  MessageSquare,
  Plus,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { NotificationsButton } from "@/components/NotificationsButton";
import { PageHeader } from "@/components/PageHeader";
import { useZodForm } from "@/hooks/useZodForm";
import { contactSchema, type ContactInput } from "@/lib/schemas";
import { useAdminStore } from "@/store/adminStore";
import { startGuestAlerts } from "@/store/alertsStore";
import { useToastStore } from "@/store/toastStore";
import { cn } from "@/lib/utils";
import type { ContactMessage } from "@/types/store";
import {
  fetchMyMessages,
  type UserMessageItem,
} from "@/components/MessagesClient";

const CHANNELS = [
  {
    title: "Support Inbox",
    value: "Message us online",
    note: "Replies appear in your Messages page",
    icon: MessageSquare,
  },
  {
    title: "Email",
    value: "sparkrootofficial@gmail.com",
    note: "We reply within a day",
    icon: Mail,
  },
];

const FAQS = [
  {
    title: "How long does delivery take?",
    body: "Orders usually arrive in 7 days.",
  },
  {
    title: "Can I pay on delivery?",
    body: "Yes. You can pay cash to the courier when your order arrives anywhere in Pakistan.",
  },
  {
    title: "Can I return something?",
    body: "You can return an item within 7 days if it is unused and in its original packing. See the Returns page for steps.",
  },
  {
    title: "Can I ask about a product first?",
    body: "Yes. Message us on WhatsApp or use this form and we will share more details of any product.",
  },
];

export function ContactClient() {
  const [sent, setSent] = useState(false);
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [myMessages, setMyMessages] = useState<UserMessageItem[]>([]);

  const addMessage = useAdminStore((s) => s.addMessage);
  const showToast = useToastStore((s) => s.showToast);

  useEffect(() => {
    let cancelled = false;
    void fetchMyMessages().then((next) => {
      if (!cancelled && next) setMyMessages(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const form = useZodForm<ContactInput>({
    schema: contactSchema,
    initialValues: {
      name: "",
      email: "",
      subject: "Product question",
      message: "",
    },
  });

  const handleSubmit = form.handleSubmit(async (data) => {
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Request failed");
      const json = (await res.json()) as { message: ContactMessage };
      addMessage(json.message);
    } catch {
      showToast("Message not sent. Please try again.", "danger");
      return;
    }

    setSent(true);
    startGuestAlerts();
    showToast("Message sent to SparkRoot");
    form.reset();
    const next = await fetchMyMessages();
    if (next) setMyMessages(next);
  });

  const inputClass = (hasError?: boolean) =>
    cn(
      "w-full h-[52px] rounded-[14px] border-[1.5px] bg-card px-4 text-[15px] text-fg placeholder:text-muted transition-colors focus:outline-none focus:border-fg",
      hasError ? "border-danger" : "border-line hover:border-muted"
    );

  return (
    <div className="min-h-screen flex flex-col bg-bg text-fg">
      <Navbar />

      <main className="flex-1">
        <PageHeader
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: "Contact" },
          ]}
          title="We are happy to help"
          subtitle="Questions about a product, an order or a return? Message us and we will reply as soon as we can."
        />

        {/* 4 Contact Channels */}
        <section className="mx-auto max-w-[1200px] px-6 py-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CHANNELS.map((ch) => {
              const Icon = ch.icon;
              return (
                <div
                  key={ch.title}
                  className="flex flex-col gap-3 p-6 rounded-[26px] bg-card border border-line transition-transform duration-200 hover:-translate-y-1"
                >
                  <span className="w-12 h-12 rounded-full bg-tile grid place-items-center text-fg">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-semibold tracking-[0.14em] uppercase text-muted">
                    {ch.title}
                  </span>
                  <span className="text-base font-medium text-fg break-words">
                    {ch.value}
                  </span>
                  <span className="text-sm text-muted">{ch.note}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Contact Form + Quick Answers */}
        <section className="mx-auto max-w-[1200px] px-6 py-10 pb-20 flex flex-wrap gap-12 items-start">
          <div className="flex-[3_1_460px] min-w-0 flex flex-col gap-6">
            <h2 className="font-heading text-3xl font-bold text-fg">
              Send us a message
            </h2>

            {sent ? (
              <div
                role="status"
                className="flex flex-col items-start gap-4 p-9 rounded-[28px] bg-tile animate-fade-up"
              >
                <span className="w-14 h-14 rounded-full bg-accent text-accent-fg grid place-items-center">
                  <Check className="h-6 w-6" strokeWidth={3} />
                </span>
                <h3 className="font-heading text-2xl font-bold text-fg">
                  Thank you, we got your message
                </h3>
                <p className="text-base leading-relaxed text-muted">
                  We will reply to you soon. For anything urgent, send us a
                  WhatsApp message. Our reply shows on the bell above and in
                  Messages, in this browser. No account needed.
                </p>
                <NotificationsButton
                  promptOnly
                  className="inline-flex items-center gap-2 h-12 px-6 rounded-full bg-yellow text-[#0B0B0C] text-[15px] font-semibold"
                />
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="h-12 px-6 rounded-full border-[1.5px] border-fg text-[15px] font-semibold text-fg hover:bg-card transition-colors cursor-pointer"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="flex flex-col gap-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2">
                    <label htmlFor="cname" className="text-sm font-semibold">
                      Full name
                    </label>
                    <input
                      id="cname"
                      name="name"
                      type="text"
                      value={form.values.name}
                      onChange={form.onChange}
                      onBlur={form.onBlur}
                      placeholder="Your name"
                      className={inputClass(Boolean(form.errors.name))}
                    />
                    {form.errors.name && (
                      <span className="text-xs text-danger">
                        {form.errors.name}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <label htmlFor="cemail" className="text-sm font-semibold">
                      Email
                    </label>
                    <input
                      id="cemail"
                      name="email"
                      type="email"
                      value={form.values.email}
                      onChange={form.onChange}
                      onBlur={form.onBlur}
                      placeholder="name@example.com"
                      className={inputClass(Boolean(form.errors.email))}
                    />
                    {form.errors.email && (
                      <span className="text-xs text-danger">
                        {form.errors.email}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="csubject" className="text-sm font-semibold">
                    What is it about?
                  </label>
                  <select
                    id="csubject"
                    name="subject"
                    value={form.values.subject}
                    onChange={form.onChange}
                    onBlur={form.onBlur}
                    className={inputClass(Boolean(form.errors.subject))}
                  >
                    <option value="Product question">Product question</option>
                    <option value="My order">My order</option>
                    <option value="A return or refund">A return or refund</option>
                    <option value="Something else">Something else</option>
                  </select>
                  {form.errors.subject && (
                    <span className="text-xs text-danger">
                      {form.errors.subject}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="cmsg" className="text-sm font-semibold">
                    Message
                  </label>
                  <textarea
                    id="cmsg"
                    name="message"
                    value={form.values.message}
                    onChange={form.onChange}
                    onBlur={form.onBlur}
                    placeholder="Tell us how we can help"
                    className={cn(
                      "w-full min-h-[150px] rounded-[14px] border-[1.5px] bg-card p-4 text-[15px] text-fg placeholder:text-muted leading-relaxed resize-y transition-colors focus:outline-none focus:border-fg",
                      form.errors.message
                        ? "border-danger"
                        : "border-line hover:border-muted"
                    )}
                  />
                  {form.errors.message && (
                    <span className="text-xs text-danger">
                      {form.errors.message}
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  className="self-start inline-flex items-center gap-2.5 h-14 px-8 rounded-full bg-accent text-accent-fg text-base font-semibold hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <span>Send message</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            {myMessages.length > 0 && (
              <div className="mt-4 rounded-[24px] border border-line bg-card p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-heading text-lg font-bold text-fg">
                    Your messages & replies
                  </h3>
                  <Link
                    href="/messages"
                    className="text-xs font-semibold text-fg underline underline-offset-4 hover:text-muted"
                  >
                    View all
                  </Link>
                </div>
                <div className="space-y-3">
                  {myMessages.slice(0, 3).map((m) => (
                    <div
                      key={m.id}
                      className="rounded-2xl border border-line bg-bg p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-fg">
                          {m.fromAdmin ? "From SparkRoot Admin · " : ""}
                          {m.subject}
                        </span>
                        <span className="text-[11px] text-muted">
                          {m.replyText ? "Replied" : m.status}
                        </span>
                      </div>
                      <p className="text-sm text-muted">{m.message}</p>
                      {m.replyText && (
                        <div className="rounded-xl bg-tile p-3 text-sm text-fg">
                          <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted mb-1">
                            Admin reply
                          </span>
                          {m.replyText}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quick Answers */}
          <div className="flex-[2_1_340px] min-w-0 flex flex-col gap-2">
            <h2 className="font-heading text-3xl font-bold text-fg mb-3">
              Quick answers
            </h2>
            <div className="border-t border-line">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.title} className="border-b border-line">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="w-full min-h-[60px] flex items-center justify-between gap-4 text-left text-base font-semibold text-fg cursor-pointer"
                    >
                      <span>{item.title}</span>
                      <Plus
                        className={cn(
                          "h-5 w-5 shrink-0 transition-transform duration-200",
                          isOpen && "rotate-45"
                        )}
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-5 text-[15px] leading-relaxed text-muted animate-fade-up">
                        {item.body}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

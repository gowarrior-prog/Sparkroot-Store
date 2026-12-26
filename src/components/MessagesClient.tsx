"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Mail, MessageSquare, RefreshCw } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PageHeader } from "@/components/PageHeader";
import { useAlertsStore } from "@/store/alertsStore";
import { useAuthStore } from "@/store/authStore";

export interface UserMessageItem {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  fromAdmin?: boolean;
  replyText?: string;
  repliedAt?: string;
  createdAt: string;
  status: "Unread" | "Replied";
}

/** Returns null when the request fails, so callers can tell it from "no messages". */
export async function fetchMyMessages(): Promise<UserMessageItem[] | null> {
  try {
    const res = await fetch("/api/messages/my", { cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as { messages?: UserMessageItem[] };
    return Array.isArray(json.messages) ? json.messages : [];
  } catch {
    return null;
  }
}

export function MessagesClient() {
  const [messages, setMessages] = useState<UserMessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  // Reload when a new message arrives while this page is open
  const newestMessage = useAlertsStore(
    (s) => s.alerts.find((a) => a.kind === "message")?.at
  );

  const loadMessages = async () => {
    setLoading(true);
    setMessages((await fetchMyMessages()) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    let cancelled = false;
    void fetchMyMessages().then((next) => {
      if (cancelled) return;
      setMessages(next ?? []);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [user?.id, newestMessage]);

  return (
    <div className="min-h-screen flex flex-col bg-bg text-fg">
      <Navbar />

      <main className="flex-1 pb-20">
        <PageHeader
          breadcrumbs={[
            { label: "Home", href: "/" },
            { label: "Messages" },
          ]}
          title="Your messages"
          subtitle={
            isAuthenticated
              ? "View messages from SparkRoot and replies to your inquiries."
              : "Guest mode — replies are shown privately only for messages sent from this browser."
          }
        />

        <section className="mx-auto max-w-[920px] px-6 pt-5 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-xs font-semibold text-muted">
              <Mail className="h-3.5 w-3.5 text-fg" />
              <span>
                {isAuthenticated && user
                  ? `Signed in as ${user.name}`
                  : "Guest session (private to this browser)"}
              </span>
            </span>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => void loadMessages()}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-full border border-line bg-card text-xs font-semibold text-fg hover:bg-tile transition-colors cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Refresh</span>
              </button>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-accent text-accent-fg text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                <span>New message</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              <div className="h-28 rounded-3xl bg-tile animate-pulse" />
              <div className="h-28 rounded-3xl bg-tile animate-pulse" />
            </div>
          ) : messages.length === 0 ? (
            <div className="rounded-[28px] border border-line bg-card p-10 text-center space-y-4">
              <div className="mx-auto h-12 w-12 rounded-full bg-tile grid place-items-center text-fg">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h2 className="font-heading text-xl font-bold text-fg">
                  No messages yet
                </h2>
                <p className="text-sm text-muted max-w-md mx-auto">
                  Send us a message on the Contact page and any replies from
                  SparkRoot will appear right here.
                </p>
              </div>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-accent text-accent-fg text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                <span>Go to Contact</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((m) => (
                <article
                  key={m.id}
                  className="rounded-[24px] border border-line bg-card p-6 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {m.fromAdmin ? (
                        <span className="inline-flex items-center gap-2.5 text-sm font-bold text-fg">
                          <Image
                            src="/icons/icon-192.png"
                            alt=""
                            width={40}
                            height={40}
                            unoptimized
                            className="h-10 w-10 shrink-0 rounded-full border border-line bg-white"
                          />
                          SparkRoot
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-tile px-3 py-1 text-[11px] font-semibold text-fg">
                          Your inquiry
                        </span>
                      )}
                      <h2 className="font-heading text-base sm:text-lg font-bold text-fg">
                        {m.subject}
                      </h2>
                    </div>

                    <span className="text-xs text-muted">
                      {new Date(m.createdAt).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>

                  <p className="text-[15px] leading-relaxed text-fg whitespace-pre-wrap">
                    {m.message}
                  </p>

                  {m.replyText ? (
                    <div className="rounded-2xl border border-line bg-tile p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-fg">
                        <span className="inline-flex items-center gap-2">
                          <Image
                            src="/icons/icon-192.png"
                            alt=""
                            width={28}
                            height={28}
                            unoptimized
                            className="h-7 w-7 shrink-0 rounded-full border border-line bg-white"
                          />
                          Reply from SparkRoot
                        </span>
                        {m.repliedAt && (
                          <span className="text-muted font-normal">
                            {new Date(m.repliedAt).toLocaleDateString("en-GB", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        )}
                      </div>
                      <p className="text-sm leading-relaxed text-muted whitespace-pre-wrap">
                        {m.replyText}
                      </p>
                    </div>
                  ) : !m.fromAdmin ? (
                    <p className="text-xs font-medium text-muted">
                      Status: Waiting for SparkRoot reply
                    </p>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}

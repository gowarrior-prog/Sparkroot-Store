"use client";

import React, { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PageHeader } from "@/components/PageHeader";
import { useZodForm } from "@/hooks/useZodForm";
import { returnRequestSchema, type ReturnRequestInput } from "@/lib/schemas";
import { useAdminStore } from "@/store/adminStore";
import { useToastStore } from "@/store/toastStore";
import { cn } from "@/lib/utils";
import type { ReturnRequest } from "@/types/store";

const STEPS = [
  {
    n: "1",
    title: "Request",
    body: "Fill in the form below within 7 days of delivery.",
  },
  {
    n: "2",
    title: "Pack it",
    body: "Keep the item unused and in its original packing.",
  },
  {
    n: "3",
    title: "We collect",
    body: "Our courier picks it up from your address.",
  },
  {
    n: "4",
    title: "Refund",
    body: "Money returns to you after we check the item.",
  },
];

const OK_LIST = [
  "Unused items in original packing",
  "Items that arrived damaged or faulty",
  "Wrong item or wrong colour sent",
];

const NO_LIST = [
  "Opened or used items (unless faulty)",
  "Items without original packing",
  "Requests made after 7 days",
];

const FAQS = [
  {
    title: "Who pays for return delivery?",
    body: "If the item is damaged or wrong, we pay. For change of mind, the return courier fee is deducted from your refund.",
  },
  {
    title: "How long does the refund take?",
    body: "Usually 5 to 7 days after the item reaches us. Cash orders are refunded to your bank or mobile wallet.",
  },
  {
    title: "Can I exchange instead?",
    body: "Yes. Mention it in the details and we will send a replacement when stock allows.",
  },
];

export function ReturnsClient() {
  const [sent, setSent] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const addReturn = useAdminStore((s) => s.addReturn);
  const showToast = useToastStore((s) => s.showToast);

  const form = useZodForm<ReturnRequestInput>({
    schema: returnRequestSchema,
    initialValues: {
      orderId: "",
      email: "",
      reason: "Damaged item",
      details: "",
    },
  });

  const handleSubmit = form.handleSubmit(async (data) => {
    try {
      const res = await fetch("/api/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Request failed");
      const json = (await res.json()) as { returnRequest: ReturnRequest };
      addReturn(json.returnRequest);
    } catch {
      showToast("Return request not sent. Please try again.", "danger");
      return;
    }

    setSent(true);
    showToast("Return request submitted");
    form.reset();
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
            { label: "Returns" },
          ]}
          title="Easy returns, 7 days"
          subtitle="Changed your mind or something is not right? Here is how to send it back."
        />

        {/* 4 Steps */}
        <section className="mx-auto max-w-[1200px] px-6 py-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {STEPS.map((st) => (
              <div
                key={st.n}
                className="flex flex-col gap-3 p-6 rounded-[26px] bg-card border border-line transition-transform duration-200 hover:-translate-y-1"
              >
                <span className="font-heading text-4xl font-bold text-yellow leading-none">
                  {st.n}
                </span>
                <span className="text-[17px] font-semibold text-fg">
                  {st.title}
                </span>
                <span className="text-[15px] leading-relaxed text-muted">
                  {st.body}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Can / Cannot be returned */}
        <section className="mx-auto max-w-[1200px] px-6 py-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="p-7 rounded-[26px] bg-tile space-y-3.5">
            <h2 className="font-heading text-2xl font-bold text-fg">
              Can be returned
            </h2>
            {OK_LIST.map((item) => (
              <div key={item} className="flex items-start gap-2.5 text-[15px]">
                <Check className="h-5 w-5 shrink-0 text-fg mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>

          <div className="p-7 rounded-[26px] bg-tile space-y-3.5">
            <h2 className="font-heading text-2xl font-bold text-fg">
              Cannot be returned
            </h2>
            {NO_LIST.map((item) => (
              <div
                key={item}
                className="flex items-start gap-2.5 text-[15px] text-muted"
              >
                <X className="h-5 w-5 shrink-0 text-muted mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Return Form + FAQ */}
        <section className="mx-auto max-w-[1200px] px-6 py-10 pb-20 flex flex-wrap gap-12 items-start">
          <div className="flex-[3_1_460px] min-w-0 flex flex-col gap-6">
            <h2 className="font-heading text-3xl font-bold text-fg">
              Start a return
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
                  Return request received
                </h3>
                <p className="text-base leading-relaxed text-muted">
                  We will contact you to arrange pickup. Refunds are made within
                  5 to 7 days after we receive the item.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="h-12 px-6 rounded-full border-[1.5px] border-fg text-[15px] font-semibold text-fg hover:bg-card transition-colors cursor-pointer"
                >
                  Start another return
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
                    <label htmlFor="rord" className="text-sm font-semibold">
                      Order number
                    </label>
                    <input
                      id="rord"
                      name="orderId"
                      type="text"
                      value={form.values.orderId}
                      onChange={form.onChange}
                      onBlur={form.onBlur}
                      placeholder="SR-1042"
                      className={inputClass(Boolean(form.errors.orderId))}
                    />
                    {form.errors.orderId && (
                      <span className="text-xs text-danger">
                        {form.errors.orderId}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <label htmlFor="remail" className="text-sm font-semibold">
                      Email
                    </label>
                    <input
                      id="remail"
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
                  <label htmlFor="rwhy" className="text-sm font-semibold">
                    Reason
                  </label>
                  <select
                    id="rwhy"
                    name="reason"
                    value={form.values.reason}
                    onChange={form.onChange}
                    onBlur={form.onBlur}
                    className={inputClass(Boolean(form.errors.reason))}
                  >
                    <option value="Damaged item">Damaged item</option>
                    <option value="Wrong item received">
                      Wrong item received
                    </option>
                    <option value="Size or fit issue">Size or fit issue</option>
                    <option value="Changed my mind">Changed my mind</option>
                    <option value="Other">Other</option>
                  </select>
                  {form.errors.reason && (
                    <span className="text-xs text-danger">
                      {form.errors.reason}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="rdetails" className="text-sm font-semibold">
                    Details
                  </label>
                  <textarea
                    id="rdetails"
                    name="details"
                    value={form.values.details}
                    onChange={form.onChange}
                    onBlur={form.onBlur}
                    placeholder="Tell us more about the item and issue"
                    className={cn(
                      "w-full min-h-[150px] rounded-[14px] border-[1.5px] bg-card p-4 text-[15px] text-fg placeholder:text-muted leading-relaxed resize-y transition-colors focus:outline-none focus:border-fg",
                      form.errors.details
                        ? "border-danger"
                        : "border-line hover:border-muted"
                    )}
                  />
                  {form.errors.details && (
                    <span className="text-xs text-danger">
                      {form.errors.details}
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  className="self-start h-14 px-8 rounded-full bg-accent text-accent-fg text-base font-semibold hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
                >
                  Submit return request
                </button>
              </form>
            )}
          </div>

          {/* Good to know */}
          <div className="flex-[2_1_340px] min-w-0 flex flex-col gap-2">
            <h2 className="font-heading text-3xl font-bold text-fg mb-3">
              Good to know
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

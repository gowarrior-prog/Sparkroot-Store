"use client";

import React from "react";

const MARQUEE_ITEMS = [
  "Everything you need in one place.",
  "Cash on delivery",
  "7-day easy returns",
  "New products every week",
];

export function AnnouncementMarquee() {
  const repeated = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  return (
    <div className="w-full overflow-hidden bg-[#0B0B0C] dark:bg-[#151517] text-[#F5F5F2] border-b border-white/10">
      <div className="flex w-max animate-marquee py-2 text-xs font-medium tracking-wide">
        {repeated.map((text, idx) => (
          <span key={idx} className="inline-flex items-center gap-4 px-4 whitespace-nowrap">
            <span>{text}</span>
            <span
              className="h-1.5 w-1.5 rounded-full bg-yellow shrink-0"
              aria-hidden="true"
            />
          </span>
        ))}
      </div>
    </div>
  );
}

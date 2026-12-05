"use client";

import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export type LogoSize = "sm" | "lg" | "xl";

interface LogoProps {
  size?: LogoSize;
  showWordmark?: boolean;
  subtitle?: string;
  animate?: boolean;
  stacked?: boolean;
  className?: string;
}

const MARK_SIZES: Record<LogoSize, number> = {
  sm: 44,
  lg: 152,
  xl: 84,
};

export function Logo({
  size = "sm",
  showWordmark = true,
  subtitle,
  animate = false,
  stacked = false,
  className,
}: LogoProps) {
  const dim = MARK_SIZES[size];

  return (
    <span
      className={cn(
        "inline-flex items-center text-fg select-none",
        stacked ? "flex-col gap-4 text-center" : "gap-2.5",
        className
      )}
    >
      <span
        className={cn(
          "relative inline-flex items-center justify-center rounded-full border border-neutral-300 shrink-0 overflow-hidden bg-white",
          animate && "animate-float-subtle"
        )}
        style={{ width: dim, height: dim }}
      >
        <Image
          src="/spark.jpeg"
          alt="SparkRoot Logo"
          fill
          priority
          unoptimized
          sizes={`${dim}px`}
          className="object-cover"
        />
      </span>

      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              "font-heading font-bold tracking-[-0.03em] text-fg",
              size === "lg"
                ? "text-3xl sm:text-4xl"
                : size === "xl"
                  ? "text-2xl"
                  : "text-base sm:text-lg"
            )}
          >
            SparkRoot
          </span>
          {subtitle && (
            <span
              className={cn(
                "font-sans uppercase tracking-[0.2em] text-muted",
                size === "lg" ? "mt-1.5 text-[11px]" : "mt-0.5 text-[9px]"
              )}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}

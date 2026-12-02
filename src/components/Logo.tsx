"use client";

import React from "react";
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
  sm: 46,
  lg: 152,
  xl: 96,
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
  const maskStyle: React.CSSProperties = {
    maskImage: "url(/assets/logo-mark.png)",
    WebkitMaskImage: "url(/assets/logo-mark.png)",
    maskSize: "contain",
    WebkitMaskSize: "contain",
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
    maskPosition: "center",
    WebkitMaskPosition: "center",
    backgroundColor: "currentColor",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center text-fg select-none",
        stacked ? "flex-col gap-4 text-center" : "gap-2.5",
        className
      )}
    >
      {/* Circle + Border around the mark */}
      <span
        className="relative inline-flex items-center justify-center rounded-full border border-neutral-300 shrink-0 overflow-hidden"
        style={{ width: dim, height: dim }}
        aria-hidden="true"
      >
        <span className="relative w-[70%] h-[70%]">
          <span
            className={cn(
              "absolute inset-0",
              animate && "animate-mark-top"
            )}
            style={{
              ...maskStyle,
              clipPath: "polygon(0 0, 100% 0, 100% 50.4%, 0 50.4%)",
            }}
          />
          <span
            className={cn(
              "absolute inset-0",
              animate && "animate-mark-bottom"
            )}
            style={{
              ...maskStyle,
              clipPath: "polygon(0 49.6%, 100% 49.6%, 100% 100%, 0 100%)",
            }}
          />
        </span>
      </span>

      {showWordmark && (
        <span
          className={cn(
            "flex flex-col leading-none",
            animate && "animate-wordmark-up"
          )}
        >
          <span
            className={cn(
              "font-wordmark font-bold tracking-tight text-fg",
              size === "sm" && "text-[17px]",
              size === "lg" && "text-[32px] sm:text-[38px]",
              size === "xl" && "text-2xl"
            )}
          >
            SparkRoot
          </span>
          {subtitle && (
            <span className="mt-0.5 text-[9px] font-medium tracking-[0.16em] uppercase text-muted">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
import React from "react";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  rightText?: string;
  rightAction?: React.ReactNode;
  className?: string;
}

export function SectionHeading({
  title,
  subtitle,
  rightText,
  rightAction,
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn("flex items-end justify-between gap-4", className)}>
      <div>
        <h2 className="font-heading text-2xl sm:text-[26px] font-bold tracking-tight text-fg">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
        )}
      </div>
      {rightAction ? (
        rightAction
      ) : rightText ? (
        <span className="text-xs sm:text-sm font-medium text-muted shrink-0">
          {rightText}
        </span>
      ) : null}
    </div>
  );
}

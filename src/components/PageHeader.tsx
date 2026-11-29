import React from "react";
import Link from "next/link";
import { sanitizeSafeUrl } from "@/lib/security/url";
import { cn } from "@/lib/utils";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface PageHeaderProps {
  breadcrumbs: BreadcrumbItem[];
  title: string;
  subtitle?: string;
  rightText?: string;
  className?: string;
}

export function PageHeader({
  breadcrumbs,
  title,
  subtitle,
  rightText,
  className,
}: PageHeaderProps) {
  return (
    <section
      className={cn(
        "mx-auto max-w-[1200px] px-6 pt-12 pb-3 space-y-5",
        className
      )}
    >
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-sm text-muted"
      >
        {breadcrumbs.map((crumb, idx) => {
          const isLast = idx === breadcrumbs.length - 1;
          return (
            <React.Fragment key={`${crumb.label}-${idx}`}>
              {idx > 0 && <span aria-hidden="true">/</span>}
              {crumb.href && !isLast ? (
                <Link
                  href={sanitizeSafeUrl(crumb.href)}
                  className="hover:underline"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className={isLast ? "text-fg" : undefined}>
                  {crumb.label}
                </span>
              )}
            </React.Fragment>
          );
        })}
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-6">
        <h1 className="font-heading text-4xl sm:text-5xl lg:text-[64px] font-bold tracking-tight leading-none text-fg animate-fade-up">
          {title}
        </h1>
        {subtitle && (
          <p className="max-w-[380px] text-[15px] sm:text-base leading-relaxed text-muted animate-fade-up">
            {subtitle}
          </p>
        )}
        {rightText && (
          <span className="text-[15px] text-muted">{rightText}</span>
        )}
      </div>
    </section>
  );
}

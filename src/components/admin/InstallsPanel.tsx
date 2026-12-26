"use client";

import React, { useEffect, useState } from "react";
import type { AppInstallReport } from "@/types/store";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export function InstallsPanel() {
  const [report, setReport] = useState<AppInstallReport | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/installs", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Request failed");
        return res.json() as Promise<AppInstallReport>;
      })
      .then((json) => !cancelled && setReport(json))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  if (failed) {
    return (
      <p className="text-sm text-danger">
        Could not load installs. Reload the page to try again.
      </p>
    );
  }
  if (!report) return <div className="h-40 rounded-[24px] bg-tile animate-pulse" />;

  const countOf = (name: string) =>
    report.platforms.find((p) => p.name === name)?.count ?? 0;
  const stats = [
    { label: "Total installs", value: report.total },
    { label: "Android", value: countOf("Android") },
    { label: "iPhone", value: countOf("iPhone") },
    { label: "Computer", value: countOf("Computer") },
    { label: "Opened in 7 days", value: report.activeThisWeek },
  ];

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="p-5 rounded-[24px] bg-card border border-line space-y-1"
          >
            <span className="text-xs font-semibold text-muted">{s.label}</span>
            <p className="font-heading text-3xl font-bold tabular-nums">
              {s.value}
            </p>
          </div>
        ))}
      </div>

      {report.installs.length === 0 ? (
        <p className="p-8 rounded-[24px] bg-card border border-line text-sm text-muted">
          No installs recorded yet. A device appears here the first time the
          installed app is opened.
        </p>
      ) : (
        <ul className="rounded-[24px] bg-card border border-line divide-y divide-line">
          {report.installs.map((i) => (
            <li
              key={i.id}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold">
                  {i.name ?? "Unknown visitor"}
                </p>
                <p className="text-xs text-muted break-words">
                  {i.contact ?? "Has not signed in or ordered yet"}
                </p>
              </div>
              <p className="text-xs text-muted">
                <span className="font-semibold text-fg">{i.platform}</span>
                {" · "}Installed {formatDate(i.installedAt)}
                {" · "}Last opened {formatDate(i.lastOpenAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted">
        Phones do not tell websites when an app is removed. “Last opened” shows
        who still uses it.
      </p>
    </div>
  );
}

"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Download, X } from "lucide-react";
import {
  isIos,
  isRunningAsApp,
  promptInstall,
  subscribeInstallState,
} from "@/lib/installPrompt";
import { cn } from "@/lib/utils";

interface InstallAppButtonProps {
  className?: string;
  iconOnly?: boolean;
}

/** Hidden inside the installed app, where there is nothing left to install. */
export function InstallAppButton({
  className,
  iconOnly = false,
}: InstallAppButtonProps) {
  const [helpOpen, setHelpOpen] = useState(false);
  const installed = useSyncExternalStore(
    subscribeInstallState,
    isRunningAsApp,
    () => false
  );

  if (installed) return null;

  return (
    <>
      <button
        type="button"
        onClick={async () => {
          if (!(await promptInstall())) setHelpOpen(true);
        }}
        aria-label={iconOnly ? "Download app" : undefined}
        title={iconOnly ? "Download app" : undefined}
        className={cn("cursor-pointer", className)}
      >
        <Download className={iconOnly ? "h-[18px] w-[18px]" : "h-4 w-4"} />
        {!iconOnly && <span>Download app</span>}
      </button>
      {helpOpen && <InstallHelp onClose={() => setHelpOpen(false)} />}
    </>
  );
}

export function InstallHelp({
  onClose,
  forNotifications = false,
}: {
  onClose: () => void;
  forNotifications?: boolean;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const steps = isIos()
    ? [
        "Open this page in Safari.",
        "Tap the Share button.",
        "Choose “Add to Home Screen”, then tap Add.",
        ...(forNotifications
          ? [
              "Open SparkRoot from your Home Screen and sign in.",
              "Tap the bell, then “Get notifications”, then Allow.",
            ]
          : []),
      ]
    : [
        "Open this page in Chrome or Edge.",
        "Open the browser menu (⋮ or ⋯).",
        "Choose “Install app” or “Add to Home screen”.",
      ];

  // Portal: the navbar's backdrop blur would otherwise trap this fixed overlay
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-help-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-[24px] border border-line bg-card p-6 text-fg shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="install-help-title" className="text-lg font-bold">
            {forNotifications
              ? "Get notifications on iPhone"
              : "Download the SparkRoot app"}
          </h2>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="Close"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full hover:bg-tile cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-muted">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        {forNotifications && (
          <p className="mt-4 text-xs text-muted">Needs iOS 16.4 or newer.</p>
        )}
      </div>
    </div>,
    document.body
  );
}

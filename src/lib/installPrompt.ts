interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

declare global {
  interface Window {
    __sparkInstallEvent?: BeforeInstallPromptEvent | null;
  }
}

const CHANGE_EVENT = "sparkroot:install-change";

/**
 * Runs inline in <head>. Chrome can fire `beforeinstallprompt` before React
 * hydrates, so the event is stored until a button needs it.
 */
export const CAPTURE_INSTALL_PROMPT_SCRIPT = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__sparkInstallEvent=e;dispatchEvent(new Event("${CHANGE_EVENT}"))});addEventListener("appinstalled",function(){window.__sparkInstallEvent=null;dispatchEvent(new Event("${CHANGE_EVENT}"))});`;

export function subscribeInstallState(onChange: () => void) {
  const standalone = window.matchMedia("(display-mode: standalone)");
  window.addEventListener(CHANGE_EVENT, onChange);
  standalone.addEventListener("change", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    standalone.removeEventListener("change", onChange);
  };
}

export function isRunningAsApp(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS Safari
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** Returns false when this browser has no install dialog to show. */
export async function promptInstall(): Promise<boolean> {
  const event = window.__sparkInstallEvent;
  if (!event) return false;
  // A prompt event can only be used once
  window.__sparkInstallEvent = null;
  await event.prompt();
  return true;
}

export function isIos(): boolean {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    // iPadOS reports itself as a Mac
    (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1)
  );
}

// src/components/install-app.tsx
// NY FIL. "Installer FiskoMan"-knap til menuen.
// Android/Chrome/Edge: åbner browserens egen installations-boks med ét tryk.
// iPhone/iPad: viser en kort vejledning (Del → Føj til hjemmeskærm), da Apple ikke tillader en installations-knap.
// Knappen skjules, når FiskoMan allerede kører som installeret app, eller når browseren ikke kan installere.

"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Download, Share, SquarePlus, X } from "lucide-react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

// ---- Fælles tilstand: browseren sender kun install-hændelsen én gang, så den gemmes her ----
let deferredPrompt: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // Vi viser vores egen knap i stedet for browserens banner
    deferredPrompt = e as InstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installed = true;
    emit();
  });
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
const getSnapshot = () => (installed ? "installed" : deferredPrompt ? "ready" : "none");
const getServerSnapshot = () => "none";

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos() {
  const ua = navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

type Mode = "hidden" | "prompt" | "ios";

function useInstallMode(): Mode {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [env, setEnv] = useState<"unknown" | "standalone" | "ios" | "other">("unknown");

  useEffect(() => {
    setEnv(isStandalone() ? "standalone" : isIos() ? "ios" : "other");
  }, []);

  if (env === "unknown" || env === "standalone" || state === "installed") return "hidden";
  if (env === "ios") return "ios";
  return state === "ready" ? "prompt" : "hidden";
}

const STYLES = {
  mobile: "flex w-full items-center gap-3 rounded-lg px-3 py-3 text-base text-lure-400 hover:bg-deep-800",
  sidebar: "flex h-11 w-full items-center rounded-lg px-3 text-lure-400 hover:bg-deep-800",
} as const;

export default function InstallAppButton({ variant }: { variant: keyof typeof STYLES }) {
  const mode = useInstallMode();
  const [showGuide, setShowGuide] = useState(false);

  if (mode === "hidden") return null;

  async function handleClick() {
    if (mode === "ios") {
      setShowGuide(true);
      return;
    }
    if (!deferredPrompt) return;
    const prompt = deferredPrompt;
    await prompt.prompt();
    await prompt.userChoice.catch(() => null);
    deferredPrompt = null; // Kan kun bruges én gang
    emit();
  }

  return (
    <>
      <button type="button" onClick={handleClick} title="Installer FiskoMan" className={STYLES[variant]}>
        {variant === "mobile" ? (
          <>
            <Download className="h-5 w-5" aria-hidden />
            Installer FiskoMan
          </>
        ) : (
          <>
            <Download className="h-6 w-6 shrink-0 group-hover:hidden" aria-hidden />
            <span className="sr-only whitespace-nowrap text-sm font-medium group-hover:not-sr-only">Installer FiskoMan</span>
          </>
        )}
      </button>
      {showGuide && <IosGuide onClose={() => setShowGuide(false)} />}
    </>
  );
}

function IosGuide({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-deep-950/60 p-4 sm:items-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-guide-title"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 text-deep-950 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 id="ios-guide-title" className="text-lg font-bold">
            Læg FiskoMan på hjemmeskærmen
          </h2>
          <button type="button" onClick={onClose} aria-label="Luk" className="rounded-lg p-1 hover:bg-mist-100">
            <X className="h-5 w-5" />
          </button>
        </div>
        <ol className="space-y-3 text-sm">
          <li className="flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-deep-900 text-xs font-bold text-white">1</span>
            <span>
              Tryk på <Share className="mx-0.5 inline h-4 w-4 align-text-bottom" aria-label="Del" /> <b>Del</b> i Safari
            </span>
          </li>
          <li className="flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-deep-900 text-xs font-bold text-white">2</span>
            <span>
              Vælg <SquarePlus className="mx-0.5 inline h-4 w-4 align-text-bottom" aria-hidden /> <b>Føj til hjemmeskærm</b>
            </span>
          </li>
          <li className="flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-deep-900 text-xs font-bold text-white">3</span>
            <span>
              Tryk på <b>Tilføj</b>
            </span>
          </li>
        </ol>
        <p className="mt-4 text-xs text-deep-700">FiskoMan ligger derefter som en app på din telefon.</p>
        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-lg bg-lure-400 py-2.5 text-sm font-bold text-deep-950 hover:bg-lure-500"
        >
          Forstået
        </button>
      </div>
    </div>,
    document.body
  );
}

// src/components/sw-register.tsx
// NY FIL. Registrerer service workeren (/sw.js), så FiskoMan virker som app og viser offline-siden uden net.
// Kører kun i produktion, så den ikke driller under udvikling.

"use client";

import { useEffect } from "react";

export default function SwRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // Ikke kritisk – siden virker fint uden
      });
    };

    if (document.readyState === "complete") register();
    else {
      window.addEventListener("load", register, { once: true });
      return () => window.removeEventListener("load", register);
    }
  }, []);

  return null;
}

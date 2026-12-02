// src/app/offline/page.tsx
// NY FIL. Vises af app'en (service worker), når telefonen ikke har forbindelse.
// Siden er statisk og bruger inline-styles, så den ser rigtig ud, selv hvis CSS-filen ikke er gemt.

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ingen forbindelse",
  robots: { index: false, follow: false },
};

export const dynamic = "force-static";

export default function OfflinePage() {
  return (
    <main
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "1rem",
        padding: "2rem",
        textAlign: "center",
        background: "#0b2230",
        color: "#f4f7f6",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="FiskoMan" width={72} height={72} style={{ borderRadius: 16 }} />
      <h1 style={{ fontSize: "1.5rem", fontWeight: 700, margin: 0 }}>Ingen forbindelse</h1>
      <p style={{ maxWidth: 320, margin: 0, color: "#a9c6ac", lineHeight: 1.5 }}>
        Der er ikke dækning lige nu. Måske står du ved vandet? Prøv igen, når du har net.
      </p>
      {/* Almindeligt link (ikke next/link), så siden hentes helt forfra */}
      <a
        href="/feed"
        style={{
          marginTop: "0.5rem",
          padding: "0.75rem 1.5rem",
          borderRadius: 12,
          background: "#f2b84b",
          color: "#06141b",
          fontWeight: 700,
          textDecoration: "none",
        }}
      >
        Prøv igen
      </a>
    </main>
  );
}

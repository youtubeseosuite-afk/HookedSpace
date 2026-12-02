// src/app/layout.tsx
// OPDATERET (standard delings-billede med versionsnummer). Rodlayout for hele appen: sprog, metadata og global CSS.

import type { Metadata, Viewport } from "next";
import "./globals.css";
import PresenceTracker from "@/components/presence-tracker";
import SwRegister from "@/components/sw-register";
import VisitTracker from "@/components/visit-tracker";
import { OG_VERSION } from "@/lib/og-version";

export const metadata: Metadata = {
  title: {
    default: "FiskoMan – Det sociale netværk for lystfiskere",
    template: "%s · FiskoMan",
  },
  description:
    "Del dine fangster, følg andre lystfiskere og byg din trofævæg. Et fællesskab for danske lystfiskere.",
  metadataBase: new URL("https://fiskoman.dk"),
  applicationName: "FiskoMan",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "FiskoMan",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
  openGraph: {
    siteName: "FiskoMan",
    locale: "da_DK",
    images: [{ url: `/og/inviter?v=${OG_VERSION}`, width: 1200, height: 630, alt: "FiskoMan" }],
  },
  twitter: { card: "summary_large_image", images: [`/og/inviter?v=${OG_VERSION}`] },
};

export const viewport: Viewport = {
  themeColor: "#0b2230",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="da">
      <body className="min-h-dvh">
        {children}
        <PresenceTracker />
        <SwRegister />
        <VisitTracker />
      </body>
    </html>
  );
}

// src/app/manifest.ts
// NY FIL. App-manifest (PWA). Fortæller telefonen, at FiskoMan kan installeres som app: navn, ikoner, farver og startside.
// Next.js serverer den automatisk på /manifest.webmanifest og linker til den fra alle sider.

import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "FiskoMan – Det sociale netværk for lystfiskere",
    short_name: "FiskoMan",
    description:
      "Del dine fangster, følg andre lystfiskere og byg din trofævæg. Et fællesskab for danske lystfiskere.",
    lang: "da",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f4f7f6",
    theme_color: "#0b2230",
    categories: ["social", "sports", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

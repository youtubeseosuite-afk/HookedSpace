// src/app/manifest.ts
// OPDATERET (mørk startskærm: navy baggrund, hvidt logo og kort navn). App-manifest (PWA). Fortæller telefonen, at FiskoMan kan installeres som app: navn, ikoner, farver og startside.
// Next.js serverer den automatisk på /manifest.webmanifest og linker til den fra alle sider.

import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    // Android viser "name" under logoet på startskærmen, så det holdes kort
    name: "FiskoMan",
    short_name: "FiskoMan",
    description:
      "Del dine fangster, følg andre lystfiskere og byg din trofævæg. Et fællesskab for danske lystfiskere.",
    lang: "da",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0b2230",
    theme_color: "#0b2230",
    categories: ["social", "sports", "lifestyle"],
    icons: [
      { src: "/icons/icon-192-dark.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512-dark.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512-dark.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

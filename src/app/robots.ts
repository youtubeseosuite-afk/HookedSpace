// src/app/robots.ts
// NY FIL. fiskoman.dk/robots.txt: Google må besøge de offentlige sider, ikke admin og private sider, og finder sitemap'et her.

import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/auth/", "/indstillinger", "/notifikationer", "/post/", "/velkommen", "/bortvist", "/auktioner/ny"],
      },
    ],
    sitemap: "https://fiskoman.dk/sitemap.xml",
    host: "https://fiskoman.dk",
  };
}

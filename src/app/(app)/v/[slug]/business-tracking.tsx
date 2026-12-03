// src/app/(app)/v/[slug]/business-tracking.tsx
// NY FIL. Statistik på virksomhedssiden: tæller én visning pr. browser pr. dag, og klik på hjemmeside, telefon, mail og kort.
// Tallene ses af virksomheden i kontrolpanelet (track_business_event i supabase/028_virksomheder.sql).

"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import type { BusinessEvent } from "@/lib/business-options";

function track(businessId: string, kind: BusinessEvent) {
  if (typeof navigator !== "undefined" && navigator.webdriver) return;
  createClient()
    .rpc("track_business_event", { p_business: businessId, p_kind: kind })
    .then(
      () => undefined,
      () => undefined
    );
}

// Én visning pr. browser pr. dag
export function TrackView({ businessId }: { businessId: string }) {
  useEffect(() => {
    try {
      const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Copenhagen" });
      const key = `fm_bv_${businessId}`;
      if (localStorage.getItem(key) === today) return;
      localStorage.setItem(key, today);
    } catch {
      // Ingen lagring – tæl alligevel
    }
    track(businessId, "view");
  }, [businessId]);
  return null;
}

// Link der tæller et klik, før det åbner
export function TrackedLink({
  businessId,
  kind,
  href,
  external = false,
  className,
  children,
}: {
  businessId: string;
  kind: Exclude<BusinessEvent, "view" | "post_view">;
  href: string;
  external?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      className={className}
      onClick={() => track(businessId, kind)}
      {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}
    >
      {children}
    </a>
  );
}

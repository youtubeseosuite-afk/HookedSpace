// src/components/visit-tracker.tsx
// NY FIL. Tæller unikke besøgende pr. dag til admin-statistikken (supabase/027_besoegende.sql).
// Browseren får et anonymt id, og der sendes højst ét kald pr. dag (plus ét ekstra, hvis man logger ind samme dag).
// Admin-sider og automatiserede browsere (bots) tælles ikke med.

"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const VID_KEY = "fm_vid";
const SENT_KEY = "fm_visit_sent";

function visitorId() {
  let id = localStorage.getItem(VID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(VID_KEY, id);
  }
  return id;
}

function referrerHost() {
  try {
    if (!document.referrer) return null;
    const host = new URL(document.referrer).hostname;
    return host === window.location.hostname ? null : host;
  } catch {
    return null;
  }
}

export default function VisitTracker() {
  const pathname = usePathname() ?? "/";

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    if (navigator.webdriver) return;

    (async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase.auth.getSession();
        const uid = data.session?.user.id ?? "gaest";
        const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Copenhagen" });
        const mark = `${today}:${uid}`;
        if (localStorage.getItem(SENT_KEY) === mark) return; // Allerede talt i dag

        await supabase.rpc("track_visit", {
          p_visitor: visitorId(),
          p_path: pathname,
          p_referrer: referrerHost(),
        });
        localStorage.setItem(SENT_KEY, mark);
      } catch {
        // Statistik er ikke vigtig nok til at give fejl
      }
    })();
  }, [pathname]);

  return null;
}

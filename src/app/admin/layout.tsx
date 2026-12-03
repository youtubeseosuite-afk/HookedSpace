// src/app/admin/layout.tsx
// OPDATERET (sidebar som på selve siden, med tal for det der venter). Layout for admin-siden, og noindex så Google aldrig indekserer siderne.
// Kun platform-admins kommer ind (ellers 404). Senere kan admin.fiskoman.dk pege hertil.

import type { Metadata } from "next";
import { createAdminClient, requireSiteAdmin } from "@/lib/supabase/admin";
import AdminShell from "./admin-nav";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · FiskoMan Admin" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireSiteAdmin();

  // Tal i menuen: nye support-tickets, åbne rapporter og virksomheder der venter på godkendelse
  const db = createAdminClient();
  const head = { count: "exact" as const, head: true };
  const [support, reports, businesses] = await Promise.all([
    db.from("support_messages").select("id", head).eq("status", "ny"),
    db.from("reports").select("id", head).eq("status", "open"),
    db.from("businesses").select("id", head).eq("status", "pending"),
  ]);

  return (
    <AdminShell
      adminName={admin.display_name}
      counts={{ support: support.count ?? 0, reports: reports.count ?? 0, businesses: businesses.count ?? 0 }}
    >
      {children}
    </AdminShell>
  );
}

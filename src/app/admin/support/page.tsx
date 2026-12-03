// src/app/admin/support/page.tsx
// NY FIL. Admin: support-indbakke. Alle tickets fra kontaktformularen og beskeder til @fiskomansupport.
// Faner: Nye (venter på svar), Besvarede, Lukkede og Alle. Nyeste aktivitet øverst.

import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MessageCircle } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { SUPPORT_TOPICS } from "@/app/(app)/support/topics";
import { dkDateTime } from "../format";
import { TICKET_STATUS, ticketStatus } from "./labels";

export const metadata: Metadata = { title: "Support" };

type Row = {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  status: string;
  conversation_id: string | null;
  updated_at: string;
};

export default async function AdminSupportPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const status = sp.status === "alle" ? null : (TICKET_STATUS.find((s) => s.key === sp.status)?.key ?? "ny");

  const db = createAdminClient();
  let query = db
    .from("support_messages")
    .select("id, name, email, topic, message, status, conversation_id, updated_at")
    .order("updated_at", { ascending: false })
    .limit(100);
  if (status) query = query.eq("status", status);

  const [{ data }, { count: newCount }] = await Promise.all([
    query,
    db.from("support_messages").select("id", { count: "exact", head: true }).eq("status", "ny"),
  ]);
  const rows = (data ?? []) as Row[];

  const tabs = [...TICKET_STATUS.map((s) => ({ key: s.key as string, label: s.label })), { key: "alle", label: "Alle" }];

  return (
    <main className="mx-auto max-w-4xl space-y-4 px-4 py-6">
      <div>
        <h1 className="text-2xl font-bold text-deep-900">Support</h1>
        <p className="text-sm text-deep-700">
          {newCount ? `${newCount} ${newCount === 1 ? "ticket venter" : "tickets venter"} på svar.` : "Ingen tickets venter på svar."}
        </p>
      </div>

      <nav className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/admin/support?status=${t.key}`}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              (status ?? "alle") === t.key ? "bg-deep-900 text-white" : "bg-white text-deep-800 ring-1 ring-mist-100 hover:bg-mist-50"
            }`}
          >
            {t.label}
            {t.key === "ny" && newCount ? ` (${newCount})` : ""}
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <div className="rounded-2xl bg-white p-8 text-center text-sm text-deep-700 shadow-sm ring-1 ring-mist-100">Ingen tickets her.</div>
      ) : (
        <ul className="divide-y divide-mist-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-mist-100">
          {rows.map((r) => {
            const st = ticketStatus(r.status);
            const Channel = r.conversation_id ? MessageCircle : Mail;
            return (
              <li key={r.id}>
                <Link href={`/admin/support/${r.id}`} className="flex gap-3 p-4 hover:bg-mist-50">
                  <Channel className="mt-0.5 h-5 w-5 shrink-0 text-deep-700" aria-label={r.conversation_id ? "Beskeder" : "Mail"} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-deep-950">{r.name}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${st.style}`}>{st.one}</span>
                      <span className="text-xs text-deep-700">{SUPPORT_TOPICS.find((t) => t.key === r.topic)?.label ?? r.topic}</span>
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-sm text-deep-800">{r.message}</span>
                    <span className="mt-1 block text-xs text-deep-700">
                      {r.email} · {dkDateTime(r.updated_at)}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

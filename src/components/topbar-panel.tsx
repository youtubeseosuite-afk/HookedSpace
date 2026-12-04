// src/components/topbar-panel.tsx
// NY FIL. Boksene under ikonerne i topbjælken: Beskeder og Notifikationer (som på Facebook).
// Desktop: boks øverst til højre under topbjælken. Mobil: fylder skærmen under topbjælken.
// Viser de seneste og har "Se alle" nederst. Lukkes med Escape, klik udenfor eller ved sideskift.

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, X } from "lucide-react";

export type PanelKind = "beskeder" | "notifikationer";

type NotificationItem = { id: string; title: string; body: string; url: string; avatar: string | null; initial: string; unread: boolean; at: string };
type MessageItem = { id: string; name: string; avatar: string | null; initial: string; preview: string; unread: boolean; at: string | null };

function timeShort(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const s = (Date.now() - d.getTime()) / 1000;
  if (s < 60) return "nu";
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  const opts: Intl.DateTimeFormatOptions = { timeZone: "Europe/Copenhagen" };
  if (s < 86400 && new Date().toDateString() === d.toDateString())
    return d.toLocaleTimeString("da-DK", { ...opts, hour: "2-digit", minute: "2-digit" });
  if (s < 7 * 86400) return d.toLocaleDateString("da-DK", { ...opts, weekday: "short" });
  return d.toLocaleDateString("da-DK", { ...opts, day: "numeric", month: "short" });
}

function Avatar({ url, initial }: { url: string | null; initial: string }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" referrerPolicy="no-referrer" />
  ) : (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-reed-500 font-semibold text-white">{initial}</span>
  );
}

export default function TopbarPanel({ kind, onClose }: { kind: PanelKind; onClose: () => void }) {
  const [data, setData] = useState<{ items: (NotificationItem | MessageItem)[]; requests?: number } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setFailed(false);
    fetch(`/api/panel/${kind}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => !cancelled && setData(d))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [kind]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const title = kind === "beskeder" ? "Beskeder" : "Notifikationer";
  const allHref = kind === "beskeder" ? "/beskeder" : "/notifikationer";

  return (
    <>
      {/* Klik udenfor lukker (gennemsigtig på desktop) */}
      <div className="fixed inset-0 z-[45] bg-deep-950/40 md:bg-transparent" onMouseDown={onClose} aria-hidden />
      <div
        role="dialog"
        aria-label={title}
        className="fixed inset-x-0 bottom-0 top-14 z-[46] flex flex-col bg-white shadow-2xl md:inset-x-auto md:bottom-auto md:right-4 md:top-16 md:max-h-[min(640px,calc(100dvh-5rem))] md:w-[400px] md:rounded-2xl md:ring-1 md:ring-mist-100"
      >
        <div className="flex items-center justify-between border-b border-mist-100 px-4 py-3">
          <h2 className="text-lg font-bold text-deep-950">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Luk" className="rounded-full p-1.5 text-deep-700 hover:bg-mist-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {!data && !failed && (
            <div className="flex justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin text-deep-700" aria-label="Henter" />
            </div>
          )}
          {failed && <p className="p-6 text-center text-sm text-deep-700">Kunne ikke hente lige nu. Prøv igen.</p>}

          {data && kind === "beskeder" && (data.requests ?? 0) > 0 && (
            <Link
              href="/beskeder?fane=anmodninger"
              onClick={onClose}
              className="block border-b border-mist-100 bg-lure-400/10 px-4 py-2.5 text-sm font-semibold text-deep-900 hover:bg-lure-400/20"
            >
              {data.requests} {data.requests === 1 ? "beskedanmodning" : "beskedanmodninger"} venter →
            </Link>
          )}

          {data && data.items.length === 0 && (
            <p className="p-8 text-center text-sm text-deep-700">
              {kind === "beskeder" ? "Ingen beskeder endnu." : "Ingen notifikationer endnu."}
            </p>
          )}

          {data && data.items.length > 0 && (
            <ul className="py-1">
              {kind === "beskeder"
                ? (data.items as MessageItem[]).map((m) => (
                    <li key={m.id}>
                      <Link href={`/beskeder/${m.id}`} onClick={onClose} className={`mx-1 flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-mist-50 ${m.unread ? "bg-lure-400/10" : ""}`}>
                        <Avatar url={m.avatar} initial={m.initial} />
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate ${m.unread ? "font-bold text-deep-950" : "font-semibold text-deep-900"}`}>{m.name}</span>
                          <span className={`block truncate text-sm ${m.unread ? "font-medium text-deep-950" : "text-deep-700"}`}>
                            {m.preview} <span className="text-deep-700">· {timeShort(m.at)}</span>
                          </span>
                        </span>
                        {m.unread && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-lure-400" aria-label="Ulæst" />}
                      </Link>
                    </li>
                  ))
                : (data.items as NotificationItem[]).map((n) => (
                    <li key={n.id}>
                      <Link href={n.url} onClick={onClose} className={`mx-1 flex items-start gap-3 rounded-xl px-3 py-2.5 hover:bg-mist-50 ${n.unread ? "bg-lure-400/10" : ""}`}>
                        <Avatar url={n.avatar} initial={n.initial} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm text-deep-950">{n.title}</span>
                          {n.body && <span className="block truncate text-sm text-deep-700">{n.body}</span>}
                          <span className={`mt-0.5 block text-xs ${n.unread ? "font-semibold text-lure-500" : "text-deep-700"}`}>{timeShort(n.at)}</span>
                        </span>
                        {n.unread && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-lure-400" aria-label="Ulæst" />}
                      </Link>
                    </li>
                  ))}
            </ul>
          )}
        </div>

        <Link
          href={allHref}
          onClick={onClose}
          className="block border-t border-mist-100 px-4 py-3 text-center text-sm font-semibold text-deep-900 hover:bg-mist-50"
        >
          Se alle {kind === "beskeder" ? "beskeder" : "notifikationer"}
        </Link>
      </div>
    </>
  );
}

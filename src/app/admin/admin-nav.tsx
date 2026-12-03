// src/app/admin/admin-nav.tsx
// OPDATERET (menupunktet Ugemail). Rammen om admin: smal sidebar til venstre på tablet/desktop (ikoner, tekst ved hover)
// og topbar med burger-menu på mobil. Menupunkterne er delt i grupper, og tal viser hvad der venter (support, rapporter, virksomheder).

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  Ban,
  Building2,
  Flag,
  Gavel,
  GraduationCap,
  LayoutDashboard,
  LifeBuoy,
  Mail,
  Menu,
  ShieldAlert,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

export type AdminCounts = { support: number; reports: number; businesses: number };

type Item = { href: string; label: string; icon: LucideIcon; exact?: boolean; badge?: keyof AdminCounts };

const GROUPS: { title: string; items: Item[] }[] = [
  { title: "", items: [{ href: "/admin", label: "Overblik", icon: LayoutDashboard, exact: true }] },
  {
    title: "Henvendelser",
    items: [
      { href: "/admin/support", label: "Support", icon: LifeBuoy, badge: "support" },
      { href: "/admin/rapporter", label: "Rapporter", icon: Flag, badge: "reports" },
    ],
  },
  {
    title: "Brugere",
    items: [
      { href: "/admin/medlemmer", label: "Medlemmer", icon: Users },
      { href: "/admin/virksomheder", label: "Virksomheder", icon: Building2, badge: "businesses" },
      { href: "/admin/bans", label: "Bans og blokeringer", icon: Ban },
    ],
  },
  {
    title: "Indhold",
    items: [
      { href: "/admin/auktioner", label: "Auktioner", icon: Gavel },
      { href: "/admin/fiskeskole", label: "Fiskeskole", icon: GraduationCap },
      { href: "/admin/ugemail", label: "Ugemail", icon: Mail },
    ],
  },
];

function Badge({ count, className = "" }: { count: number; className?: string }) {
  if (!count) return null;
  return (
    <span
      className={`flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold leading-none text-white ${className}`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

export default function AdminShell({
  adminName,
  counts,
  children,
}: {
  adminName: string;
  counts: AdminCounts;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const isActive = (i: Item) => (i.exact ? pathname === i.href : pathname === i.href || pathname.startsWith(i.href + "/"));
  const totalBadge = counts.support + counts.reports + counts.businesses;

  return (
    <div className="min-h-dvh bg-mist-50">
      {/* ---------- Mobil: topbar ---------- */}
      <header className="sticky top-0 z-40 bg-deep-950 text-mist-50 shadow md:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/admin" className="flex items-center gap-2 font-bold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 text-white">
              <ShieldAlert className="h-5 w-5" aria-hidden />
            </span>
            FiskoMan <span className="text-red-400">Admin</span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? "Luk menu" : "Åbn menu"}
            className="relative flex h-10 w-10 items-center justify-center rounded-lg hover:bg-deep-800"
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            {!open && <Badge count={totalBadge} className="absolute -right-0.5 -top-0.5" />}
          </button>
        </div>
        {open && (
          <nav className="border-t border-deep-800 px-2 pb-3 pt-1" aria-label="Admin">
            {GROUPS.map((g) => (
              <div key={g.title || "top"} className="pt-2">
                {g.title && <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-reed-300/70">{g.title}</p>}
                {g.items.map((i) => (
                  <Link
                    key={i.href}
                    href={i.href}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 ${
                      isActive(i) ? "bg-deep-800 text-lure-400" : "text-mist-100 hover:bg-deep-800"
                    }`}
                  >
                    <i.icon className="h-5 w-5" aria-hidden />
                    {i.label}
                    <Badge count={i.badge ? counts[i.badge] : 0} className="ml-auto" />
                  </Link>
                ))}
              </div>
            ))}
            <Link href="/feed" className="mt-2 flex items-center gap-3 rounded-lg border-t border-deep-800 px-3 py-3 text-mist-100 hover:bg-deep-800">
              <ArrowLeft className="h-5 w-5" aria-hidden />
              Til siden
            </Link>
          </nav>
        )}
      </header>

      {/* ---------- Tablet/desktop: sidebar ---------- */}
      <aside
        className="group fixed inset-y-0 left-0 z-50 hidden w-16 flex-col overflow-hidden bg-deep-950 text-mist-50 transition-[width] duration-200 ease-out hover:w-60 hover:shadow-2xl md:flex"
        aria-label="Admin"
      >
        <Link href="/admin" className="flex h-16 shrink-0 items-center gap-3 px-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-600 text-white">
            <ShieldAlert className="h-5 w-5" aria-hidden />
          </span>
          <span className="sr-only whitespace-nowrap font-bold group-hover:not-sr-only">
            FiskoMan <span className="text-red-400">Admin</span>
          </span>
        </Link>

        <nav className="flex flex-1 flex-col overflow-y-auto overflow-x-hidden px-2 pb-2">
          {GROUPS.map((g, gi) => (
            <div key={g.title || "top"} className={gi ? "mt-2 border-t border-deep-800 pt-2" : ""}>
              {g.title && (
                <p className="hidden whitespace-nowrap px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-reed-300/70 group-hover:block">
                  {g.title}
                </p>
              )}
              {g.items.map((i) => {
                const count = i.badge ? counts[i.badge] : 0;
                return (
                  <Link
                    key={i.href}
                    href={i.href}
                    title={i.label}
                    className={`flex h-11 items-center gap-3 rounded-lg px-3 ${
                      isActive(i) ? "bg-deep-800 text-lure-400" : "text-mist-100 hover:bg-deep-800"
                    }`}
                  >
                    <span className="relative shrink-0">
                      <i.icon className="h-6 w-6" aria-hidden />
                      <Badge count={count} className="absolute -right-2.5 -top-2 group-hover:hidden" />
                    </span>
                    <span className="sr-only whitespace-nowrap text-sm font-medium group-hover:not-sr-only">{i.label}</span>
                    <Badge count={count} className="ml-auto hidden group-hover:flex" />
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="border-t border-deep-800 px-2 py-3">
          <p className="hidden truncate whitespace-nowrap px-3 pb-1 text-xs text-reed-300 group-hover:block">{adminName}</p>
          <Link href="/feed" title="Til siden" className="flex h-11 items-center gap-3 rounded-lg px-3 text-mist-100 hover:bg-deep-800">
            <ArrowLeft className="h-6 w-6 shrink-0" aria-hidden />
            <span className="sr-only whitespace-nowrap text-sm font-medium group-hover:not-sr-only">Til siden</span>
          </Link>
        </div>
      </aside>

      {/* ---------- Indhold ---------- */}
      <div className="md:pl-16">
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      </div>
    </div>
  );
}

// src/components/app-shell.tsx
// OPDATERET (Beskeder og Notifikationer åbner bokse fra topbjælken). Desktop: Beskeder, Notifikationer, Ny Post og profilbillede i topbjælken; Log ud nederst i sidebaren. Gæster får samme menu; punkter der kræver profil åbner opret-profil-boksen. App-rammen: smal sidebar på tablet/desktop (ikoner, tekst ved hover) og topbar med burger-menu på mobil.

"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  MessageCircle,
  PlusCircle,
  Search,
  User,
  Users,
  LogOut,
  Menu,
  X,
  Bell,
  Settings,
  LifeBuoy,
  Gavel,
  Waves,
  Compass,
  Store,
  Handshake,
  GraduationCap,
  CloudSun,
  LogIn,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { LogoBadge } from "@/components/logo";
import RightRail from "@/components/right-rail";
import { JoinPromptHost, openJoinPrompt } from "@/components/join-prompt";
import { GuestCtaBar } from "@/components/guest-shell";
import InviteModal from "@/components/invite-modal";
import TopbarPanel, { type PanelKind } from "@/components/topbar-panel";
import InstallAppButton from "@/components/install-app";

// join = kræver profil: gæster får opret-profil-boksen i stedet
type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
  join?: string;
};

const NOTIFICATIONS_PATH = "/notifikationer";

function Avatar({ name, url }: { name: string; url: string | null }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={name} className="h-8 w-8 shrink-0 rounded-full object-cover" referrerPolicy="no-referrer" />;
  }
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-reed-500 text-sm font-semibold text-white">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

function Badge({ count, className = "" }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      className={`flex h-5 min-w-5 items-center justify-center rounded-full bg-lure-400 px-1.5 text-[11px] font-bold leading-none text-deep-950 ${className}`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

export default function AppShell({
  username,
  displayName,
  avatarUrl,
  rightRail,
  children,
}: {
  username: string | null; // null = gæst
  displayName: string;
  avatarUrl: string | null;
  rightRail?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const guest = !username;
  const [menuOpen, setMenuOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const closeInvite = useCallback(() => setInviteOpen(false), []);
  const [panel, setPanel] = useState<PanelKind | null>(null);
  const closePanel = useCallback(() => setPanel(null), []);
  const togglePanel = (k: PanelKind) => {
    setMenuOpen(false);
    setPanel((p) => (p === k ? null : k));
    if (k === "notifikationer") setUnread(0); // markeres som læst, når boksen åbnes
  };
  const [unread, setUnread] = useState(0);
  const [unreadMsgs, setUnreadMsgs] = useState(0);

  // Henter antal ulæste notifikationer (RLS giver kun dine egne)
  const refreshUnread = useCallback(async () => {
    if (guest) return;
    try {
      const supabase = createClient();
      const { count, error } = await supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null);
      if (!error) setUnread(count ?? 0);
    } catch {
      // Ingen forbindelse lige nu – behold det sidste tal
    }
  }, [guest]);

  // Ulæste samtaler i indbakken. Opdateres ved sideskift, hvert halve minut og når fanen bliver aktiv.
  const refreshMsgs = useCallback(async () => {
    if (guest) return;
    try {
      const { data, error } = await createClient().rpc("unread_conversations");
      if (!error && typeof data === "number") setUnreadMsgs(data);
    } catch {
      // Ingen forbindelse lige nu
    }
  }, [guest]);

  useEffect(() => {
    refreshMsgs();
    const interval = setInterval(() => !document.hidden && refreshMsgs(), 30_000);
    const onVisible = () => document.visibilityState === "visible" && refreshMsgs();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [pathname, refreshMsgs]);

  // Ved sideskift, hvert minut og når fanen bliver aktiv igen
  useEffect(() => {
    if (pathname === NOTIFICATIONS_PATH) {
      setUnread(0);
      return;
    }
    refreshUnread();
    const interval = setInterval(refreshUnread, 60_000);
    const onVisible = () => document.visibilityState === "visible" && refreshUnread();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [pathname, refreshUnread]);

  const nav: NavItem[] = guest
    ? [
        { href: "/feed", label: "Feed", icon: Home },
        {
          href: "/post/ny",
          label: "Ny Post",
          icon: PlusCircle,
          join: "Opret en gratis profil for at dele dine fangster.",
        },
        { href: "/beskeder", label: "Beskeder", icon: MessageCircle, join: "Opret en gratis profil for at skrive med andre lystfiskere." },
        { href: "/grupper", label: "Grupper", icon: Users },
        { href: "/auktioner", label: "GrejAuktionen", icon: Gavel },
        { href: "/virksomheder?type=put_take", label: "Put & Take", icon: Waves },
        { href: "/virksomheder?type=guide", label: "Fiskeguider", icon: Compass },
        { href: "/virksomheder?type=grejbutik", label: "Grejbutikker", icon: Store },
        { href: "/virksomheder?type=forening", label: "Foreninger", icon: Handshake },
        { href: "/fiskeskole", label: "Fiskeskolen", icon: GraduationCap },
        { href: "/vejr", label: "Fiskevejr", icon: CloudSun },
        { href: "/support", label: "Support", icon: LifeBuoy },
      ]
    : [
        { href: "/feed", label: "Feed", icon: Home },
        { href: "/post/ny", label: "Ny Post", icon: PlusCircle },
        { href: "/beskeder", label: "Beskeder", icon: MessageCircle, badge: unreadMsgs },
        {
          href: NOTIFICATIONS_PATH,
          label: "Notifikationer",
          icon: Bell,
          badge: unread,
        },
        { href: "/grupper", label: "Grupper", icon: Users },
        { href: "/virksomheder?type=put_take", label: "Put & Take", icon: Waves },
        { href: "/virksomheder?type=guide", label: "Fiskeguider", icon: Compass },
        { href: "/virksomheder?type=grejbutik", label: "Grejbutikker", icon: Store },
        { href: "/virksomheder?type=forening", label: "Foreninger", icon: Handshake },
        { href: "/fiskeskole", label: "Fiskeskolen", icon: GraduationCap },
        { href: "/vejr", label: "Fiskevejr", icon: CloudSun },
        { href: "/inviter", label: "Inviter venner", icon: UserPlus },
        { href: `/u/${username}`, label: "Min profil", icon: User },
      ];

  // Desktop-sidebaren: Beskeder og Notifikationer ligger i topbjælken i stedet (gæster beholder Beskeder som "opret profil"-knap)
  const sideNav = guest ? nav : nav.filter((i) => i.href !== "/beskeder" && i.href !== NOTIFICATIONS_PATH);

  // Links med ?type= (Put & Take, Fiskeguider …) markeres ikke som aktive, da de deler samme side
  const isActive = (href: string) =>
    (!href.includes("?") && pathname === href) || (!href.includes("?") && pathname.startsWith(href + "/")) || (href === "/grupper" && pathname.startsWith("/g/"));

  // Luk mobilmenuen når man skifter side
  useEffect(() => {
    setMenuOpen(false);
    setPanel(null);
  }, [pathname]);

  return (
    <div className="min-h-dvh">
      {inviteOpen && username && <InviteModal username={username} onClose={closeInvite} />}
      {panel && !guest && <TopbarPanel kind={panel} onClose={closePanel} />}
      {/* ---------- Mobil: topbar ---------- */}
      <header className="sticky top-0 z-40 border-b border-deep-800 bg-deep-900 text-mist-50 md:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/feed" className="flex items-center gap-2 font-bold">
            <LogoBadge size="sm" />
            FiskoMan
          </Link>
          <div className="flex items-center gap-1">
            {guest ? (
              <Link
                href="/login?opret=1"
                className="mr-1 rounded-lg bg-lure-400 px-3 py-1.5 text-sm font-bold text-deep-950 hover:bg-lure-500"
              >
                Opret profil
              </Link>
            ) : (
              <>
                <Link
                  href="/soeg"
                  aria-label="Søg"
                  className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-deep-800"
                >
                  <Search className="h-6 w-6" />
                </Link>
                <Link
                  href="/auktioner"
                  aria-label="GrejAuktionen"
                  className={`flex h-10 w-10 items-center justify-center rounded-lg hover:bg-deep-800 ${isActive("/auktioner") ? "text-lure-400" : ""}`}
                >
                  <Gavel className="h-6 w-6" />
                </Link>
                <button
                  type="button"
                  onClick={() => togglePanel("beskeder")}
                  aria-expanded={panel === "beskeder"}
                  aria-label={unreadMsgs > 0 ? `Beskeder, ${unreadMsgs} ulæste` : "Beskeder"}
                  className={`relative flex h-10 w-10 items-center justify-center rounded-lg hover:bg-deep-800 ${panel === "beskeder" ? "bg-deep-800 text-lure-400" : ""}`}
                >
                  <MessageCircle className="h-6 w-6" />
                  <Badge count={unreadMsgs} className="absolute -right-0.5 -top-0.5" />
                </button>
                <button
                  type="button"
                  onClick={() => togglePanel("notifikationer")}
                  aria-expanded={panel === "notifikationer"}
                  aria-label={unread > 0 ? `Notifikationer, ${unread} ulæste` : "Notifikationer"}
                  className={`relative flex h-10 w-10 items-center justify-center rounded-lg hover:bg-deep-800 ${panel === "notifikationer" ? "bg-deep-800 text-lure-400" : ""}`}
                >
                  <Bell className="h-6 w-6" />
                  <Badge count={unread} className="absolute -right-0.5 -top-0.5" />
                </button>
                <Link
                  href="/indstillinger"
                  aria-label="Indstillinger"
                  className={`flex h-10 w-10 items-center justify-center rounded-lg hover:bg-deep-800 ${isActive("/indstillinger") ? "text-lure-400" : ""}`}
                >
                  <Settings className="h-6 w-6" />
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? "Luk menu" : "Åbn menu"}
              className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-deep-800"
            >
              {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav id="mobile-menu" className="border-t border-deep-800 px-2 pb-3 pt-2">
            {nav.map(({ href, label, icon: Icon, badge, join }) => (
              <Link
                key={href}
                href={href}
                onClick={
                  join
                    ? (e) => {
                        e.preventDefault();
                        setMenuOpen(false);
                        openJoinPrompt(join);
                      }
                    : href === "/inviter"
                      ? (e) => {
                          e.preventDefault();
                          setMenuOpen(false);
                          setInviteOpen(true);
                        }
                      : undefined
                }
                className={`flex items-center gap-3 rounded-lg px-3 py-3 text-base ${
                  isActive(href) ? "bg-deep-800 text-lure-400" : "text-mist-100 hover:bg-deep-800"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden />
                {label}
                <Badge count={badge ?? 0} className="ml-auto" />
              </Link>
            ))}
            <InstallAppButton variant="mobile" />
            {guest ? (
              <Link href="/login" className="flex items-center gap-3 rounded-lg px-3 py-3 text-base text-mist-100 hover:bg-deep-800">
                <LogIn className="h-5 w-5" aria-hidden />
                Log ind
              </Link>
            ) : (
              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-base text-mist-100 hover:bg-deep-800"
                >
                  <LogOut className="h-5 w-5" aria-hidden />
                  Log ud
                </button>
              </form>
            )}
          </nav>
        )}
      </header>

      {/* ---------- Tablet/desktop: sidebar ---------- */}
      <aside
        className="group fixed inset-y-0 left-0 z-50 hidden w-16 flex-col overflow-hidden bg-deep-900 text-mist-50 transition-[width] duration-200 ease-out hover:w-56 hover:shadow-2xl md:flex"
        aria-label="Hovedmenu"
      >
        <Link href="/feed" className="flex h-16 items-center px-4">
          <LogoBadge size="sm" className="group-hover:hidden" />
          <span className="sr-only whitespace-nowrap text-lg font-bold group-hover:not-sr-only">FiskoMan</span>
        </Link>

        <nav className="flex flex-1 flex-col gap-1 px-2 py-2">
          {sideNav.map(({ href, label, icon: Icon, badge, join }) => (
            <Link
              key={href}
              href={href}
              title={label}
              onClick={
                join
                  ? (e) => {
                      e.preventDefault();
                      openJoinPrompt(join);
                    }
                  : href === "/inviter"
                    ? (e) => {
                        e.preventDefault();
                        setInviteOpen(true);
                      }
                    : undefined
              }
              className={`flex h-11 items-center rounded-lg px-3 ${
                isActive(href) ? "bg-deep-800 text-lure-400" : "text-mist-100 hover:bg-deep-800"
              }`}
            >
              <span className="relative group-hover:hidden">
                <Icon className="h-6 w-6 shrink-0" aria-hidden />
                <Badge count={badge ?? 0} className="absolute -right-2.5 -top-2" />
              </span>
              <span className="sr-only whitespace-nowrap text-sm font-medium group-hover:not-sr-only">{label}</span>
              <Badge count={badge ?? 0} className="ml-auto hidden group-hover:flex" />
            </Link>
          ))}
          <InstallAppButton variant="sidebar" />
        </nav>

        {guest ? (
          <div className="space-y-1 border-t border-deep-800 px-2 py-3">
            <Link
              href="/login?opret=1"
              title="Opret profil"
              className="flex h-11 items-center rounded-lg bg-lure-400 px-3 text-deep-950 hover:bg-lure-500"
            >
              <UserPlus className="h-6 w-6 shrink-0 group-hover:hidden" aria-hidden />
              <span className="sr-only whitespace-nowrap text-sm font-bold group-hover:not-sr-only">Opret profil</span>
            </Link>
            <Link href="/login" title="Log ind" className="flex h-11 items-center rounded-lg px-3 text-mist-100 hover:bg-deep-800">
              <LogIn className="h-6 w-6 shrink-0 group-hover:hidden" aria-hidden />
              <span className="sr-only whitespace-nowrap text-sm font-medium group-hover:not-sr-only">Log ind</span>
            </Link>
          </div>
        ) : (
          <div className="border-t border-deep-800 px-2 py-3">
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                title="Log ud"
                className="flex h-11 w-full items-center rounded-lg px-3 text-mist-100 hover:bg-deep-800"
              >
                <LogOut className="h-6 w-6 shrink-0 group-hover:hidden" aria-hidden />
                <span className="sr-only whitespace-nowrap text-sm font-medium group-hover:not-sr-only">Log ud</span>
              </button>
            </form>
          </div>
        )}
      </aside>

      {/* ---------- Tablet/desktop: topbjælke (kun for brugere) ---------- */}
      {!guest && (
        <header className="fixed left-16 right-0 top-0 z-40 hidden h-14 items-center justify-end gap-1 border-b border-mist-100 bg-white/95 px-4 backdrop-blur md:flex">
          <form action="/soeg" method="get" role="search" className="w-full max-w-xs">
            <label className="flex items-center gap-2 rounded-full bg-mist-50 px-3 ring-1 ring-mist-100 focus-within:bg-white focus-within:ring-deep-700">
              <Search className="h-4 w-4 shrink-0 text-deep-700" aria-hidden />
              <input
                key={pathname}
                name="q"
                placeholder="Søg på FiskoMan"
                aria-label="Søg"
                className="w-full bg-transparent py-2 text-sm text-deep-950 outline-none placeholder:text-deep-700/70"
              />
            </label>
          </form>
          <Link
            href="/post/ny"
            className="ml-3 mr-2 flex items-center gap-2 rounded-lg bg-lure-400 px-3 py-1.5 text-sm font-bold text-deep-950 hover:bg-lure-500"
          >
            <PlusCircle className="h-4 w-4" aria-hidden />
            Ny Post
          </Link>
          <Link
            href="/auktioner"
            title="GrejAuktionen"
            aria-label="GrejAuktionen"
            className={`flex h-10 w-10 items-center justify-center rounded-full ${
              isActive("/auktioner") ? "bg-deep-900 text-lure-400" : "text-deep-900 hover:bg-mist-100"
            }`}
          >
            <Gavel className="h-6 w-6" aria-hidden />
          </Link>
          <button
            type="button"
            onClick={() => togglePanel("beskeder")}
            title="Beskeder"
            aria-expanded={panel === "beskeder"}
            aria-label={unreadMsgs > 0 ? `Beskeder, ${unreadMsgs} ulæste` : "Beskeder"}
            className={`relative flex h-10 w-10 items-center justify-center rounded-full ${
              panel === "beskeder" || isActive("/beskeder") ? "bg-deep-900 text-lure-400" : "text-deep-900 hover:bg-mist-100"
            }`}
          >
            <MessageCircle className="h-6 w-6" aria-hidden />
            <Badge count={unreadMsgs} className="absolute -right-0.5 -top-0.5" />
          </button>
          <button
            type="button"
            onClick={() => togglePanel("notifikationer")}
            title="Notifikationer"
            aria-expanded={panel === "notifikationer"}
            aria-label={unread > 0 ? `Notifikationer, ${unread} ulæste` : "Notifikationer"}
            className={`relative flex h-10 w-10 items-center justify-center rounded-full ${
              panel === "notifikationer" || isActive(NOTIFICATIONS_PATH) ? "bg-deep-900 text-lure-400" : "text-deep-900 hover:bg-mist-100"
            }`}
          >
            <Bell className="h-6 w-6" aria-hidden />
            <Badge count={unread} className="absolute -right-0.5 -top-0.5" />
          </button>
          <Link
            href="/indstillinger"
            title="Indstillinger"
            aria-label="Indstillinger"
            className={`flex h-10 w-10 items-center justify-center rounded-full ${
              isActive("/indstillinger") ? "bg-deep-900 text-lure-400" : "text-deep-900 hover:bg-mist-100"
            }`}
          >
            <Settings className="h-6 w-6" aria-hidden />
          </Link>
          <Link
            href={`/u/${username}`}
            title="Min profil"
            aria-label="Min profil"
            className="ml-1 rounded-full ring-2 ring-transparent hover:ring-lure-400"
          >
            <Avatar name={displayName} url={avatarUrl} />
          </Link>
        </header>
      )}

      {/* ---------- Indhold ---------- */}
      <div className={`md:pl-16 ${guest ? "pb-24" : "md:pt-14"}`}>
        <RightRail rail={rightRail} topOffset={!guest}>
          {children}
        </RightRail>
      </div>

      {guest && (
        <>
          <GuestCtaBar withSidebar />
          <JoinPromptHost />
        </>
      )}
    </div>
  );
}

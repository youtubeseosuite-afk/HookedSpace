// src/app/(app)/beskeder/page.tsx
// OPDATERET (viser fejl, hvis en samtale ikke kunne startes). Indbakken: dine samtaler (nyeste først, ulæste fremhævet) og fanen Anmodninger med beskeder fra folk,
// du ikke følger gensidigt. Kun for brugere med profil.

import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle, Inbox } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { listConversations, timeShort, type Conversation } from "@/lib/messages";

export const metadata: Metadata = { title: "Beskeder", robots: { index: false, follow: false } };

function Avatar({ p }: { p: Conversation["other"] }) {
  const name = p?.display_name ?? p?.username ?? "?";
  if (p?.avatar_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={p.avatar_url} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" referrerPolicy="no-referrer" />;
  }
  return (
    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-reed-500 font-semibold text-white">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

function Row({ c, meId }: { c: Conversation; meId: string }) {
  const name = c.other?.display_name ?? c.other?.username ?? "Slettet bruger";
  return (
    <li>
      <Link href={`/beskeder/${c.id}`} className={`flex items-center gap-3 p-4 transition hover:bg-mist-50 ${c.unread ? "bg-lure-400/10" : ""}`}>
        <Avatar p={c.other} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className={`truncate ${c.unread ? "font-bold text-deep-950" : "font-semibold text-deep-900"}`}>{name}</span>
            {c.last_message_at && (
              <span className={`shrink-0 text-xs ${c.unread ? "font-semibold text-lure-500" : "text-deep-700"}`}>{timeShort(c.last_message_at)}</span>
            )}
          </span>
          <span className={`block truncate text-sm ${c.unread ? "font-medium text-deep-950" : "text-deep-700"}`}>
            {c.last_sender_id === meId && "Dig: "}
            {c.last_preview}
          </span>
          {c.status === "request" && !c.incomingRequest && <span className="text-xs text-deep-700">Venter på svar</span>}
        </span>
        {c.unread && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-lure-400" aria-label="Ulæst" />}
      </Link>
    </li>
  );
}

const ERRORS: Record<string, string> = {
  ukendt: "Brugeren findes ikke. Tjek brugernavnet.",
  blokeret: "Du kan ikke skrive til denne bruger.",
  start: "Samtalen kunne ikke startes. Prøv igen.",
};

export default async function InboxPage({ searchParams }: { searchParams: Promise<{ fane?: string; fejl?: string; detalje?: string }> }) {
  const me = await requireProfile();
  const { fane, fejl, detalje } = await searchParams;
  const all = await listConversations(me.id);
  const requests = all.filter((c) => c.incomingRequest);
  const chats = all.filter((c) => !c.incomingRequest);
  const showRequests = fane === "anmodninger";
  const list = showRequests ? requests : chats;
  const unreadRequests = requests.filter((c) => c.unread).length;

  const tab = (active: boolean) =>
    `flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition ${
      active ? "bg-deep-900 text-mist-50" : "text-deep-700 hover:bg-mist-50"
    }`;

  return (
    <main className="mx-auto max-w-2xl space-y-4 px-4 py-6 sm:py-8">
      <h1 className="text-2xl font-bold text-deep-900">Beskeder</h1>
      {fejl && ERRORS[fejl] && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {ERRORS[fejl]}
          {detalje && <span className="block text-xs">({detalje.slice(0, 200)})</span>}
        </p>
      )}

      <nav className="flex gap-1 rounded-xl bg-white p-1 shadow-sm ring-1 ring-mist-100" aria-label="Indbakke">
        <Link href="/beskeder" aria-current={!showRequests ? "page" : undefined} className={tab(!showRequests)}>
          Samtaler
        </Link>
        <Link href="/beskeder?fane=anmodninger" aria-current={showRequests ? "page" : undefined} className={tab(showRequests)}>
          Anmodninger
          {requests.length > 0 && (
            <span className={`rounded-full px-1.5 text-xs ${unreadRequests ? "bg-lure-400 text-deep-950" : showRequests ? "bg-deep-800 text-lure-400" : "bg-mist-100 text-deep-700"}`}>
              {requests.length}
            </span>
          )}
        </Link>
      </nav>

      {showRequests && requests.length > 0 && (
        <p className="text-sm text-deep-700">Beskeder fra folk, I ikke følger hinanden med. De ved ikke, at du har set dem, før du svarer.</p>
      )}

      {list.length === 0 ? (
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-mist-100">
          {showRequests ? <Inbox className="mx-auto h-10 w-10 text-reed-500" aria-hidden /> : <MessageCircle className="mx-auto h-10 w-10 text-reed-500" aria-hidden />}
          <p className="mt-3 font-semibold text-deep-900">{showRequests ? "Ingen anmodninger" : "Ingen beskeder endnu"}</p>
          {!showRequests && (
            <p className="mt-1 text-sm text-deep-700">Gå ind på en profil og tryk Send besked. Følger I hinanden, kan I skrive frit.</p>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-mist-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-mist-100">
          {list.map((c) => (
            <Row key={c.id} c={c} meId={me.id} />
          ))}
        </ul>
      )}
    </main>
  );
}

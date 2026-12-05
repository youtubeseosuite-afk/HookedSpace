// src/components/post-card.tsx
// OPDATERET (opslag som virksomhed vises med virksomhedens logo og navn). Viser ét opslag: forfatter, følelse, taggede venner, sted, tekst, fangstdetaljer, billeder (1–5), reaktioner, kommentarer og deling.

import Link from "next/link";
import { Globe, Users, Lock, Fish, Trophy, MapPin, Repeat2, ChevronRight, GraduationCap, Gavel, CloudSun } from "lucide-react";
import { catchWeatherChips } from "@/lib/catch-weather";
import { spotBySlug } from "@/lib/fishing-spots";
import type { FeedPost } from "@/lib/posts";
import { getFeeling } from "@/lib/feelings";
import PostActions from "@/components/post-actions";
import PostMenu from "@/components/post-menu";
import FlexBadge from "@/components/flex-badge";
import { articleCategory, articleImageUrl, articlePath } from "@/lib/article-options";
import { auctionImageUrl, kr } from "@/lib/auction-options";
import { businessImageUrl } from "@/lib/business-options";

function Avatar({ name, url, small = false }: { name: string; url: string | null; small?: boolean }) {
  const size = small ? "h-8 w-8 text-xs" : "h-10 w-10 text-sm";
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" className={`${size} shrink-0 rounded-full object-cover`} referrerPolicy="no-referrer" />;
  }
  return (
    <span className={`${size} flex shrink-0 items-center justify-center rounded-full bg-reed-500 font-semibold text-white`}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

function timeAgo(iso: string) {
  const diffSec = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  const abs = Math.abs(diffSec);
  const rtf = new Intl.RelativeTimeFormat("da", { numeric: "auto" });
  if (abs < 60) return "lige nu";
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), "hour");
  if (abs < 7 * 86400) return rtf.format(Math.round(diffSec / 86400), "day");
  return new Date(iso).toLocaleDateString("da-DK", {
    day: "numeric",
    month: "short",
    year: abs > 300 * 86400 ? "numeric" : undefined,
    timeZone: "Europe/Copenhagen",
  });
}

function formatNumber(n: number) {
  return new Intl.NumberFormat("da-DK", { maximumFractionDigits: 2 }).format(n);
}

const VIS_ICON = { public: Globe, followers: Users, private: Lock } as const;
const VIS_LABEL = { public: "Offentlig", followers: "Følgere", private: "Kun mig" } as const;

// Begrundelse fra det anbefalede feed. "group" vises ikke, fordi gruppens navn allerede står i opslaget.
const REASON_LABEL: Record<string, string> = {
  friend: "Ven",
  following: "Du følger",
  tagged: "Du er tagget",
  local: "Fra din by",
  region: "Fra dit område",
};

function ImageGrid({ images }: { images: FeedPost["images"] }) {
  const n = images.length;
  if (n === 0) return null;

  // Layout som på Facebook: 1 stort, 2 side om side, 3 = 1 stort + 2, 4 = 2x2, 5 = 2 + 3
  const layouts: Record<number, string[]> = {
    1: ["col-span-6"],
    2: ["col-span-3", "col-span-3"],
    3: ["col-span-6", "col-span-3", "col-span-3"],
    4: ["col-span-3", "col-span-3", "col-span-3", "col-span-3"],
    5: ["col-span-3", "col-span-3", "col-span-2", "col-span-2", "col-span-2"],
  };
  const spans = layouts[n] ?? layouts[5];

  return (
    <div className="grid grid-cols-6 gap-0.5 bg-mist-100">
      {images.map((img, i) => (
        <a
          key={img.url}
          href={img.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`${spans[i]} block overflow-hidden bg-mist-100`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img.url}
            alt=""
            loading="lazy"
            width={img.width ?? undefined}
            height={img.height ?? undefined}
            className={`w-full object-cover ${n === 1 ? "h-auto max-h-[600px]" : "aspect-square h-full"}`}
          />
        </a>
      ))}
    </div>
  );
}

// Hoved: avatar, navn, følelse, taggede, tidspunkt, synlighed og sted
function PostHeader({
  post,
  small = false,
  sharedLabel = false,
  menu,
}: {
  post: FeedPost;
  small?: boolean;
  sharedLabel?: boolean;
  menu?: React.ReactNode;
}) {
  const name = post.author.display_name ?? post.author.username;
  const feeling = getFeeling(post.feeling);
  // Gruppeopslag: synlighed følger gruppen
  const VisIcon = post.group ? (post.group.privacy === "private" ? Lock : Globe) : VIS_ICON[post.visibility];
  const visLabel = post.group
    ? post.group.privacy === "private"
      ? "Privat gruppe"
      : "Offentlig gruppe"
    : VIS_LABEL[post.visibility];

  // Opslag som virksomhed: virksomhedens logo og navn i stedet for personens
  const biz = post.business ?? null;
  const headName = biz ? biz.name : name;
  const headHref = biz ? `/v/${biz.slug}` : `/u/${post.author.username}`;
  const headAvatar = biz ? businessImageUrl(biz.logo_path) : post.author.avatar_url;

  return (
    <header className={`flex gap-3 ${small ? "p-3" : "p-4"}`}>
      <Link href={headHref}>
        <Avatar name={headName} url={headAvatar} small={small} />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-snug text-deep-700">
          <Link href={headHref} className="font-semibold text-deep-950 hover:underline">
            {headName}
          </Link>
          {biz && (
            <span className="ml-1.5 inline-block rounded bg-deep-900 px-1.5 py-px align-[1px] text-[10px] font-semibold uppercase tracking-wide text-lure-400">
              Virksomhed
            </span>
          )}
          {!biz && typeof post.author.flex === "number" && (
            <span className="ml-1.5 inline-block align-[-2px]">
              <FlexBadge points={post.author.flex} size="xs" />
            </span>
          )}
          {post.group && (
            <>
              <ChevronRight className="mx-0.5 inline h-3.5 w-3.5 align-[-2px] text-deep-700" aria-label="i gruppen" />
              <Link href={`/g/${post.group.slug}`} className="font-semibold text-deep-950 hover:underline">
                {post.group.name}
              </Link>
            </>
          )}
          {sharedLabel && <> delte et opslag</>}
          {!sharedLabel && post.shared_article && <> delte en artikel fra Fiskeskolen</>}
          {!sharedLabel && post.shared_auction && <> delte en auktion fra GrejAuktionen</>}
          {feeling && (
            <>
              {" "}føler sig {feeling.emoji} <span className="font-medium text-deep-900">{feeling.label}</span>
            </>
          )}
          {post.tagged.length > 0 && (
            <>
              {" "}med{" "}
              {post.tagged.map((t, i) => (
                <span key={t.id}>
                  {i > 0 && (i === post.tagged.length - 1 ? " og " : ", ")}
                  <Link href={`/u/${t.username}`} className="font-medium text-deep-900 hover:underline">
                    {t.display_name ?? t.username}
                  </Link>
                </span>
              ))}
            </>
          )}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-deep-700">
          <Link href={`/p/${post.id}`} className="hover:underline">
            <time dateTime={post.created_at}>{timeAgo(post.created_at)}</time>
            {post.edited_at && <span title={`Redigeret ${new Date(post.edited_at).toLocaleString("da-DK")}`}> · redigeret</span>}
          </Link>
          <span aria-hidden>·</span>
          <VisIcon className="h-3.5 w-3.5" aria-label={visLabel} />
          {post.location_name && (
            <>
              <span aria-hidden>·</span>
              <MapPin className="h-3.5 w-3.5" aria-hidden />
              <span>{post.location_name}</span>
            </>
          )}
          {post.reason && REASON_LABEL[post.reason] && (
            <span className="ml-1 rounded-full bg-reed-300/40 px-2 py-0.5 text-[11px] font-semibold text-deep-900">
              {REASON_LABEL[post.reason]}
            </span>
          )}
        </p>
      </div>
      {menu}
    </header>
  );
}

// Artikel fra Fiskeskolen, delt i feedet
function SharedArticle({ article: a, small }: { article: NonNullable<FeedPost["shared_article"]>; small: boolean }) {
  const cat = articleCategory(a.category);
  return (
    <Link
      href={articlePath(a)}
      className={`${small ? "mx-3" : "mx-4"} mb-3 block overflow-hidden rounded-xl ring-1 ring-mist-100 transition hover:ring-deep-700`}
    >
      {a.cover_path && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={articleImageUrl(a.cover_path)} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />
      )}
      <span className="block bg-mist-50 px-4 py-3">
        <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-reed-500">
          <GraduationCap className="h-3.5 w-3.5" aria-hidden /> Fiskeskolen{cat ? ` · ${cat.label}` : ""}
        </span>
        <span className="mt-1 block font-bold leading-snug text-deep-950">{a.title}</span>
        {a.teaser && <span className="mt-0.5 line-clamp-2 block text-sm text-deep-800">{a.teaser}</span>}
        <span className="mt-1.5 block text-xs text-deep-700">{a.reading_minutes} min. læsning</span>
      </span>
    </Link>
  );
}

// Auktion fra GrejAuktionen, delt i feedet
function SharedAuction({ auction: a, small }: { auction: NonNullable<FeedPost["shared_auction"]>; small: boolean }) {
  const first = [...(a.auction_images ?? [])].sort((x, y) => x.position - y.position)[0];
  const ended = a.status !== "active" || new Date(a.ends_at).getTime() <= Date.now();
  const price = a.status === "sold" ? a.final_price : (a.current_price ?? a.start_price);
  const ends = new Date(a.ends_at).toLocaleString("da-DK", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Copenhagen",
  });
  return (
    <Link
      href={`/auktioner/${a.id}`}
      className={`${small ? "mx-3" : "mx-4"} mb-3 flex overflow-hidden rounded-xl ring-1 ring-mist-100 transition hover:ring-deep-700`}
    >
      <span className="relative w-32 shrink-0 bg-mist-100 sm:w-40">
        {first ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={auctionImageUrl(first.storage_path)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-deep-700">
            <Gavel className="h-6 w-6" aria-hidden />
          </span>
        )}
      </span>
      <span className="block min-w-0 flex-1 bg-mist-50 px-4 py-3">
        <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-reed-500">
          <Gavel className="h-3.5 w-3.5" aria-hidden /> GrejAuktionen
        </span>
        <span className="mt-1 line-clamp-2 block font-bold leading-snug text-deep-950">{a.title}</span>
        <span className="mt-1 block text-lg font-bold text-deep-950">{kr(price)}</span>
        <span className="block text-xs text-deep-700">
          {a.status === "sold"
            ? "Solgt"
            : ended
              ? "Afsluttet"
              : `${a.bid_count} bud · slutter ${ends}${a.buy_now_price != null ? ` · Køb nu ${kr(a.buy_now_price)}` : ""}`}
        </span>
        {!ended && (
          <span className="mt-2 inline-block rounded-lg bg-lure-400 px-3 py-1.5 text-xs font-bold text-deep-950">Se auktionen og byd</span>
        )}
      </span>
    </Link>
  );
}

// Vejret på fangsten (Fiskevejr). Linket går til vejrpladsen.
function CatchWeatherLine({ post }: { post: FeedPost }) {
  const spot = post.weather_spot ? spotBySlug(post.weather_spot) : null;
  if (!spot) return null;
  const chips = post.catch_weather ? catchWeatherChips(post.catch_weather) : [];
  return (
    <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 border-t border-deep-800 pt-2 text-xs text-reed-300">
      <Link href={`/vejr/${spot.slug}`} className="flex items-center gap-1 font-semibold text-mist-50 hover:underline">
        <CloudSun className="h-3.5 w-3.5" aria-hidden /> {spot.name}
      </Link>
      {chips.map((c) => (
        <span key={c}>{c}</span>
      ))}
    </div>
  );
}

// Tekst, fangstdetaljer og billeder
function PostBody({ post, small = false }: { post: FeedPost; small?: boolean }) {
  const pad = small ? "px-3" : "px-4";
  return (
    <>
      {post.body && (
        <p className={`whitespace-pre-wrap break-words ${pad} pb-3 text-[15px] leading-relaxed text-deep-950`}>{post.body}</p>
      )}

      {post.species && (
        <div
          className={`${small ? "mx-3" : "mx-4"} mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-deep-900 px-4 py-3 text-sm text-mist-50`}
        >
          <span className="flex items-center gap-2 font-semibold text-lure-400">
            <Fish className="h-4 w-4" aria-hidden />
            {post.species.name}
          </span>
          {post.weight_kg != null && <span>{formatNumber(post.weight_kg)} kg</span>}
          {post.length_cm != null && <span>{formatNumber(post.length_cm)} cm</span>}
          {post.released != null && <span className="text-reed-300">{post.released ? "Genudsat" : "Hjemtaget"}</span>}
          {post.is_trophy && (
            <span className="flex items-center gap-1 text-lure-400">
              <Trophy className="h-4 w-4" aria-hidden />
              Trofæ
            </span>
          )}
          {post.is_pr && (
            <span className="ml-auto rounded-full bg-lure-400 px-2.5 py-0.5 text-xs font-bold text-deep-950">🏅 Ny PR!</span>
          )}
          {post.is_new_species && (
            <span className="ml-auto rounded-full bg-reed-300 px-2.5 py-0.5 text-xs font-bold text-deep-950">✨ Ny art!</span>
          )}
          <CatchWeatherLine post={post} />
        </div>
      )}

      {post.shared_article && <SharedArticle article={post.shared_article} small={small} />}
      {post.shared_auction && <SharedAuction auction={post.shared_auction} small={small} />}

      <ImageGrid images={post.images} />
    </>
  );
}

export default function PostCard({ post }: { post: FeedPost }) {
  const original = post.is_share ? post.shared : null;
  const missingOriginal = post.is_share && !original;
  const shareable =
    !missingOriginal &&
    (post.group ? post.group.privacy === "public" : post.visibility === "public") &&
    (!original?.group || original.group.privacy === "public");
  // Når man deler en deling, deles originalen
  const shareTargetId = original ? original.id : post.id;
  const isOwner = post.viewer_id === post.author.id;
  const menu = post.viewer_id ? (
    <PostMenu
      postId={post.id}
      isOwner={isOwner}
      canEdit={isOwner && !post.is_share && !post.shared_article && !post.shared_auction}
      authorId={post.author.id}
      authorName={post.author.display_name ?? post.author.username}
    />
  ) : null;

  return (
    <article className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-mist-100">
      {post.is_share ? (
        <>
          <PostHeader post={post} sharedLabel menu={menu} />
          {post.body && (
            <p className="whitespace-pre-wrap break-words px-4 pb-3 text-[15px] leading-relaxed text-deep-950">{post.body}</p>
          )}
          <div className="mx-4 mb-1 overflow-hidden rounded-xl ring-1 ring-mist-100">
            {original ? (
              <>
                <PostHeader post={original} small />
                <PostBody post={original} small />
              </>
            ) : (
              <p className="flex items-center gap-2 bg-mist-50 px-4 py-6 text-sm text-deep-700">
                <Repeat2 className="h-4 w-4" aria-hidden />
                Opslaget er ikke længere tilgængeligt.
              </p>
            )}
          </div>
        </>
      ) : (
        <>
          <PostHeader post={post} menu={menu} />
          <PostBody post={post} />
        </>
      )}

      <PostActions
        postId={post.id}
        shareTargetId={shareTargetId}
        postOwnerId={post.author.id}
        viewerId={post.viewer_id}
        initialReacted={post.reacted_by_me}
        initialReactionCount={post.reaction_count}
        initialCommentCount={post.comment_count}
        shareable={shareable}
      />
    </article>
  );
}

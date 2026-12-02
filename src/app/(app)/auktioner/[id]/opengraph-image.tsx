// src/app/(app)/auktioner/[id]/opengraph-image.tsx
// NY FIL. Delings-billede (1200×630) til en auktion på GrejAuktionen.
// Venstre: varens foto. Højre: titel, pris, antal bud, køb nu-pris, slut-tidspunkt (eller "Solgt"/"Afsluttet"), stand og by + FiskoMan-logo.
// Slut-tidspunktet vises som dato og klokkeslæt (ikke "om 2 dage"), så det passer, selvom Facebook gemmer billedet.

import { ImageResponse } from "next/og";
import { getAuction, isEnded } from "@/lib/auctions";
import { conditionLabel, kr } from "@/lib/auction-options";
import { OG_DEEP, OG_LURE, OG_SIZE, OgAvatar, OgChip, OgLogo, OgWatermark, toJpeg } from "@/lib/og";

export const runtime = "nodejs";
export const alt = "Auktion på GrejAuktionen";
export const size = OG_SIZE;
export const contentType = "image/png";

function endsText(iso: string) {
  return new Date(iso).toLocaleString("da-DK", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Copenhagen",
  });
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await getAuction(id).catch(() => null);

  if (!a) {
    return new ImageResponse(
      (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 28,
            width: "100%",
            height: "100%",
            background: OG_DEEP,
            color: "#ffffff",
          }}
        >
          <OgLogo size={140} />
          <div style={{ display: "flex", fontSize: 64 }}>GrejAuktionen</div>
          <div style={{ display: "flex", fontSize: 32, color: "#a9c6ac" }}>Køb og sælg brugt fiskegrej på FiskoMan</div>
        </div>
      ),
      size
    );
  }

  const ended = isEnded(a);
  const sold = a.status === "sold";
  const price = sold ? (a.final_price ?? a.current_price ?? a.start_price) : (a.current_price ?? a.start_price);
  const priceLabel = sold ? "Solgt for" : a.bid_count > 0 ? "Højeste bud" : "Startpris";
  const sellerName = a.seller?.display_name ?? a.seller?.username ?? "Sælger";

  const PHOTO = 630;
  const [photo, avatar] = await Promise.all([
    a.images[0] ? toJpeg(a.images[0].url, PHOTO, PHOTO) : Promise.resolve(null),
    a.seller?.avatar_url ? toJpeg(a.seller.avatar_url, 96, 96) : Promise.resolve(null),
  ]);

  const status = sold ? "Solgt" : ended ? "Afsluttet" : `Slutter ${endsText(a.ends_at)}`;
  const title = a.title.length > 52 ? `${a.title.slice(0, 52)}…` : a.title;

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: OG_DEEP, color: "#ffffff" }}>
        {/* Foto */}
        <div style={{ display: "flex", position: "relative", width: PHOTO, height: PHOTO, background: "#12344a", overflow: "hidden" }}>
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" width={PHOTO} height={PHOTO} />
          ) : (
            <OgWatermark size={460} style={{ left: 85, top: 85, opacity: 0.15 }} />
          )}
          {(sold || ended) && (
            <div
              style={{
                position: "absolute",
                top: 28,
                left: 28,
                display: "flex",
                padding: "10px 22px",
                borderRadius: 12,
                fontSize: 30,
                background: sold ? OG_LURE : "rgba(6,20,27,0.85)",
                color: sold ? "#06141b" : "#ffffff",
              }}
            >
              {sold ? "SOLGT" : "AFSLUTTET"}
            </div>
          )}
        </div>

        {/* Info */}
        <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "40px 44px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <OgLogo size={48} />
            <div style={{ display: "flex", fontSize: 30 }}>GrejAuktionen</div>
          </div>

          <div style={{ display: "flex", flexShrink: 0, marginTop: 30, fontSize: 42, lineHeight: 1.2 }}>{title}</div>

          <div style={{ display: "flex", flexShrink: 0, flexDirection: "column", marginTop: 22 }}>
            <div style={{ display: "flex", fontSize: 26, color: "#a9c6ac" }}>{priceLabel}</div>
            <div style={{ display: "flex", fontSize: 72, lineHeight: 1.05, color: OG_LURE }}>{kr(price)}</div>
          </div>

          <div style={{ display: "flex", flexShrink: 0, gap: 10, marginTop: 18 }}>
            <OgChip>{`${a.bid_count} bud`}</OgChip>
            {a.buy_now_price && !ended ? <OgChip accent>{`Køb nu ${kr(a.buy_now_price)}`}</OgChip> : null}
          </div>

          <div style={{ display: "flex", flex: 1 }} />

          <div style={{ display: "flex", fontSize: 28, color: "#e6ecea" }}>{`${status} · ${conditionLabel(a.condition)}`}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 14 }}>
            <OgAvatar src={avatar} name={sellerName} size={44} />
            <div style={{ display: "flex", fontSize: 26, color: "#a9c6ac" }}>
              {a.city ? `${sellerName} · ${a.city}` : sellerName}
            </div>
          </div>
        </div>
      </div>
    ),
    size
  );
}

// src/app/(app)/auktioner/[id]/opengraph-image.tsx
// OPDATERET (alt indhold centreret, så det tåler, at Facebook-appen beskærer til en firkant). Delings-billede (1200×630) til en auktion på GrejAuktionen.
// Varens foto som baggrund. I midten: titel, pris, antal bud, køb nu-pris, slut-tidspunkt (eller "Solgt"/"Afsluttet"), stand, sælger og by.
// Slut-tidspunktet vises som dato og klokkeslæt (ikke "om 2 dage"), så det passer, selvom Facebook gemmer billedet.
// Vigtigt indhold holdes inden for den midterste firkant (ca. 600 px bred).

import { ImageResponse } from "next/og";
import { getAuction, isEnded } from "@/lib/auctions";
import { conditionLabel, kr } from "@/lib/auction-options";
import { OG_DEEP, OG_LURE, OG_SIZE, OgAvatar, OgChip, OgLogo, OgWatermark, toJpeg } from "@/lib/og";

export const runtime = "nodejs";
export const alt = "Auktion på GrejAuktionen";
export const size = OG_SIZE;
export const contentType = "image/png";

const SAFE = 600; // Bredden der altid er synlig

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
            gap: 24,
            width: "100%",
            height: "100%",
            background: OG_DEEP,
            color: "#ffffff",
          }}
        >
          <OgLogo size={130} />
          <div style={{ display: "flex", fontSize: 60 }}>GrejAuktionen</div>
          <div style={{ display: "flex", fontSize: 30, color: "#a9c6ac" }}>Køb og sælg brugt fiskegrej</div>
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
  const shortSeller = sellerName.length > 18 ? `${sellerName.slice(0, 17)}…` : sellerName;

  const [photo, avatar] = await Promise.all([
    a.images[0] ? toJpeg(a.images[0].url, size.width, size.height) : Promise.resolve(null),
    a.seller?.avatar_url ? toJpeg(a.seller.avatar_url, 96, 96) : Promise.resolve(null),
  ]);

  const status = sold ? "Solgt" : ended ? "Afsluttet" : `Slutter ${endsText(a.ends_at)}`;
  const title = a.title.length > 44 ? `${a.title.slice(0, 44)}…` : a.title;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          position: "relative",
          flexDirection: "column",
          alignItems: "center",
          width: "100%",
          height: "100%",
          background: OG_DEEP,
          color: "#ffffff",
        }}
      >
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" width={size.width} height={size.height} style={{ position: "absolute", top: 0, left: 0 }} />
        )}
        {!photo && <OgWatermark size={520} style={{ left: -190, top: 55, opacity: 0.06 }} />}
        {!photo && <OgWatermark size={520} style={{ right: -190, top: 55, opacity: 0.06 }} />}

        {/* Mørk toning, så teksten kan læses oven på fotoet */}
        {photo && (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              display: "flex",
              background:
                "linear-gradient(180deg, rgba(6,20,27,0.6) 0%, rgba(6,20,27,0.15) 25%, rgba(6,20,27,0.55) 50%, rgba(6,20,27,0.95) 100%)",
            }}
          />
        )}

        {/* Logo øverst i midten */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 28 }}>
          <OgLogo size={46} />
          <div style={{ display: "flex", fontSize: 28 }}>GrejAuktionen</div>
          {(sold || ended) && (
            <div
              style={{
                display: "flex",
                marginLeft: 6,
                padding: "4px 14px",
                borderRadius: 8,
                fontSize: 22,
                background: sold ? OG_LURE : "rgba(255,255,255,0.2)",
                color: sold ? "#06141b" : "#ffffff",
              }}
            >
              {sold ? "SOLGT" : "AFSLUTTET"}
            </div>
          )}
        </div>

        {/* Indhold centreret nederst */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: SAFE,
            marginTop: "auto",
            marginBottom: 34,
            textAlign: "center",
          }}
        >
          <div style={{ display: "flex", justifyContent: "center", fontSize: 40, lineHeight: 1.15 }}>{title}</div>
          <div style={{ display: "flex", marginTop: 14, fontSize: 24, color: "#cfe0d2" }}>{priceLabel}</div>
          <div style={{ display: "flex", fontSize: 76, lineHeight: 1.05, color: OG_LURE }}>{kr(price)}</div>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10, marginTop: 14 }}>
            <OgChip>{`${a.bid_count} bud`}</OgChip>
            {a.buy_now_price && !ended ? <OgChip accent>{`Køb nu ${kr(a.buy_now_price)}`}</OgChip> : null}
          </div>
          <div style={{ display: "flex", marginTop: 14, fontSize: 24, color: "#e6ecea" }}>
            {`${status} · ${conditionLabel(a.condition)}`}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
            <OgAvatar src={avatar} name={sellerName} size={36} />
            <div style={{ display: "flex", fontSize: 22, color: "#cfe0d2" }}>
              {a.city ? `${shortSeller} · ${a.city}` : shortSeller}
            </div>
          </div>
        </div>
      </div>
    ),
    size
  );
}

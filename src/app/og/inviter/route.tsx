// src/app/og/inviter/route.tsx
// OPDATERET (alt indhold centreret, så det også ser rigtigt ud, når Facebook-appen beskærer til en firkant).
// Delings-billede (1200×630) til forsiden og invitationslinks (fiskoman.dk/i/brugernavn).
// Viser hvad FiskoMan er. Med ?u=brugernavn står der også "Mick inviterer dig med" med profilbillede.
// Bruges også som standardbillede for sider, der ikke har deres eget (se layout.tsx).
// Vigtigt indhold holdes inden for den midterste firkant (ca. 600 px bred).

import { ImageResponse } from "next/og";
import { createAdminClient } from "@/lib/supabase/admin";
import { OG_DEEP, OG_LURE, OG_SIZE, OgAvatar, OgLogo, OgWatermark, toJpeg } from "@/lib/og";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const u = new URL(request.url).searchParams.get("u")?.toLowerCase().trim() ?? "";

  let inviter: { name: string; avatar: string | null } | null = null;
  if (/^[a-z0-9_]{3,20}$/.test(u)) {
    const { data } = await createAdminClient()
      .from("profiles")
      .select("username, display_name, avatar_url")
      .eq("username", u)
      .maybeSingle();
    if (data) {
      inviter = {
        name: data.display_name ?? data.username,
        avatar: data.avatar_url ? await toJpeg(data.avatar_url, 112, 112) : null,
      };
    }
  }

  // Lange navne forkortes, så invitations-linjen kan være i midten
  const name = inviter && inviter.name.length > 18 ? `${inviter.name.slice(0, 17)}…` : inviter?.name;

  const image = new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          position: "relative",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          height: "100%",
          background: OG_DEEP,
          color: "#ffffff",
          textAlign: "center",
        }}
      >
        {/* Svage logoer i siderne – det er dem, der skæres væk på mobil */}
        <OgWatermark size={520} style={{ left: -190, top: 55, opacity: 0.06 }} />
        <OgWatermark size={520} style={{ right: -190, top: 55, opacity: 0.06 }} />

        <OgLogo size={96} />
        <div style={{ display: "flex", marginTop: 18, fontSize: 40 }}>FiskoMan</div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 26 }}>
          <div style={{ display: "flex", fontSize: 58, lineHeight: 1.08 }}>Det sociale netværk</div>
          <div style={{ display: "flex", fontSize: 58, lineHeight: 1.08, color: OG_LURE }}>for lystfiskere</div>
        </div>

        <div style={{ display: "flex", marginTop: 22, fontSize: 26, color: "#a9c6ac" }}>
          Fangster · Trofævæg · GrejAuktion
        </div>

        {inviter ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              marginTop: 34,
              padding: "8px 26px 8px 8px",
              borderRadius: 999,
              background: "rgba(255,255,255,0.1)",
            }}
          >
            <OgAvatar src={inviter.avatar} name={inviter.name} size={56} />
            <div style={{ display: "flex", fontSize: 28 }}>
              <span style={{ color: OG_LURE }}>{name}</span>
              <span>&nbsp;inviterer dig</span>
            </div>
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              marginTop: 34,
              padding: "12px 30px",
              borderRadius: 999,
              background: OG_LURE,
              color: "#06141b",
              fontSize: 28,
            }}
          >
            Gratis for alle lystfiskere
          </div>
        )}
      </div>
    ),
    OG_SIZE
  );

  image.headers.set("Cache-Control", "public, max-age=3600, s-maxage=86400");
  return image;
}

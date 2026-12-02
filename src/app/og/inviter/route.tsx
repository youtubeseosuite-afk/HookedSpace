// src/app/og/inviter/route.tsx
// NY FIL. Delings-billede (1200×630) til forsiden og invitationslinks (fiskoman.dk/i/brugernavn).
// Viser hvad FiskoMan er. Med ?u=brugernavn står der også "Mick inviterer dig" med profilbillede.
// Bruges også som standardbillede for sider, der ikke har deres eget (se layout.tsx).

import { ImageResponse } from "next/og";
import { createAdminClient } from "@/lib/supabase/admin";
import { OG_DEEP, OG_LURE, OG_SIZE, OgAvatar, OgLogo, OgWatermark, toJpeg } from "@/lib/og";

export const runtime = "nodejs";

const FEATURES = [
  { title: "Del dine fangster", text: "Billeder, art, vægt og længde" },
  { title: "Byg din trofævæg", text: "Dine bedste fisk samlet ét sted" },
  { title: "Find fiskemakkere", text: "Følg lystfiskere i hele Danmark" },
  { title: "GrejAuktionen", text: "Køb og sælg brugt fiskegrej" },
];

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

  const image = new ImageResponse(
    (
      <div style={{ display: "flex", position: "relative", width: "100%", height: "100%", background: OG_DEEP, color: "#ffffff" }}>
        <OgWatermark size={760} style={{ right: -170, top: -65, opacity: 0.07 }} />

        <div style={{ display: "flex", flexDirection: "column", width: "100%", padding: "52px 60px" }}>
          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <OgLogo size={68} />
            <div style={{ display: "flex", fontSize: 44 }}>FiskoMan</div>
          </div>

          {/* Overskrift */}
          <div style={{ display: "flex", flexDirection: "column", marginTop: 40 }}>
            <div style={{ display: "flex", fontSize: 64, lineHeight: 1.08 }}>Det sociale netværk</div>
            <div style={{ display: "flex", fontSize: 64, lineHeight: 1.08, color: OG_LURE }}>for lystfiskere</div>
          </div>

          {/* Funktioner i to kolonner */}
          <div style={{ display: "flex", flexWrap: "wrap", marginTop: 36, width: 820 }}>
            {FEATURES.map((f) => (
              <div key={f.title} style={{ display: "flex", alignItems: "flex-start", gap: 14, width: 410, marginBottom: 20 }}>
                <div style={{ display: "flex", width: 14, height: 14, marginTop: 12, borderRadius: 999, background: OG_LURE }} />
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <div style={{ display: "flex", fontSize: 30 }}>{f.title}</div>
                  <div style={{ display: "flex", fontSize: 22, color: "#a9c6ac" }}>{f.text}</div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", flex: 1 }} />

          {/* Bund: invitation eller "gratis" */}
          {inviter ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                alignSelf: "flex-start",
                padding: "10px 30px 10px 10px",
                borderRadius: 999,
                background: "rgba(255,255,255,0.1)",
              }}
            >
              <OgAvatar src={inviter.avatar} name={inviter.name} size={64} />
              <div style={{ display: "flex", fontSize: 32 }}>
                <span style={{ color: OG_LURE }}>{inviter.name}</span>
                <span>&nbsp;inviterer dig med</span>
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", fontSize: 28, color: "#a9c6ac" }}>Gratis · Dansk · fiskoman.dk</div>
          )}
        </div>
      </div>
    ),
    OG_SIZE
  );

  image.headers.set("Cache-Control", "public, max-age=3600, s-maxage=86400");
  return image;
}

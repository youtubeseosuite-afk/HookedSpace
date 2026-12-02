// src/app/p/[id]/opengraph-image.tsx
// NY FIL. Delings-billede (1200×630) til et opslag. Vises som preview på Facebook, Messenger, SMS, X osv.
// Fangst: fotoet i fuld størrelse med art, vægt, længde og mærker (PR, ny art, genudsat) + FiskoMan-logo.
// Opslag uden fangst: teksten fra opslaget. Uden billede: mørkeblå baggrund. Private opslag: et neutralt FiskoMan-kort.
// Billeder konverteres med sharp, fordi delings-billedet ikke kan læse WebP.

import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getPostById } from "@/lib/posts";
import { LOGO_PATH } from "@/components/logo";

export const runtime = "nodejs";
export const alt = "Opslag på FiskoMan";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const DEEP = "#0b2230";
const LURE = "#f2b84b";

// Hent et billede og lav det om til JPEG i den ønskede størrelse (data-URL)
async function toJpeg(url: string, width: number, height: number): Promise<string | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    const out = await sharp(buf).rotate().resize(width, height, { fit: "cover" }).jpeg({ quality: 82 }).toBuffer();
    return `data:image/jpeg;base64,${out.toString("base64")}`;
  } catch {
    return null;
  }
}

function LogoMark({ size: s = 44 }: { size?: number }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: s,
        height: s,
        borderRadius: s * 0.25,
        background: "#ffffff",
      }}
    >
      <svg width={s * 0.78} height={s * 0.78} viewBox="0 0 1024 1024">
        <path fillRule="evenodd" fill="#012a5b" d={LOGO_PATH} />
      </svg>
    </div>
  );
}

function Chip({ children, accent = false }: { children: React.ReactNode; accent?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        padding: "8px 20px",
        borderRadius: 999,
        fontSize: 30,
        background: accent ? LURE : "rgba(255,255,255,0.16)",
        color: accent ? "#06141b" : "#ffffff",
      }}
    >
      {children}
    </div>
  );
}

function snippet(text: string | null | undefined, max: number) {
  if (!text) return "";
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

const kg = (n: number) => `${n.toLocaleString("da-DK", { maximumFractionDigits: 2 })} kg`;

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = await getPostById(id).catch(() => null);

  // Opslaget findes ikke eller er ikke offentligt: neutralt kort
  if (!post || post.visibility !== "public") {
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
            background: DEEP,
            color: "#ffffff",
          }}
        >
          <LogoMark size={140} />
          <div style={{ display: "flex", fontSize: 64 }}>FiskoMan</div>
          <div style={{ display: "flex", fontSize: 32, color: "#a9c6ac" }}>Det sociale netværk for lystfiskere</div>
        </div>
      ),
      size
    );
  }

  const name = post.author.display_name ?? post.author.username;
  const [photo, avatar] = await Promise.all([
    post.images[0] ? toJpeg(post.images[0].url, size.width, size.height) : Promise.resolve(null),
    post.author.avatar_url ? toJpeg(post.author.avatar_url, 96, 96) : Promise.resolve(null),
  ]);

  const chips: { text: string; accent?: boolean }[] = [];
  if (post.weight_kg) chips.push({ text: kg(Number(post.weight_kg)) });
  if (post.length_cm) chips.push({ text: `${post.length_cm} cm` });
  if (post.is_pr) chips.push({ text: "Ny PR", accent: true });
  if (post.is_new_species) chips.push({ text: "Ny art", accent: true });
  if (post.released) chips.push({ text: "Genudsat" });

  const headline = post.species?.name ?? null;
  const text = headline ? "" : snippet(post.body, photo ? 110 : 180);

  return new ImageResponse(
    (
      <div style={{ display: "flex", position: "relative", width: "100%", height: "100%", background: DEEP, color: "#ffffff" }}>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" width={size.width} height={size.height} style={{ position: "absolute", top: 0, left: 0 }} />
        ) : (
          <svg
            width={620}
            height={620}
            viewBox="0 0 1024 1024"
            style={{ position: "absolute", right: -80, top: 5, opacity: 0.08 }}
          >
            <path fillRule="evenodd" fill="#ffffff" d={LOGO_PATH} />
          </svg>
        )}

        {/* Mørk toning nederst, så teksten kan læses oven på fotoet */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: "flex",
            background: photo
              ? "linear-gradient(180deg, rgba(6,20,27,0.35) 0%, rgba(6,20,27,0) 30%, rgba(6,20,27,0.15) 50%, rgba(6,20,27,0.92) 100%)"
              : "transparent",
          }}
        />

        {/* Logo øverst til venstre */}
        <div style={{ position: "absolute", top: 36, left: 44, display: "flex", alignItems: "center", gap: 16 }}>
          <LogoMark size={56} />
          <div style={{ display: "flex", fontSize: 34 }}>FiskoMan</div>
        </div>

        {/* Indhold nederst */}
        <div
          style={{
            position: "absolute",
            left: 44,
            right: 44,
            bottom: 40,
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          {headline && <div style={{ display: "flex", fontSize: 84, lineHeight: 1 }}>{headline}</div>}
          {text && <div style={{ display: "flex", fontSize: photo ? 40 : 52, lineHeight: 1.25 }}>{text}</div>}
          {chips.length > 0 && (
            <div style={{ display: "flex", gap: 12 }}>
              {chips.map((c) => (
                <Chip key={c.text} accent={c.accent}>
                  {c.text}
                </Chip>
              ))}
            </div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 4 }}>
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatar} alt="" width={52} height={52} style={{ borderRadius: 999 }} />
            ) : (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 52,
                  height: 52,
                  borderRadius: 999,
                  background: "#5f8b6e",
                  fontSize: 26,
                }}
              >
                {name.charAt(0).toUpperCase()}
              </div>
            )}
            <div style={{ display: "flex", fontSize: 30, color: "#e6ecea" }}>{name}</div>
          </div>
        </div>
      </div>
    ),
    size
  );
}

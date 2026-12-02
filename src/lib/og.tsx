// src/lib/og.tsx
// NY FIL. Fælles byggeklodser til delings-billeder (opengraph-image) for opslag og auktioner.
// Kun til serveren. toJpeg() bruger sharp, fordi delings-billedet ikke kan læse WebP.

import sharp from "sharp";
import { LOGO_PATH } from "@/components/logo";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_DEEP = "#0b2230";
export const OG_LURE = "#f2b84b";

// Hent et billede og lav det om til JPEG i den ønskede størrelse (data-URL). Fejler det, returneres null.
export async function toJpeg(url: string, width: number, height: number): Promise<string | null> {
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

// Logoet på hvid, afrundet flade (som app-ikonet)
export function OgLogo({ size = 44 }: { size?: number }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: size * 0.25,
        background: "#ffffff",
      }}
    >
      <svg width={size * 0.78} height={size * 0.78} viewBox="0 0 1024 1024">
        <path fillRule="evenodd" fill="#012a5b" d={LOGO_PATH} />
      </svg>
    </div>
  );
}

// Stort, svagt logo som baggrund, når der ikke er et foto
export function OgWatermark({ size = 620, style }: { size?: number; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 1024 1024" style={{ position: "absolute", opacity: 0.08, ...style }}>
      <path fillRule="evenodd" fill="#ffffff" d={LOGO_PATH} />
    </svg>
  );
}

export function OgChip({ children, accent = false }: { children: React.ReactNode; accent?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        padding: "8px 20px",
        borderRadius: 999,
        fontSize: 30,
        background: accent ? OG_LURE : "rgba(255,255,255,0.16)",
        color: accent ? "#06141b" : "#ffffff",
      }}
    >
      {children}
    </div>
  );
}

// Rund avatar, eller forbogstavet hvis der ikke er et billede
export function OgAvatar({ src, name, size = 52 }: { src: string | null; name: string; size?: number }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" width={size} height={size} style={{ borderRadius: 999 }} />;
  }
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: 999,
        background: "#5f8b6e",
        color: "#ffffff",
        fontSize: size / 2,
      }}
    >
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

export function ogSnippet(text: string | null | undefined, max: number) {
  if (!text) return "";
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max)}…` : t;
}

// src/app/p/[id]/opengraph-image.tsx
// OPDATERET (delte artikler og genopslag viser artiklens/originalens billede og titel; tidligere: alt indhold centreret, så det tåler, at Facebook-appen beskærer til en firkant). Delings-billede (1200×630) til et opslag.
// Fangst: fotoet i fuld størrelse med art, vægt, længde og mærker (PR, ny art, genudsat) + FiskoMan-logo.
// Opslag uden fangst: teksten fra opslaget. Uden billede: mørkeblå baggrund. Private opslag: et neutralt FiskoMan-kort.
// Vigtigt indhold holdes inden for den midterste firkant (ca. 600 px bred).

import { ImageResponse } from "next/og";
import { getPostById } from "@/lib/posts";
import { articleImageUrl } from "@/lib/article-options";
import { OG_DEEP, OG_SIZE, OgAvatar, OgChip, OgLogo, OgWatermark, ogSnippet, toJpeg } from "@/lib/og";

export const runtime = "nodejs";
export const alt = "Opslag på FiskoMan";
export const size = OG_SIZE;
export const contentType = "image/png";

const SAFE = 600; // Bredden der altid er synlig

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
            gap: 24,
            width: "100%",
            height: "100%",
            background: OG_DEEP,
            color: "#ffffff",
          }}
        >
          <OgLogo size={130} />
          <div style={{ display: "flex", fontSize: 60 }}>FiskoMan</div>
          <div style={{ display: "flex", fontSize: 30, color: "#a9c6ac" }}>Det sociale netværk for lystfiskere</div>
        </div>
      ),
      size
    );
  }

  const name = post.author.display_name ?? post.author.username;
  // Et genopslag af et andet opslag: vis originalens indhold (foto, art, tekst), hvis opslaget ikke selv har noget
  const own = post.images.length > 0 || !!post.species || !!post.body?.trim();
  const src = !own && post.shared ? post.shared : post;
  const article = post.shared_article;
  const photoUrl = src.images[0]?.url ?? (article?.cover_path ? articleImageUrl(article.cover_path) : null);
  const [photo, avatar] = await Promise.all([
    photoUrl ? toJpeg(photoUrl, size.width, size.height) : Promise.resolve(null),
    post.author.avatar_url ? toJpeg(post.author.avatar_url, 96, 96) : Promise.resolve(null),
  ]);

  const chips: { text: string; accent?: boolean }[] = [];
  if (src.weight_kg) chips.push({ text: kg(Number(src.weight_kg)) });
  if (src.length_cm) chips.push({ text: `${src.length_cm} cm` });
  if (src.is_pr) chips.push({ text: "Ny PR", accent: true });
  if (src.is_new_species) chips.push({ text: "Ny art", accent: true });
  if (src.released) chips.push({ text: "Genudsat" });
  if (article && !src.species) chips.push({ text: `Fiskeskolen · ${article.reading_minutes} min.`, accent: true });

  // Overskrift: arten, ellers den delte artikels titel
  const articleTitle = article && !src.species ? ogSnippet(article.title, 80) : null;
  const headline = src.species?.name ?? null;
  const text = headline || articleTitle ? "" : ogSnippet(src.body, photo ? 90 : 150);
  const shortName = name.length > 22 ? `${name.slice(0, 21)}…` : name;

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

        {/* Mørk toning øverst og nederst, så teksten kan læses oven på fotoet */}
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
                "linear-gradient(180deg, rgba(6,20,27,0.55) 0%, rgba(6,20,27,0) 22%, rgba(6,20,27,0) 42%, rgba(6,20,27,0.94) 100%)",
            }}
          />
        )}

        {/* Logo øverst i midten */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 30 }}>
          <OgLogo size={48} />
          <div style={{ display: "flex", fontSize: 30 }}>FiskoMan</div>
        </div>

        {/* Indhold centreret nederst (eller i midten, hvis der ikke er foto) */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 18,
            width: SAFE,
            marginTop: "auto",
            marginBottom: photo ? 38 : "auto",
            textAlign: "center",
          }}
        >
          {headline && <div style={{ display: "flex", fontSize: 80, lineHeight: 1 }}>{headline}</div>}
          {articleTitle && (
            <div style={{ display: "flex", justifyContent: "center", fontSize: 50, fontWeight: 700, lineHeight: 1.15 }}>{articleTitle}</div>
          )}
          {text && (
            <div style={{ display: "flex", justifyContent: "center", fontSize: photo ? 36 : 44, lineHeight: 1.25 }}>{text}</div>
          )}
          {chips.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 10 }}>
              {chips.map((c) => (
                <OgChip key={c.text} accent={c.accent}>
                  {c.text}
                </OgChip>
              ))}
            </div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 2 }}>
            <OgAvatar src={avatar} name={name} size={48} />
            <div style={{ display: "flex", fontSize: 28, color: "#e6ecea" }}>{shortName}</div>
          </div>
        </div>
      </div>
    ),
    size
  );
}

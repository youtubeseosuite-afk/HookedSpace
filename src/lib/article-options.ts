// src/lib/article-options.ts
// OPDATERET (ny kategori: Fiskegrej). Fiskeskolen: de 6 kategorier, niveauer, adresser og hjælpefunktioner. Bruges både i browseren og på serveren.

export const ARTICLE_CATEGORIES = [
  {
    key: "havoerredfiskeri",
    label: "Havørredfiskeri",
    description: "Kystfiskeri efter havørred: pladser, årstider, blink, fluer, vejr og vind.",
  },
  {
    key: "fluefiskeri",
    label: "Fluefiskeri",
    description: "Kast, grej og fluebinding, og fluefiskeri efter havørred, ørred, laks og stalling.",
  },
  {
    key: "put-and-take",
    label: "Put & Take",
    description: "Teknikker, agn, grej og sæsoner i put & take-søer over hele landet.",
  },
  {
    key: "geddefiskeri",
    label: "Geddefiskeri",
    description: "Spin, jerk og gummifisk fra båd og bred, og aborre og sandart i sø og å.",
  },
  {
    key: "havfiskeri",
    label: "Havfiskeri",
    description: "Torsk, hornfisk, makrel og fladfisk fra mole, strand og båd.",
  },
  {
    key: "fiskegrej",
    label: "Fiskegrej",
    description: "Stænger, hjul, line, waders og udstyr: sådan vælger du det rigtige grej.",
  },
  {
    key: "fiskerejser",
    label: "Fiskerejser",
    description: "Fiskeri i Norge, Sverige, Tyskland og resten af Europa: regler, destinationer og planlægning.",
  },
] as const;

export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number]["key"];

export const ARTICLE_LEVELS = [
  { key: "begynder", label: "Begynder" },
  { key: "oevet", label: "Øvet" },
  { key: "erfaren", label: "Erfaren" },
] as const;

export function articleCategory(key: string | null | undefined) {
  return ARTICLE_CATEGORIES.find((c) => c.key === key) ?? null;
}
export function levelLabel(key: string | null | undefined) {
  return ARTICLE_LEVELS.find((l) => l.key === key)?.label ?? null;
}

export function articleImageUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/article-images/${path}`;
}

export function articlePath(a: { category: string; slug: string }) {
  return `/fiskeskole/${a.category}/${a.slug}`;
}

// "Havørred om foråret – 5 tips!" → "havoerred-om-foraaret-5-tips"
export function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/æ/g, "ae")
    .replace(/ø/g, "oe")
    .replace(/å/g, "aa")
    .replace(/&/g, " og ")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90)
    .replace(/-+$/g, "");
}

// Overskrift → id til indholdsfortegnelsen
export function headingId(text: string) {
  return slugify(text) || "afsnit";
}

// Overskrifter (##) til indholdsfortegnelsen
export function tableOfContents(markdown: string) {
  const out: { id: string; text: string }[] = [];
  const seen = new Map<string, number>();
  for (const line of markdown.split("\n")) {
    const m = /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (!m) continue;
    const text = m[1].replace(/[*_`]/g, "");
    let id = headingId(text);
    const n = seen.get(id) ?? 0;
    seen.set(id, n + 1);
    if (n > 0) id = `${id}-${n}`;
    out.push({ id, text });
  }
  return out;
}

// Hvor CTA-boksen til gæster skal stå midt i artiklen: før den mellemrubrik (##), der ligger tættest på 40 % af teksten.
// Aldrig før første rubrik, og aldrig ved "Spørgsmål og svar" eller "Del ... på FiskoMan" og det, der kommer efter.
// Giver rubrikkens nummer (0 = første ##), eller null, hvis artiklen er for kort til en boks i midten.
export function midCtaHeadingIndex(markdown: string): number | null {
  const lines = markdown.split("\n");
  const heads: { pos: number; text: string }[] = [];
  let pos = 0;
  for (const line of lines) {
    const m = /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (m) heads.push({ pos, text: m[1].toLowerCase() });
    pos += line.length + 1;
  }
  if (heads.length < 4) return null;
  const target = markdown.length * 0.4;
  let best: number | null = null;
  for (let i = 1; i < heads.length; i++) {
    const t = heads[i].text;
    if (/spørgsmål og svar|faq|på fiskoman/.test(t)) break;
    if (best === null || Math.abs(heads[i].pos - target) < Math.abs(heads[best].pos - target)) best = i;
  }
  return best;
}

// Spørgsmål og svar (til Google): alle ### under en ## der hedder "Spørgsmål og svar" eller "FAQ"
export function faqFromMarkdown(markdown: string) {
  const lines = markdown.split("\n");
  const out: { q: string; a: string }[] = [];
  let inFaq = false;
  let q: string | null = null;
  let a: string[] = [];
  const flush = () => {
    if (q && a.join(" ").trim()) out.push({ q, a: a.join(" ").replace(/\s+/g, " ").trim() });
    q = null;
    a = [];
  };
  for (const line of lines) {
    const h2 = /^##\s+(.+)/.exec(line);
    if (h2 && !line.startsWith("###")) {
      flush();
      inFaq = /spørgsmål og svar|faq|ofte stillede/i.test(h2[1]);
      continue;
    }
    if (!inFaq) continue;
    const h3 = /^###\s+(.+)/.exec(line);
    if (h3) {
      flush();
      q = h3[1].trim();
      continue;
    }
    if (q) a.push(line.replace(/[*_`>#]/g, "").trim());
  }
  flush();
  return out;
}

// YouTube-adresse → video-id
export function youtubeId(url: string) {
  const m = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/.exec(url);
  return m ? m[1] : null;
}

// Kommentarer på artikler (samme felter i browseren og på serveren)
export type ArticleComment = {
  id: string;
  body: string;
  created_at: string;
  user_id: string;
  author: { username: string; display_name: string | null; avatar_url: string | null } | null;
};
export const ARTICLE_COMMENT_SELECT =
  "id, body, created_at, user_id, author:profiles!article_comments_user_id_fkey ( username, display_name, avatar_url )";

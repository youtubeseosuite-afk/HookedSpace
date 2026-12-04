// src/app/admin/fiskeskole/article-editor.tsx
// OPDATERET (rydder cachen for sitemap.xml og artikelsiderne, når en artikel gemmes eller slettes). AI-knapperne stopper altid og viser fejlen, hvis kaldet fejler. Har også fokusord, SEO-tjek, forslag til interne links og AI-hjælp til SEO-felter og spørgsmål/svar.
// Admin: skriv og redigér en artikel til Fiskeskolen. Markdown-editor med værktøjslinje og live forhåndsvisning,
// billeder (forside og i teksten), kategori, niveau, arter, tags, SEO-felter med Google-forhåndsvisning,
// og Gem kladde / Udgiv / Planlæg.

"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Link2,
  ImagePlus,
  Info,
  Lightbulb,
  Video,
  HelpCircle,
  Table,
  Loader2,
  Trash2,
  Eye,
  PenLine,
  CalendarClock,
  X,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Plus,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/image";
import { ARTICLE_CATEGORIES, ARTICLE_LEVELS, articleImageUrl, articlePath, slugify } from "@/lib/article-options";
import ArticleBody from "@/components/article-body";
import { seoCheck, suggestLinks, type LinkTarget } from "@/lib/seo-check";
import { aiDraft, aiFaq, aiSeoFields, type AiUsage, type DraftLength } from "./ai-actions";
import { refreshArticlePages } from "./actions";

export type EditorArticle = {
  id: string;
  slug: string;
  category: string;
  title: string;
  teaser: string | null;
  body: string;
  cover_path: string | null;
  cover_alt: string | null;
  tags: string[];
  species_ids: number[];
  level: string | null;
  is_pillar: boolean;
  status: "draft" | "published";
  published_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  focus_keyword: string | null;
};

type Species = { id: number; name: string };

const field = "w-full rounded-lg border border-mist-100 bg-white px-3 py-2 text-sm text-deep-950 outline-none focus:border-deep-700";
const labelCls = "mb-1 block text-sm font-medium text-deep-900";

// "2026-12-01T08:00" (lokal tid) ⇄ ISO
function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function Counter({ value, max, warnAt }: { value: number; max: number; warnAt?: number }) {
  const over = value > max;
  const warn = warnAt != null && value < warnAt;
  return (
    <span className={`text-xs ${over ? "font-semibold text-red-700" : warn ? "text-lure-500" : "text-deep-700"}`}>
      {value}/{max}
    </span>
  );
}

export default function ArticleEditor({
  initial,
  species,
  authorId,
  linkTargets,
}: {
  initial: EditorArticle | null;
  species: Species[];
  authorId: string;
  linkTargets: LinkTarget[]; // udgivne artikler, til forslag om interne links
}) {
  const router = useRouter();
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const inlineImageInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);

  const [id] = useState(initial?.id ?? crypto.randomUUID());
  const [isNew, setIsNew] = useState(!initial);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [category, setCategory] = useState(initial?.category ?? "");
  const [isPillar, setIsPillar] = useState(initial?.is_pillar ?? false);
  const [level, setLevel] = useState(initial?.level ?? "");
  const [teaser, setTeaser] = useState(initial?.teaser ?? "");
  const [body, setBody] = useState(initial?.body ?? "");
  const [coverPath, setCoverPath] = useState(initial?.cover_path ?? null);
  const [coverAlt, setCoverAlt] = useState(initial?.cover_alt ?? "");
  const [speciesIds, setSpeciesIds] = useState<number[]>(initial?.species_ids ?? []);
  const [tags, setTags] = useState((initial?.tags ?? []).join(", "));
  const [seoTitle, setSeoTitle] = useState(initial?.seo_title ?? "");
  const [seoDescription, setSeoDescription] = useState(initial?.seo_description ?? "");
  const [status, setStatus] = useState(initial?.status ?? "draft");
  const [publishedAt, setPublishedAt] = useState(initial?.published_at ?? null);
  // Sidst gemte adresse, så cachen også ryddes for den gamle adresse, hvis slug eller kategori ændres
  const savedRef = useRef<{ category: string; slug: string } | null>(
    initial?.slug && initial?.category ? { category: initial.category, slug: initial.slug } : null,
  );
  const [focus, setFocus] = useState(initial?.focus_keyword ?? "");
  const [ai, setAi] = useState<null | "seo" | "faq" | "draft">(null);
  const [draftOpen, setDraftOpen] = useState(!initial?.body?.trim());
  const [angle, setAngle] = useState("");
  const [notes, setNotes] = useState("");
  const [draftLength, setDraftLength] = useState<DraftLength>(initial?.is_pillar ? "pillar" : "normal");
  const [draftNote, setDraftNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [aiNote, setAiNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [scheduleAt, setScheduleAt] = useState(toLocalInput(initial?.published_at ?? null));

  const [tab, setTab] = useState<"skriv" | "vis">("skriv");
  const [busy, setBusy] = useState<null | "save" | "image" | "cover" | "delete">(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const scheduled = status === "published" && publishedAt && new Date(publishedAt).getTime() > Date.now();
  const live = status === "published" && !scheduled;
  const words = useMemo(() => (body.trim() ? body.trim().split(/\s+/).length : 0), [body]);

  // ---------- Værktøjslinje ----------
  function insert(before: string, after = "", placeholder = "") {
    const el = bodyRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = body.slice(start, end) || placeholder;
    const next = body.slice(0, start) + before + selected + after + body.slice(end);
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }
  function insertBlock(text: string) {
    const el = bodyRef.current;
    const pos = el ? el.selectionStart : body.length;
    const pre = body.slice(0, pos);
    const sep = pre.length === 0 || pre.endsWith("\n\n") ? "" : pre.endsWith("\n") ? "\n" : "\n\n";
    const next = pre + sep + text + "\n\n" + body.slice(pos);
    setBody(next);
    requestAnimationFrame(() => {
      el?.focus();
      const c = pre.length + sep.length + text.length + 2;
      el?.setSelectionRange(c, c);
    });
  }
  function linePrefix(prefix: string) {
    const el = bodyRef.current;
    if (!el) return;
    const start = body.lastIndexOf("\n", el.selectionStart - 1) + 1;
    const next = body.slice(0, start) + prefix + body.slice(start);
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(el.selectionStart + prefix.length, el.selectionStart + prefix.length);
    });
  }

  async function uploadImage(file: File) {
    const c = await compressImage(file);
    const path = `${id}/${crypto.randomUUID()}.${c.ext}`;
    const supabase = createClient();
    const { error } = await supabase.storage
      .from("article-images")
      .upload(path, c.blob, { contentType: c.blob.type, cacheControl: "31536000" });
    if (error) throw error;
    return path;
  }

  async function onInlineImage(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setBusy("image");
    setMessage(null);
    try {
      const path = await uploadImage(file);
      const alt = window.prompt("Billedtekst (vises under billedet og hjælper Google):", "") ?? "";
      insertBlock(`![${alt.replace(/[[\]]/g, "")}](${articleImageUrl(path)})`);
    } catch {
      setMessage({ ok: false, text: "Billedet kunne ikke lægges op. Prøv igen." });
    }
    setBusy(null);
    if (inlineImageInput.current) inlineImageInput.current.value = "";
  }

  async function onCover(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setBusy("cover");
    setMessage(null);
    try {
      setCoverPath(await uploadImage(file));
    } catch {
      setMessage({ ok: false, text: "Forsidebilledet kunne ikke lægges op. Prøv igen." });
    }
    setBusy(null);
    if (coverInput.current) coverInput.current.value = "";
  }

  // ---------- Gem ----------
  async function save(mode: "draft" | "publish" | "schedule" | "unpublish") {
    setMessage(null);
    const t = title.trim();
    const s = slugify(slug || t);
    if (t.length < 5) return setMessage({ ok: false, text: "Skriv en titel (mindst 5 tegn)." });
    if (!s) return setMessage({ ok: false, text: "Adressen (slug) mangler." });
    if (!category) return setMessage({ ok: false, text: "Vælg en kategori." });
    if (mode !== "draft" && mode !== "unpublish") {
      if (!coverPath) return setMessage({ ok: false, text: "Tilføj et forsidebillede, før artiklen udgives." });
      if (!teaser.trim()) return setMessage({ ok: false, text: "Skriv en teaser, før artiklen udgives." });
      if (words < 150) return setMessage({ ok: false, text: "Artiklen er meget kort (under 150 ord). Skriv lidt mere, før den udgives." });
      if (body.includes("[TJEK:")) return setMessage({ ok: false, text: "Der står stadig [TJEK: ...] i teksten. Ret de steder, før artiklen udgives." });
    }
    let nextStatus: "draft" | "published" = status;
    let nextPublishedAt: string | null = publishedAt;
    if (mode === "draft" || mode === "unpublish") {
      nextStatus = "draft";
      if (mode === "unpublish") nextPublishedAt = null;
    } else if (mode === "publish") {
      nextStatus = "published";
      nextPublishedAt = live && publishedAt ? publishedAt : new Date().toISOString();
    } else {
      if (!scheduleAt) return setMessage({ ok: false, text: "Vælg dato og tid for udgivelsen." });
      const when = new Date(scheduleAt);
      if (when.getTime() <= Date.now()) return setMessage({ ok: false, text: "Tidspunktet skal være i fremtiden." });
      nextStatus = "published";
      nextPublishedAt = when.toISOString();
    }

    setBusy("save");
    const supabase = createClient();
    const row = {
      slug: s,
      category,
      title: t,
      teaser: teaser.trim() || null,
      body,
      cover_path: coverPath,
      cover_alt: coverAlt.trim() || null,
      tags: tags
        .split(",")
        .map((x) => x.trim().toLowerCase())
        .filter(Boolean)
        .slice(0, 15),
      species_ids: speciesIds,
      level: level || null,
      is_pillar: isPillar,
      status: nextStatus,
      published_at: nextPublishedAt,
      seo_title: seoTitle.trim() || null,
      seo_description: seoDescription.trim() || null,
      focus_keyword: focus.trim() || null,
    };
    const { error } = isNew
      ? await supabase.from("articles").insert({ id, author_id: authorId, ...row })
      : await supabase.from("articles").update(row).eq("id", id);
    setBusy(null);

    if (error) {
      const msg = error.message ?? "";
      setMessage({
        ok: false,
        text:
          error.code === "23505" && msg.includes("pillar")
            ? "Kategorien har allerede en pillar-guide. Fjern markeringen her eller på den anden artikel."
            : error.code === "23505"
              ? "Adressen (slug) er allerede brugt af en anden artikel. Vælg en anden."
              : "Artiklen kunne ikke gemmes. Prøv igen.",
      });
      return;
    }

    // Sitemap, Fiskeskolen og artiklen skal vise ændringen med det samme (også den gamle adresse, hvis slug er ændret)
    refreshArticlePages({ category, slug: s }, savedRef.current).catch(() => {});
    savedRef.current = { category, slug: s };

    setSlug(s);
    setStatus(nextStatus);
    setPublishedAt(nextPublishedAt);
    setMessage({
      ok: true,
      text:
        mode === "draft"
          ? "Kladden er gemt."
          : mode === "unpublish"
            ? "Artiklen er taget af siden og er nu en kladde."
            : mode === "schedule"
              ? `Artiklen udgives ${new Date(nextPublishedAt!).toLocaleString("da-DK", { dateStyle: "medium", timeStyle: "short" })}.`
              : "Artiklen er udgivet.",
    });
    if (isNew) {
      setIsNew(false);
      router.replace(`/admin/fiskeskole/${id}`);
    }
    router.refresh();
  }

  async function remove() {
    if (!window.confirm("Slet artiklen? Billeder, kommentarer og statistik slettes også. Det kan ikke fortrydes.")) return;
    setBusy("delete");
    const supabase = createClient();
    const { data: files } = await supabase.storage.from("article-images").list(id, { limit: 1000 });
    if (files?.length) await supabase.storage.from("article-images").remove(files.map((f) => `${id}/${f.name}`));
    const { error } = await supabase.from("articles").delete().eq("id", id);
    setBusy(null);
    if (error) return setMessage({ ok: false, text: "Artiklen kunne ikke slettes." });
    if (savedRef.current) await refreshArticlePages(savedRef.current).catch(() => {});
    router.push("/admin/fiskeskole");
    router.refresh();
  }

  // ---------- SEO-tjek (ingen AI) ----------
  const pillar = linkTargets.find((t) => t.is_pillar && t.category === category && t.id !== id) ?? null;
  const seo = useMemo(
    () =>
      seoCheck({ focus, title, slug, teaser, body, seoTitle, seoDescription, coverPath, coverAlt, isPillar, pillarPath: isPillar ? null : (pillar?.path ?? null) }),
    [focus, title, slug, teaser, body, seoTitle, seoDescription, coverPath, coverAlt, isPillar, pillar?.path]
  );
  const linkIdeas = useMemo(
    () => suggestLinks(linkTargets, { selfId: id, category, focus, title, body }),
    [linkTargets, id, category, focus, title, body]
  );

  // ---------- AI (kun når der trykkes) ----------
  // Kalder en AI-handling. Fejler serveren (fx tidsgrænse eller netværk), kommer der en fejl i stedet for en evig spinner.
  async function safe<T>(fn: () => Promise<T>): Promise<T | { ok: false; error: string }> {
    try {
      return await fn();
    } catch (e) {
      console.error(e);
      return { ok: false, error: "Forbindelsen til serveren fejlede eller tog for lang tid. Prøv igen." };
    }
  }

  const usageText = (u: AiUsage) => `${(u.input + u.output).toLocaleString("da-DK")} tokens`;

  async function runAiSeo() {
    setAi("seo");
    setAiNote(null);
    const r = await safe(() => aiSeoFields({ title, focus, category, body, speciesNames: species.map((x) => x.name) }));
    setAi(null);
    if (!r.ok) return setAiNote({ ok: false, text: r.error });
    const d = r.data;
    if (d.seo_title) setSeoTitle(d.seo_title.slice(0, 70));
    if (d.seo_description) setSeoDescription(d.seo_description.slice(0, 170));
    if (d.slug && !live) {
      setSlug(slugify(d.slug));
      setSlugTouched(true);
    }
    if (d.teaser && !teaser.trim()) setTeaser(d.teaser.slice(0, 300));
    if (Array.isArray(d.tags) && d.tags.length && !tags.trim()) setTags(d.tags.slice(0, 10).join(", "));
    if (Array.isArray(d.species) && d.species.length && speciesIds.length === 0) {
      const ids = species.filter((x) => d.species.some((n) => n.toLowerCase() === x.name.toLowerCase())).map((x) => x.id);
      if (ids.length) setSpeciesIds(ids);
    }
    if (d.level && !level && ARTICLE_LEVELS.some((l) => l.key === d.level)) setLevel(d.level);
    if (d.cover_alt && !coverAlt.trim()) setCoverAlt(d.cover_alt.slice(0, 200));
    setAiNote({ ok: true, text: `SEO-felterne er udfyldt. Ret dem gerne. (${usageText(r.usage)})` });
  }

  async function runAiFaq() {
    if (/^##\s+(Spørgsmål og svar|FAQ)/im.test(body) && !window.confirm("Artiklen har allerede spørgsmål og svar. Lav nye nederst alligevel?")) return;
    setAi("faq");
    setAiNote(null);
    const r = await safe(() => aiFaq({ title, focus, body }));
    setAi(null);
    if (!r.ok) return setAiNote({ ok: false, text: r.error });
    setBody((b) => `${b.trimEnd()}\n\n${r.data.trim()}\n`);
    setAiNote({ ok: true, text: `Spørgsmål og svar er sat ind nederst i artiklen. (${usageText(r.usage)})` });
  }

  async function runAiDraft() {
    if (body.trim() && !window.confirm("Udkastet erstatter teksten i editoren. Fortsæt?")) return;
    setAi("draft");
    setDraftNote(null);
    const r = await safe(() => aiDraft({
      title,
      focus,
      categoryLabel: ARTICLE_CATEGORIES.find((c) => c.key === category)?.label ?? "",
      level: ARTICLE_LEVELS.find((l) => l.key === level)?.label ?? "",
      angle,
      notes,
      length: draftLength,
      links: linkTargets.filter((t) => t.id !== id && (!category || t.category === category)).map((t) => ({ title: t.title, path: t.path })),
    }));
    setAi(null);
    if (!r.ok) return setDraftNote({ ok: false, text: r.error });
    setBody(r.data.body);
    if (r.data.title && !title.trim()) {
      setTitle(r.data.title);
      if (!slugTouched) setSlug(slugify(r.data.title));
    }
    const checks = (r.data.body.match(/\[TJEK:/g) ?? []).length;
    setDraftNote({
      ok: true,
      text:
        `Udkastet er klar (${usageText(r.usage)}).` +
        (checks ? ` Ret de ${checks} steder markeret [TJEK: ...].` : "") +
        (r.data.cut ? " Teksten blev afbrudt til sidst, så læs slutningen igennem." : "") +
        " Tilføj dine egne erfaringer og billeder, før du udgiver.",
    });
    setDraftOpen(false);
    setTab("vis");
  }

  const catLabel = ARTICLE_CATEGORIES.find((c) => c.key === category)?.label;
  const googleTitle = (seoTitle.trim() || title.trim() || "Titel på artiklen") + " – FiskoMan";
  const googleDesc = seoDescription.trim() || teaser.trim() || "Beskrivelsen vises her. Skriv en metabeskrivelse på 120-160 tegn.";

  const tool = "flex h-8 w-8 items-center justify-center rounded-md text-deep-800 hover:bg-mist-100 disabled:opacity-50";

  return (
    <div className="space-y-4">
      {/* Status og handlinger */}
      <div className="sticky top-[104px] z-20 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-mist-100">
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            live ? "bg-reed-500 text-white" : scheduled ? "bg-lure-400 text-deep-950" : "bg-mist-100 text-deep-800"
          }`}
        >
          {live ? "Udgivet" : scheduled ? `Planlagt ${new Date(publishedAt!).toLocaleString("da-DK", { dateStyle: "short", timeStyle: "short" })}` : "Kladde"}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {live && category && (
            <a href={articlePath({ category, slug })} target="_blank" rel="noreferrer" className="text-sm font-medium text-deep-700 hover:underline">
              Se artiklen
            </a>
          )}
          <button
            type="button"
            onClick={() => save(live || scheduled ? "unpublish" : "draft")}
            disabled={!!busy}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-deep-900 ring-1 ring-mist-100 hover:bg-mist-50 disabled:opacity-60"
          >
            {live || scheduled ? "Gør til kladde" : "Gem kladde"}
          </button>
          <button
            type="button"
            onClick={() => save("publish")}
            disabled={!!busy}
            className="flex items-center gap-1.5 rounded-lg bg-deep-900 px-4 py-2 text-sm font-bold text-mist-50 hover:bg-deep-800 disabled:opacity-60"
          >
            {busy === "save" && <Loader2 className="h-4 w-4 animate-spin" />}
            {live ? "Gem ændringer" : "Udgiv nu"}
          </button>
        </div>
      </div>

      {message && (
        <p role="status" className={`rounded-lg px-3 py-2 text-sm ${message.ok ? "bg-reed-300/40 text-deep-950" : "bg-red-50 text-red-700"}`}>
          {message.text}
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          {/* Titel og adresse */}
          <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100">
            <div>
              <label htmlFor="title" className={labelCls}>
                Titel (H1)
              </label>
              <input
                id="title"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                maxLength={120}
                placeholder="Fx Havørred om foråret: sådan finder du fisken"
                className={`${field} text-lg font-semibold`}
              />
            </div>
            <div>
              <label htmlFor="slug" className={labelCls}>
                Adresse
              </label>
              <div className="flex items-center rounded-lg border border-mist-100 bg-mist-50 text-sm focus-within:border-deep-700">
                <span className="shrink-0 truncate pl-3 text-deep-700">/fiskeskole/{category || "kategori"}/</span>
                <input
                  id="slug"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                  }}
                  onBlur={() => setSlug(slugify(slug))}
                  className="min-w-0 flex-1 bg-transparent px-1 py-2 text-deep-950 outline-none"
                />
              </div>
              {live && <p className="mt-1 text-xs text-lure-500">Undgå at ændre adressen på en udgivet artikel. Gamle links og Google-placeringer går tabt.</p>}
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="teaser" className={labelCls}>
                  Teaser (vises på oversigter og når artiklen deles)
                </label>
                <Counter value={teaser.length} max={300} />
              </div>
              <textarea id="teaser" value={teaser} onChange={(e) => setTeaser(e.target.value)} maxLength={300} rows={2} className={field} />
            </div>
          </section>

          {/* AI-udkast */}
          <section className="rounded-2xl bg-white shadow-sm ring-1 ring-mist-100">
            <button
              type="button"
              onClick={() => setDraftOpen((v) => !v)}
              aria-expanded={draftOpen}
              className="flex w-full items-center gap-2 p-4 text-left font-semibold text-deep-900"
            >
              <Sparkles className="h-4 w-4 text-lure-500" aria-hidden /> Skriv udkast med AI
              <span className="ml-auto text-xs font-normal text-deep-700">{draftOpen ? "Skjul" : "Vis"}</span>
            </button>
            {draftOpen && (
              <div className="space-y-3 border-t border-mist-100 p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="draft-focus" className={labelCls}>
                      Fokusord
                    </label>
                    <input id="draft-focus" value={focus} onChange={(e) => setFocus(e.target.value)} maxLength={80} placeholder="fx havørred om foråret" className={field} />
                  </div>
                  <div>
                    <label htmlFor="draft-angle" className={labelCls}>
                      Vinkel og målgruppe
                    </label>
                    <input id="draft-angle" value={angle} onChange={(e) => setAngle(e.target.value)} maxLength={500} placeholder="fx for begyndere der fisker fra kysten" className={field} />
                  </div>
                </div>
                <div>
                  <label htmlFor="draft-notes" className={labelCls}>
                    Dine stikord og erfaringer
                  </label>
                  <textarea
                    id="draft-notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    maxLength={3000}
                    rows={4}
                    placeholder={"fx\n- bedst i marts-april når vandet er 6-8 grader\n- min favorit: kobberblink 20 g\n- fisk ved strømkanter ved rev"}
                    className={field}
                  />
                  <p className="mt-1 text-xs text-deep-700">Det er dine egne erfaringer, der gør artiklen bedre end de andre på Google.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-deep-900">Længde:</span>
                  {(
                    [
                      { key: "kort", label: "Kort (ca. 700 ord)" },
                      { key: "normal", label: "Normal (ca. 1.200)" },
                      { key: "pillar", label: "Pillar (ca. 2.000)" },
                    ] as const
                  ).map((l) => (
                    <button
                      key={l.key}
                      type="button"
                      onClick={() => setDraftLength(l.key)}
                      className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ${
                        draftLength === l.key ? "bg-deep-900 text-white ring-deep-900" : "text-deep-800 ring-mist-100 hover:ring-deep-700"
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={runAiDraft}
                    disabled={!!ai}
                    className="ml-auto flex items-center gap-1.5 rounded-lg bg-deep-900 px-4 py-2 text-sm font-bold text-mist-50 hover:bg-deep-800 disabled:opacity-60"
                  >
                    {ai === "draft" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-lure-400" aria-hidden />}
                    {ai === "draft" ? "Skriver (op til et minut)" : "Skriv udkast"}
                  </button>
                </div>
              </div>
            )}
            {draftNote && (
              <p className={`border-t border-mist-100 px-4 py-3 text-sm ${draftNote.ok ? "text-deep-900" : "text-red-700"}`}>{draftNote.text}</p>
            )}
          </section>

          {/* Editor */}
          <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-mist-100">
            <div className="flex flex-wrap items-center gap-0.5 border-b border-mist-100 p-2">
              <button type="button" title="Mellemrubrik (H2)" className={tool} onClick={() => linePrefix("## ")}>
                <Heading2 className="h-4 w-4" />
              </button>
              <button type="button" title="Underrubrik (H3)" className={tool} onClick={() => linePrefix("### ")}>
                <Heading3 className="h-4 w-4" />
              </button>
              <button type="button" title="Fed" className={tool} onClick={() => insert("**", "**", "fed tekst")}>
                <Bold className="h-4 w-4" />
              </button>
              <button type="button" title="Kursiv" className={tool} onClick={() => insert("*", "*", "kursiv")}>
                <Italic className="h-4 w-4" />
              </button>
              <button type="button" title="Punktliste" className={tool} onClick={() => linePrefix("- ")}>
                <List className="h-4 w-4" />
              </button>
              <button type="button" title="Nummereret liste" className={tool} onClick={() => linePrefix("1. ")}>
                <ListOrdered className="h-4 w-4" />
              </button>
              <button type="button" title="Link" className={tool} onClick={() => insert("[", "](https://)", "linktekst")}>
                <Link2 className="h-4 w-4" />
              </button>
              <span className="mx-1 h-5 w-px bg-mist-100" />
              <button type="button" title="Billede" className={tool} disabled={busy === "image"} onClick={() => inlineImageInput.current?.click()}>
                {busy === "image" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              </button>
              <button type="button" title="Faktaboks" className={tool} onClick={() => insertBlock("> [!fakta]\n> Skriv fakta her, fx mindstemål og fredningstid.")}>
                <Info className="h-4 w-4" />
              </button>
              <button type="button" title="Tip-boks" className={tool} onClick={() => insertBlock("> [!tip]\n> Skriv et godt tip her.")}>
                <Lightbulb className="h-4 w-4" />
              </button>
              <button
                type="button"
                title="YouTube-video"
                className={tool}
                onClick={() => {
                  const url = window.prompt("Indsæt link til YouTube-videoen:");
                  if (url) insertBlock(url.trim());
                }}
              >
                <Video className="h-4 w-4" />
              </button>
              <button
                type="button"
                title="Tabel"
                className={tool}
                onClick={() => insertBlock("| Art | Mindstemål | Fredning |\n| --- | --- | --- |\n| Havørred | 40 cm | 16. nov - 15. jan (farvede) |")}
              >
                <Table className="h-4 w-4" />
              </button>
              <button
                type="button"
                title="Spørgsmål og svar (vises i Google)"
                className={tool}
                onClick={() =>
                  insertBlock("## Spørgsmål og svar\n\n### Hvornår er det bedst at fiske?\n\nSkriv svaret her.\n\n### Hvilket grej skal jeg bruge?\n\nSkriv svaret her.")
                }
              >
                <HelpCircle className="h-4 w-4" />
              </button>
              <span className="ml-auto text-xs text-deep-700">{words} ord</span>
              <div className="ml-2 flex rounded-lg bg-mist-100 p-0.5 xl:hidden">
                <button type="button" onClick={() => setTab("skriv")} className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ${tab === "skriv" ? "bg-white shadow-sm" : ""}`}>
                  <PenLine className="h-3.5 w-3.5" /> Skriv
                </button>
                <button type="button" onClick={() => setTab("vis")} className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ${tab === "vis" ? "bg-white shadow-sm" : ""}`}>
                  <Eye className="h-3.5 w-3.5" /> Vis
                </button>
              </div>
            </div>
            <input ref={inlineImageInput} type="file" accept="image/*" hidden onChange={(e) => onInlineImage(e.target.files)} />

            <div className="grid xl:grid-cols-2">
              <textarea
                ref={bodyRef}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={"Skriv artiklen her.\n\n## Første mellemrubrik\n\nBrug knapperne ovenfor til rubrikker, billeder, faktabokse og video."}
                className={`min-h-[560px] w-full resize-y border-0 p-4 font-mono text-sm leading-relaxed text-deep-950 outline-none xl:block xl:border-r xl:border-mist-100 ${
                  tab === "skriv" ? "block" : "hidden"
                }`}
              />
              <div className={`max-h-[80vh] overflow-y-auto p-4 xl:block ${tab === "vis" ? "block" : "hidden"}`}>
                {title && <h1 className="mb-3 text-3xl font-bold text-deep-950">{title}</h1>}
                {body.trim() ? <ArticleBody markdown={body} /> : <p className="text-sm text-deep-700">Forhåndsvisningen kommer her.</p>}
              </div>
            </div>
          </section>
        </div>

        {/* Sidepanel */}
        <aside className="space-y-4">
          <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100">
            <h2 className="font-semibold text-deep-900">Forsidebillede</h2>
            {coverPath ? (
              <div className="relative overflow-hidden rounded-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={articleImageUrl(coverPath)} alt="" className="aspect-[16/9] w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setCoverPath(null)}
                  aria-label="Fjern forsidebillede"
                  className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-deep-950/70 text-white hover:bg-deep-950"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => coverInput.current?.click()}
                disabled={busy === "cover"}
                className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-mist-100 text-sm text-deep-700 hover:border-deep-700"
              >
                {busy === "cover" ? <Loader2 className="h-6 w-6 animate-spin" /> : <ImagePlus className="h-6 w-6" />}
                Vælg billede (bredformat)
              </button>
            )}
            <input ref={coverInput} type="file" accept="image/*" hidden onChange={(e) => onCover(e.target.files)} />
            <input value={coverAlt} onChange={(e) => setCoverAlt(e.target.value)} maxLength={200} placeholder="Alt-tekst: hvad viser billedet?" className={field} />
          </section>

          <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100">
            <h2 className="font-semibold text-deep-900">Placering</h2>
            <div>
              <label htmlFor="category" className={labelCls}>
                Kategori
              </label>
              <select id="category" value={category} onChange={(e) => setCategory(e.target.value)} className={field}>
                <option value="">Vælg kategori</option>
                {ARTICLE_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex cursor-pointer items-start gap-2 text-sm text-deep-900">
              <input type="checkbox" checked={isPillar} onChange={(e) => setIsPillar(e.target.checked)} className="mt-0.5 h-4 w-4 accent-deep-900" />
              <span>
                Pillar-guide for {catLabel ?? "kategorien"}
                <span className="block text-xs text-deep-700">Den store guide, der står øverst på kategorisiden. Højst én pr. kategori.</span>
              </span>
            </label>
            <div>
              <span className={labelCls}>Niveau</span>
              <div className="flex flex-wrap gap-1.5">
                {[{ key: "", label: "Alle" }, ...ARTICLE_LEVELS].map((l) => (
                  <button
                    key={l.key}
                    type="button"
                    onClick={() => setLevel(l.key)}
                    className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ${
                      level === l.key ? "bg-deep-900 text-white ring-deep-900" : "text-deep-800 ring-mist-100 hover:ring-deep-700"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className={labelCls}>Arter</span>
              <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                {species.map((s) => {
                  const on = speciesIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSpeciesIds((cur) => (on ? cur.filter((x) => x !== s.id) : [...cur, s.id]))}
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${
                        on ? "bg-reed-500 text-white ring-reed-500" : "text-deep-800 ring-mist-100 hover:ring-deep-700"
                      }`}
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 text-xs text-deep-700">Under artiklen vises de seneste fangster af de valgte arter.</p>
            </div>
            <div>
              <label htmlFor="tags" className={labelCls}>
                Tags (adskil med komma)
              </label>
              <input id="tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="fx begynder, blink, kyst" className={field} />
            </div>
          </section>

          <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-deep-900">SEO-tjek</h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-sm font-bold ${
                  seo.score >= 80 ? "bg-reed-500 text-white" : seo.score >= 50 ? "bg-lure-400 text-deep-950" : "bg-red-100 text-red-700"
                }`}
              >
                {seo.score}/100
              </span>
            </div>
            <div>
              <label htmlFor="focus" className={labelCls}>
                Fokusord
              </label>
              <input id="focus" value={focus} onChange={(e) => setFocus(e.target.value)} maxLength={80} placeholder="fx havørred om foråret" className={field} />
            </div>
            <ul className="space-y-1.5 text-sm">
              {seo.items.map((it) => (
                <li key={it.text} className="flex items-start gap-2">
                  {it.ok ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-reed-500" aria-label="OK" />
                  ) : it.warn ? (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-lure-500" aria-label="Kan forbedres" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-label="Mangler" />
                  )}
                  <span className={it.ok ? "text-deep-800" : "text-deep-950"}>{it.text}</span>
                </li>
              ))}
            </ul>
            {linkIdeas.length > 0 && (
              <div className="border-t border-mist-100 pt-3">
                <p className="mb-1.5 text-sm font-medium text-deep-900">Forslag til interne links</p>
                <ul className="space-y-1">
                  {linkIdeas.map((t) => (
                    <li key={t.id} className="flex items-center gap-2 text-sm">
                      <button
                        type="button"
                        onClick={() => insert("[", `](${t.path})`, t.title)}
                        title="Indsæt link, hvor markøren står"
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-mist-100 text-deep-900 hover:bg-deep-900 hover:text-white"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden />
                      </button>
                      <span className="line-clamp-1 text-deep-800">
                        {t.is_pillar && <span className="font-semibold">Pillar: </span>}
                        {t.title}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="space-y-2 border-t border-mist-100 pt-3">
              <p className="text-xs text-deep-700">AI-hjælp. Kører kun, når du trykker.</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={runAiSeo}
                  disabled={!!ai}
                  className="flex items-center justify-center gap-1.5 rounded-lg bg-deep-900 px-2 py-2 text-xs font-bold text-mist-50 hover:bg-deep-800 disabled:opacity-60"
                >
                  {ai === "seo" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-lure-400" aria-hidden />}
                  Udfyld SEO
                </button>
                <button
                  type="button"
                  onClick={runAiFaq}
                  disabled={!!ai}
                  className="flex items-center justify-center gap-1.5 rounded-lg bg-deep-900 px-2 py-2 text-xs font-bold text-mist-50 hover:bg-deep-800 disabled:opacity-60"
                >
                  {ai === "faq" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-lure-400" aria-hidden />}
                  Spørgsmål/svar
                </button>
              </div>
              {aiNote && <p className={`text-xs ${aiNote.ok ? "text-reed-500" : "text-red-700"}`}>{aiNote.text}</p>}
            </div>
          </section>

          <section className="space-y-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100">
            <h2 className="font-semibold text-deep-900">SEO</h2>
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="seo-title" className={labelCls}>
                  SEO-titel
                </label>
                <Counter value={seoTitle.length} max={60} />
              </div>
              <input id="seo-title" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} maxLength={70} placeholder="Tom = artiklens titel" className={field} />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="seo-desc" className={labelCls}>
                  Metabeskrivelse
                </label>
                <Counter value={seoDescription.length} max={160} warnAt={120} />
              </div>
              <textarea id="seo-desc" value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} maxLength={170} rows={3} placeholder="Tom = teaseren" className={field} />
            </div>
            <div className="rounded-lg bg-mist-50 p-3">
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-deep-700">Sådan ser den ud i Google</p>
              <p className="truncate text-xs text-deep-700">fiskoman.dk › fiskeskole › {category || "kategori"}</p>
              <p className="line-clamp-1 text-[17px] text-[#1a0dab]">{googleTitle}</p>
              <p className="line-clamp-2 text-xs text-deep-800">{googleDesc}</p>
            </div>
          </section>

          <section className="space-y-2 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-mist-100">
            <h2 className="flex items-center gap-2 font-semibold text-deep-900">
              <CalendarClock className="h-4 w-4" aria-hidden /> Planlæg udgivelse
            </h2>
            <input type="datetime-local" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} className={field} />
            <button
              type="button"
              onClick={() => save("schedule")}
              disabled={!!busy}
              className="w-full rounded-lg bg-lure-400 px-4 py-2 text-sm font-bold text-deep-950 hover:bg-lure-500 disabled:opacity-60"
            >
              Planlæg
            </button>
            <p className="text-xs text-deep-700">Artiklen bliver synlig af sig selv på tidspunktet.</p>
          </section>

          {!isNew && (
            <button
              type="button"
              onClick={remove}
              disabled={!!busy}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-60"
            >
              {busy === "delete" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Slet artiklen
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}

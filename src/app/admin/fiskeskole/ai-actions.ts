// src/app/admin/fiskeskole/ai-actions.ts
// OPDATERET (SEO-felter via tool use, så svaret altid er gyldigt JSON). AI-hjælp i artikel-editoren (kun admins). Kalder Claude på serveren med ANTHROPIC_API_KEY (må aldrig starte med NEXT_PUBLIC_).
// Lavt token-forbrug: billigste model (kan ændres med ANTHROPIC_MODEL), kun den nødvendige tekst sendes (forkortet),
// korte svar (max_tokens) og ét kald pr. tryk. Hvert svar fortæller, hvor mange tokens det brugte.

"use server";

import { requireSiteAdmin } from "@/lib/supabase/admin";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";
// Udkast: samme billige model som standard. Sæt ANTHROPIC_MODEL_WRITER (fx claude-sonnet-5-5) for bedre tekst til en højere pris.
const WRITER_MODEL = process.env.ANTHROPIC_MODEL_WRITER || MODEL;
const MAX_BODY_CHARS = 6000; // ca. 1.700 tokens dansk tekst

export type AiUsage = { input: number; output: number };
type AiResult<T> = { ok: true; data: T; usage: AiUsage } | { ok: false; error: string };

// Gør teksten kortere: fjerner billed-URL'er og link-adresser, samler mellemrum og skærer til
function compact(md: string, max = MAX_BODY_CHARS) {
  const t = md
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "[billede: $1]")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return t.length > max ? `${t.slice(0, max)}\n[...]` : t;
}

async function callClaude(
  system: string,
  user: string,
  maxTokens: number,
  model = MODEL,
  // Tvinger svaret ind i et fast format (gyldigt JSON) i stedet for fri tekst
  tool?: { name: string; description: string; input_schema: Record<string, unknown> }
): Promise<{ text: string; toolInput: unknown; usage: AiUsage; cut: boolean } | { error: string }> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { error: "ANTHROPIC_API_KEY mangler i Vercel." };
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        system,
        messages: [{ role: "user", content: user }],
        ...(tool ? { tools: [tool], tool_choice: { type: "tool", name: tool.name } } : {}),
      }),
      cache: "no-store",
      // Aldrig vente i det uendelige: korte kald 60 sek., udkast 240 sek.
      signal: AbortSignal.timeout(maxTokens > 1000 ? 240_000 : 60_000),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      const detail = json?.error?.message ? ` (${String(json.error.message).slice(0, 160)})` : "";
      console.error("Claude", res.status, model, json?.error);
      return {
        error:
          res.status === 401
            ? "API-nøglen virker ikke. Tjek ANTHROPIC_API_KEY i Vercel."
            : res.status === 404
              ? `Modellen "${model}" findes ikke. Sæt ANTHROPIC_MODEL i Vercel til et gyldigt modelnavn.${detail}`
              : res.status === 429
                ? "For mange kald lige nu. Prøv igen om lidt."
                : res.status === 529 || res.status === 503
                  ? "AI'en er overbelastet lige nu. Prøv igen om lidt."
                  : `AI'en svarede med fejl ${res.status}.${detail}`,
      };
    }
    const blocks = (json.content ?? []) as { type: string; text?: string; input?: unknown }[];
    const text = blocks.map((c) => (c.type === "text" ? c.text : "")).join("");
    const toolInput = blocks.find((c) => c.type === "tool_use")?.input ?? null;
    return {
      text,
      toolInput,
      usage: { input: json.usage?.input_tokens ?? 0, output: json.usage?.output_tokens ?? 0 },
      cut: json.stop_reason === "max_tokens",
    };
  } catch (e) {
    console.error("Claude", e);
    const name = (e as Error)?.name;
    return { error: name === "TimeoutError" || name === "AbortError" ? "AI'en svarede ikke i tide. Prøv igen." : "Kunne ikke nå AI'en. Prøv igen." };
  }
}

function parseJson<T>(text: string): T | null {
  const m = /\{[\s\S]*\}/.exec(text);
  if (!m) return null;
  try {
    return JSON.parse(m[0]) as T;
  } catch {
    return null;
  }
}

const STYLE = "Du skriver for FiskoMan, et dansk socialt netværk for lystfiskere. Skriv naturligt, enkelt dansk uden floskler og uden emojis.";

export type SeoFields = {
  seo_title: string;
  seo_description: string;
  slug: string;
  teaser: string;
  tags: string[];
  species: string[];
  level: "begynder" | "oevet" | "erfaren" | "";
  cover_alt: string;
};

// Udfylder SEO-felterne ud fra artiklen. Ca. 2.000 tokens ind og 300 ud pr. kald.
export async function aiSeoFields(input: {
  title: string;
  focus: string;
  category: string;
  body: string;
  speciesNames: string[];
}): Promise<AiResult<SeoFields>> {
  await requireSiteAdmin();
  if (input.body.trim().length < 200) return { ok: false, error: "Skriv lidt mere af artiklen først (mindst et par afsnit)." };

  const system = `${STYLE}
Du laver SEO-felter til en artikel og gemmer dem med værktøjet save_seo.`;
  const tool = {
    name: "save_seo",
    description: "Gem SEO-felterne for artiklen.",
    input_schema: {
      type: "object",
      properties: {
        seo_title: { type: "string", description: "30-60 tegn, fokusordet tidligt, uden sidenavn" },
        seo_description: { type: "string", description: "120-155 tegn, fokusordet med, slut med en grund til at klikke" },
        slug: { type: "string", description: "kort adresse, små bogstaver og bindestreger, æ=ae ø=oe å=aa, fokusordet med" },
        teaser: { type: "string", description: "1-2 sætninger, højst 250 tegn" },
        tags: { type: "array", items: { type: "string" }, description: "3-8 korte tags med små bogstaver" },
        species: { type: "array", items: { type: "string" }, description: "kun navne fra listen over arter, som artiklen handler om" },
        level: { type: "string", enum: ["begynder", "oevet", "erfaren", ""] },
        cover_alt: { type: "string", description: "kort beskrivelse af et passende forsidebillede, højst 120 tegn" },
      },
      required: ["seo_title", "seo_description", "slug", "teaser", "tags", "species", "level", "cover_alt"],
    },
  };

  const user = `Fokusord: ${input.focus || "(ikke valgt, vælg selv det bedste)"}
Kategori: ${input.category || "ukendt"}
Titel: ${input.title}
Arter at vælge mellem: ${input.speciesNames.join(", ")}

Artikel:
${compact(input.body)}`;

  const r = await callClaude(system, user, 900, MODEL, tool);
  if ("error" in r) return { ok: false, error: r.error };
  const data = (r.toolInput as SeoFields | null) ?? parseJson<SeoFields>(r.text);
  if (!data || typeof data !== "object") {
    console.error("Claude SEO: uventet svar", r.cut ? "(afbrudt)" : "", r.text.slice(0, 500));
    return { ok: false, error: r.cut ? "AI'ens svar blev afbrudt. Prøv igen." : "AI'ens svar kunne ikke læses. Prøv igen." };
  }
  return { ok: true, data, usage: r.usage };
}

// Laver en sektion med spørgsmål og svar (Markdown) ud fra artiklen. Ca. 2.000 tokens ind og 500 ud.
export async function aiFaq(input: { title: string; focus: string; body: string }): Promise<AiResult<string>> {
  await requireSiteAdmin();
  if (input.body.trim().length < 200) return { ok: false, error: "Skriv lidt mere af artiklen først." };

  const system = `${STYLE}
Lav 4 spørgsmål og svar, som lystfiskere typisk søger på Google om emnet. Svarene skal bygge på artiklen, være 2-3 sætninger og kunne læses alene.
Svar KUN med Markdown i præcis dette format:
## Spørgsmål og svar

### Spørgsmål?

Svar.`;

  const user = `Fokusord: ${input.focus || "-"}
Titel: ${input.title}

Artikel:
${compact(input.body.replace(/##\s+(Spørgsmål og svar|FAQ)[\s\S]*$/i, ""))}`;

  const r = await callClaude(system, user, 700);
  if ("error" in r) return { ok: false, error: r.error };
  const md = r.text.trim();
  if (!md.includes("###")) return { ok: false, error: "AI'ens svar kunne ikke bruges. Prøv igen." };
  return { ok: true, data: md.startsWith("## ") ? md : `## Spørgsmål og svar\n\n${md}`, usage: r.usage };
}

// Skriver et udkast ud fra et oplæg. Oplægget er kort, så det meste af forbruget er selve teksten:
// kort ca. 1.500 tokens ud, normal ca. 2.500, pillar ca. 4.500.
const LENGTHS = {
  kort: { words: "600-800", max: 2200 },
  normal: { words: "1000-1300", max: 3500 },
  pillar: { words: "1800-2300", max: 6000 },
} as const;
export type DraftLength = keyof typeof LENGTHS;

export async function aiDraft(input: {
  title: string;
  focus: string;
  categoryLabel: string;
  level: string;
  angle: string;
  notes: string;
  length: DraftLength;
  links: { title: string; path: string }[];
}): Promise<AiResult<{ title: string; body: string; cut: boolean }>> {
  await requireSiteAdmin();
  if (!input.focus.trim() && !input.title.trim()) return { ok: false, error: "Skriv et fokusord eller en titel først." };
  const len = LENGTHS[input.length] ?? LENGTHS.normal;

  const system = `${STYLE}
Du skriver artikler til Fiskeskolen for danske lystfiskere. Skriv som en erfaren lystfisker: konkret, praktisk og ærligt, med "du".
Regler:
- Første linje: "# " og en titel med fokusordet (højst 65 tegn).
- Derefter 1-2 korte indledende afsnit med fokusordet i første sætning. Ingen overskrift over indledningen.
- Brug ## mellemrubrikker (mindst 4) og ### hvor det giver mening. Fokusordet eller en bøjning af det i mindst én ##.
- Brug lister, hvor det hjælper. Brug én faktaboks ("> [!fakta]" på første linje, teksten på næste linje med "> ") og et eller to tips ("> [!tip]").
- Gæt aldrig på regler, fredningstider, mindstemål, priser eller adresser. Skriv i stedet [TJEK: hvad der skal tjekkes], så redaktøren kan rette det.
- Hvis der er relevante artikler på listen, så link til 1-3 af dem med Markdown, fx [titel](/fiskeskole/...). Opfind aldrig links.
- Slut med "## Spørgsmål og svar" med 3 spørgsmål som "### Spørgsmål?" og svar på 2-3 sætninger.
- Længde: ${len.words} ord. Svar KUN med artiklen i Markdown.`;

  const user = `Fokusord: ${input.focus || "-"}
Arbejdstitel: ${input.title || "-"}
Kategori: ${input.categoryLabel || "-"}
Niveau: ${input.level || "alle"}
Vinkel og målgruppe: ${input.angle.trim().slice(0, 500) || "-"}
Redaktørens egne stikord og erfaringer (brug dem, de er vigtigst):
${input.notes.trim().slice(0, 3000) || "-"}

Artikler man kan linke til:
${input.links.slice(0, 15).map((l) => `- ${l.title}: ${l.path}`).join("\n") || "(ingen)"}`;

  const r = await callClaude(system, user, len.max, WRITER_MODEL);
  if ("error" in r) return { ok: false, error: r.error };
  let text = r.text.trim().replace(/^```(?:markdown)?\s*|```$/g, "").trim();
  let title = "";
  const m = /^#\s+(.+)\n+/.exec(text);
  if (m) {
    title = m[1].trim().slice(0, 120);
    text = text.slice(m[0].length).trim();
  }
  if (text.length < 300) return { ok: false, error: "AI'ens udkast var for kort. Prøv igen." };
  return { ok: true, data: { title, body: text, cut: r.cut }, usage: r.usage };
}

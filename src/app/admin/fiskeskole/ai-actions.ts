// src/app/admin/fiskeskole/ai-actions.ts
// NY FIL. AI-hjælp i artikel-editoren (kun admins). Kalder Claude på serveren med ANTHROPIC_API_KEY (må aldrig starte med NEXT_PUBLIC_).
// Lavt token-forbrug: billigste model (kan ændres med ANTHROPIC_MODEL), kun den nødvendige tekst sendes (forkortet),
// korte svar (max_tokens) og ét kald pr. tryk. Hvert svar fortæller, hvor mange tokens det brugte.

"use server";

import { requireSiteAdmin } from "@/lib/supabase/admin";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";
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

async function callClaude(system: string, user: string, maxTokens: number): Promise<{ text: string; usage: AiUsage } | { error: string }> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { error: "ANTHROPIC_API_KEY mangler i Vercel." };
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, system, messages: [{ role: "user", content: user }] }),
      cache: "no-store",
    });
    const json = await res.json();
    if (!res.ok) {
      console.error("Claude", res.status, json?.error);
      return { error: res.status === 401 ? "API-nøglen virker ikke." : res.status === 429 ? "For mange kald lige nu. Prøv igen om lidt." : "AI'en svarede ikke. Prøv igen." };
    }
    const text = (json.content ?? []).map((c: { type: string; text?: string }) => (c.type === "text" ? c.text : "")).join("");
    return { text, usage: { input: json.usage?.input_tokens ?? 0, output: json.usage?.output_tokens ?? 0 } };
  } catch (e) {
    console.error("Claude", e);
    return { error: "Kunne ikke nå AI'en. Prøv igen." };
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
Du laver SEO-felter til en artikel. Svar KUN med ét JSON-objekt med disse felter:
{"seo_title": "30-60 tegn, fokusordet tidligt, uden sidenavn",
"seo_description": "120-155 tegn, fokusordet med, slut med en grund til at klikke",
"slug": "kort adresse med små bogstaver og bindestreger, æ=ae ø=oe å=aa, fokusordet med",
"teaser": "1-2 sætninger, højst 250 tegn",
"tags": ["3-8 korte tags med små bogstaver"],
"species": ["kun navne fra listen over arter, som artiklen handler om"],
"level": "begynder, oevet, erfaren eller tom",
"cover_alt": "kort beskrivelse af et passende forsidebillede, højst 120 tegn"}`;

  const user = `Fokusord: ${input.focus || "(ikke valgt, vælg selv det bedste)"}
Kategori: ${input.category || "ukendt"}
Titel: ${input.title}
Arter at vælge mellem: ${input.speciesNames.join(", ")}

Artikel:
${compact(input.body)}`;

  const r = await callClaude(system, user, 500);
  if ("error" in r) return { ok: false, error: r.error };
  const data = parseJson<SeoFields>(r.text);
  if (!data) return { ok: false, error: "AI'ens svar kunne ikke læses. Prøv igen." };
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
